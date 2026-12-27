
import Category, {
  ICategory,
  RootCategory,
  ROOT_CATEGORIES,
} from "../models/Category";

import { Types } from "mongoose";

/* =========================================================
   CREATE CATEGORY DATA
========================================================= */

interface CreateCategoryData {
  name: string;
  rootCategory: RootCategory;
  parentCategory?: string | null;
  description?: string;
}

/* =========================================================
   UPDATE CATEGORY DATA
========================================================= */

interface UpdateCategoryData {
  name?: string;
  rootCategory?: RootCategory;
  parentCategory?: string | null;
  description?: string;
}

/* =========================================================
   VALIDATE ROOT CATEGORY
========================================================= */

const validateRootCategory = (
  rootCategory: string
): rootCategory is RootCategory => {
  return ROOT_CATEGORIES.includes(
    rootCategory as RootCategory
  );
};

/* =========================================================
   GENERATE SLUG
========================================================= */

const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

/* =========================================================
   VALIDATE PARENT CATEGORY
========================================================= */

const validateParentCategory = async (
  parentCategoryId: string | null | undefined,
  rootCategory: RootCategory
): Promise<void> => {
  // No parent means this is a Level 2 category.
  if (!parentCategoryId) {
    return;
  }

  if (!Types.ObjectId.isValid(parentCategoryId)) {
    throw new Error("Invalid parent category ID");
  }

  const parentCategory = await Category.findById(
    parentCategoryId
  );

  if (!parentCategory) {
    throw new Error("Parent category not found");
  }

  if (!parentCategory.isActive) {
    throw new Error("Parent category is inactive");
  }

  if (parentCategory.parentCategory) {
    throw new Error(
      "Subcategories cannot have further subcategories"
    );
  }

  if (parentCategory.rootCategory !== rootCategory) {
    throw new Error(
      "Parent category must belong to the selected root category"
    );
  }
};

/* =========================================================
   CREATE CATEGORY
========================================================= */

export const createCategory = async (
  data: CreateCategoryData
): Promise<ICategory> => {
  const name = data.name.trim();

  if (!name) {
    throw new Error("Category name is required");
  }

  if (!validateRootCategory(data.rootCategory)) {
    throw new Error("Invalid root category");
  }

  await validateParentCategory(
    data.parentCategory,
    data.rootCategory
  );

  const slug = generateSlug(name);

  const existingCategory = await Category.findOne({
  isActive: true,
  $or: [
    { name },
    { slug },
  ],
});

  if (existingCategory) {
    throw new Error(
      "A category with this name already exists"
    );
  }

  const category = await Category.create({
    name,
    slug,
    rootCategory: data.rootCategory,
    parentCategory: data.parentCategory
      ? new Types.ObjectId(data.parentCategory)
      : null,
    description: data.description?.trim(),
  });

  return category;
};

/* =========================================================
   GET ACTIVE CATEGORIES
========================================================= */

export const getActiveCategories =
  async (): Promise<ICategory[]> => {
    return Category.find({
      isActive: true,
    })
      .sort({
        rootCategory: 1,
        parentCategory: 1,
        name: 1,
      })
      .populate(
        "parentCategory",
        "name slug rootCategory"
      );
  };

/* =========================================================
   GET CATEGORY BY SLUG
========================================================= */

export const getCategoryBySlug = async (
  slug: string
): Promise<ICategory> => {
  const category = await Category.findOne({
    slug: slug.toLowerCase().trim(),
    isActive: true,
  }).populate(
    "parentCategory",
    "name slug rootCategory"
  );

  if (!category) {
    throw new Error("Category not found");
  }

  return category;
};


/* =========================================================
   UPDATE CATEGORY
========================================================= */

const PERMANENT_MAIN_CATEGORY_KEYS = new Set([
  "shirts",
  "tshirt",
  "pants",
  "shoes",
  "accessories",
]);

const normalizeCategoryKey = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");

const isPermanentMainCategory = (category: ICategory): boolean =>
  !category.parentCategory &&
  PERMANENT_MAIN_CATEGORY_KEYS.has(
    normalizeCategoryKey(category.name)
  );


