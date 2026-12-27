
import mongoose, {
  Document,
  Model,
  Schema,
  Types,
} from "mongoose";

/* =========================================================
   ROOT CATEGORY TYPES
========================================================= */

export const ROOT_CATEGORIES = [
  "Clothing",
  "Accessories",
  "Shoes",
] as const;

export type RootCategory =
  (typeof ROOT_CATEGORIES)[number];

/* =========================================================
   CATEGORY INTERFACE
========================================================= */

export interface ICategory extends Document {
  name: string;
  slug: string;
  rootCategory: RootCategory;
  parentCategory?: Types.ObjectId | null;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/* =========================================================
   CATEGORY SCHEMA
========================================================= */

const categorySchema = new Schema<ICategory>(
  {
    
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      minlength: [
        2,
        "Category name must be at least 2 characters long",
      ],
      maxlength: [
        50,
        "Category name cannot exceed 50 characters",
      ],
    },

    slug: {
      type: String,
      required: [true, "Category slug is required"],
      lowercase: true,
      trim: true,
    },


    rootCategory: {
      type: String,
      required: [true, "Root category is required"],
      enum: {
        values: ROOT_CATEGORIES,
        message: "Invalid root category",
      },
      index: true,
    },

    parentCategory: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: [
        300,
        "Category description cannot exceed 300 characters",
      ],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);


/* =========================================================
   CATEGORY INDEXES
========================================================= */

// Category names must be unique among active categories.
categorySchema.index(
  { name: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isActive: true,
    },
  }
);

// Slugs must also be unique among active categories.
categorySchema.index(
  { slug: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isActive: true,
    },
  }
);

categorySchema.index({
  rootCategory: 1,
  parentCategory: 1,
  isActive: 1,
});


/* =========================================================
   CATEGORY MODEL
========================================================= */

const Category: Model<ICategory> =
  mongoose.model<ICategory>(
    "Category",
    categorySchema
  );

export default Category;