export const updateCategory = async (
  categoryId: string,
  data: UpdateCategoryData
): Promise<ICategory> => {
  const category = await Category.findById(
    categoryId
  );

  if (!category) {
    throw new Error("Category not found");
  }

  if (isPermanentMainCategory(category)) {
    const requestedName = data.name?.trim();

    const changesName =
      requestedName !== undefined &&
      requestedName !== category.name;

    const changesRoot =
      data.rootCategory !== undefined &&
      data.rootCategory !== category.rootCategory;

    const changesParent =
      data.parentCategory !== undefined &&
      data.parentCategory !== null &&
      String(data.parentCategory).trim() !== "";

    if (changesName || changesRoot || changesParent) {
      throw new Error(
        `"${category.name}" is a permanent homepage category. Its name, root category, and parent cannot be changed.`
      );
    }
  }

  const nextRootCategory =
    data.rootCategory ?? category.rootCategory;

  const nextParentCategory =
    data.parentCategory !== undefined
      ? data.parentCategory
      : category.parentCategory?.toString() ?? null;

  if (!validateRootCategory(nextRootCategory)) {
    throw new Error("Invalid root category");
  }

  await validateParentCategory(
    nextParentCategory,
    nextRootCategory
  );

  // Check whether this category has subcategories.
  const hasChildren = await Category.exists({
    parentCategory: category._id,
  });

  // Prevent changing the root while subcategories still belong to this category.
  if (
    hasChildren &&
    nextRootCategory !== category.rootCategory
  ) {
    throw new Error(
      "A main category with subcategories cannot change its root category. Move or update its subcategories first."
    );
  }

  // A category with children cannot become a subcategory.
  if (nextParentCategory && hasChildren) {
    throw new Error(
      "A category with subcategories cannot become a subcategory"
    );
  }

  if (data.name !== undefined) {
    const name = data.name.trim();

    if (!name) {
      throw new Error("Category name cannot be empty");
    }

    const newSlug = generateSlug(name);

    // Check only other active categories.
    const existingCategory = await Category.findOne({
      _id: {
        $ne: categoryId,
      },
      isActive: true,
      $or: [
        { name },
        { slug: newSlug },
      ],
    });

    if (existingCategory) {
      throw new Error(
        "A category with this name already exists"
      );
    }

    category.name = name;
    category.slug = newSlug;
  }

  category.rootCategory = nextRootCategory;

  category.parentCategory = nextParentCategory
    ? new Types.ObjectId(nextParentCategory)
    : null;

  if (data.description !== undefined) {
    category.description = data.description.trim();
  }

  await category.save();

  return category;
};


/* =========================================================
   UPDATE CATEGORY STATUS
========================================================= */


export const updateCategoryStatus = async (
  categoryId: string,
  isActive: boolean
): Promise<ICategory> => {
  const category = await Category.findById(
    categoryId
  );

  if (!category) {
    throw new Error("Category not found");
  }

  if (!isActive && isPermanentMainCategory(category)) {
    throw new Error(
      `"${category.name}" is a permanent homepage category and cannot be deactivated.`
    );
  }

  // A Main Category cannot be deactivated while it has active subcategories.
  if (!isActive && !category.parentCategory) {
    const hasActiveChildren = await Category.exists({
      parentCategory: category._id,
      isActive: true,
    });

    if (hasActiveChildren) {
      throw new Error(
        "Deactivate or move the active subcategories before deactivating this main category."
      );
    }
  }

  if (isActive && !category.isActive) {
    const existingCategory = await Category.findOne({
      _id: {
        $ne: categoryId,
      },
      isActive: true,
      $or: [
        { name: category.name },
        { slug: category.slug },
      ],
    });

    if (existingCategory) {
      throw new Error(
        "Another active category already uses this name. Rename that category or keep this one inactive."
      );
    }
  }

  category.isActive = isActive;

  await category.save();

  return category;
};


/* =========================================================
   DELETE CATEGORY
========================================================= */

export const deleteCategory = async (
  categoryId: string
): Promise<ICategory> => {
  const category = await Category.findById(
    categoryId
  );

  if (!category) {
    throw new Error("Category not found");
  }

  if (isPermanentMainCategory(category)) {
    throw new Error(
      `"${category.name}" is a permanent homepage category and cannot be deleted.`
    );
  }

  // Prevent deleting a parent while it has active subcategories.
  const hasActiveChildren = await Category.exists({
    parentCategory: category._id,
    isActive: true,
  });

  if (hasActiveChildren) {
    throw new Error(
      "Delete or deactivate its subcategories before deleting this category"
    );
  }

  // Soft delete: keep the document but deactivate it.
  category.isActive = false;

  await category.save();

  return category;
};
