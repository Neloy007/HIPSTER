import { Request, Response } from "express";

import {
  createProduct as createProductService,
  getActiveProducts,
  getAllProductsForAdmin,
  getProductBySlug,
  getProductById,
  updateProduct as updateProductService,
  updateProductStatus,
  deleteProduct as deleteProductService,
  CreateProductData,
  UpdateProductData,
} from "../services/productService";

import { AuthRequest } from "../middleware/authMiddleware";
import { getReservationTotals } from "../services/stockReservationService";

/* =========================================================
   ATTACH AVAILABLE STOCK TO PRODUCT RESPONSES
========================================================= */

const attachStockAvailability = async (
  products: any[]
): Promise<any[]> => {
  if (products.length === 0) return [];

  const reservationTotals = await getReservationTotals(
    products.map((product) => String(product._id))
  );

  return products.map((product) => {
    const reservedQuantity =
      reservationTotals.get(String(product._id)) || 0;

    const productData =
      typeof product.toObject === "function"
        ? product.toObject()
        : { ...product };

    return {
      ...productData,
      reservedQuantity,
      availableStock: Math.max(
        0,
        Number(product.stock || 0) - reservedQuantity
      ),
    };
  });
};
/* =========================================================
   CREATE PRODUCT
========================================================= */

export const createProduct = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      name,
      description,
      brand,
      category,
      price,
      compareAtPrice,
      sku,
      stock,
      sizes,
      colors,
      images,
      isFeatured,
    } = req.body;

    /* -------------------------------------------------------
       REQUIRED FIELDS
    ------------------------------------------------------- */

    if (
      !name ||
      !description ||
      !brand ||
      !category ||
      price === undefined ||
      !sku ||
      stock === undefined
    ) {
      res.status(400).json({
        success: false,
        message:
          "Name, description, brand, category, price, SKU, and stock are required",
      });

      return;
    }

    /* -------------------------------------------------------
       NUMBER VALIDATION
    ------------------------------------------------------- */

    if (
      typeof price !== "number" ||
      Number.isNaN(price)
    ) {
      res.status(400).json({
        success: false,
        message: "Price must be a valid number",
      });

      return;
    }

    if (
      typeof stock !== "number" ||
      Number.isNaN(stock)
    ) {
      res.status(400).json({
        success: false,
        message: "Stock must be a valid number",
      });

      return;
    }

    if (price < 0) {
      res.status(400).json({
        success: false,
        message: "Price cannot be negative",
      });

      return;
    }

    if (stock < 0) {
      res.status(400).json({
        success: false,
        message: "Stock cannot be negative",
      });

      return;
    }

    /* -------------------------------------------------------
       COMPARE-AT PRICE VALIDATION
    ------------------------------------------------------- */

    if (
    compareAtPrice !== undefined &&
    compareAtPrice !== null &&
    (
      typeof compareAtPrice !== "number" ||
      !Number.isFinite(compareAtPrice)
    )
  ) {
      res.status(400).json({
        success: false,
        message: "Compare-at price must be a valid number",
      });

      return;
    }

    /* -------------------------------------------------------
       ARRAY VALIDATION
    ------------------------------------------------------- */

    if (
      sizes !== undefined &&
      !Array.isArray(sizes)
    ) {
      res.status(400).json({
        success: false,
        message: "Sizes must be an array",
      });

      return;
    }

    if (
      colors !== undefined &&
      !Array.isArray(colors)
    ) {
      res.status(400).json({
        success: false,
        message: "Colors must be an array",
      });

      return;
    }

    if (
      images !== undefined &&
      !Array.isArray(images)
    ) {
      res.status(400).json({
        success: false,
        message: "Images must be an array",
      });

      return;
    }

    /* -------------------------------------------------------
       CREATE DATA
    ------------------------------------------------------- */

    const productData: CreateProductData = {
      name,
      description,
      brand,
      category,
      price,
      compareAtPrice: compareAtPrice ?? undefined,
      sku,
      stock,
      sizes,
      colors,
      images,
      isFeatured,
    };

    const product =
      await createProductService(productData);

    /* -------------------------------------------------------
       RESPONSE
    ------------------------------------------------------- */

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Create product error:", error);

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to create product",
    });
  }
};

/* =========================================================
   GET ALL ACTIVE PRODUCTS
========================================================= */

export const getProducts = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const rawProducts = await getActiveProducts();
    const products = await attachStockAvailability(rawProducts);

    res.status(200).json({
      success: true,
      data: {
        products,
      },
    });
  } catch (error) {
    console.error("Get products error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve products",
    });
  }
};

/* =========================================================
   GET ALL PRODUCTS FOR ADMIN
========================================================= */

export const getAdminProducts = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const rawProducts = await getAllProductsForAdmin();
    const products = await attachStockAvailability(rawProducts);

    res.status(200).json({
      success: true,
      data: {
        products,
      },
    });
  } catch (error) {
    console.error("Get admin products error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve products",
    });
  }
};

/* =========================================================
   GET PRODUCT BY SLUG
========================================================= */

export const getProduct = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const slug = req.params.slug;

    if (typeof slug !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product slug",
      });

      return;
    }

    const rawProduct = await getProductBySlug(slug);
    const [product] = await attachStockAvailability([rawProduct]);

    res.status(200).json({
      success: true,
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Get product error:", error);

    res.status(404).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Product not found",
    });
  }
};

/* =========================================================
   GET PRODUCT BY ID
========================================================= */

export const getProductDetails = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });

      return;
    }

    const rawProduct = await getProductById(id);
    const [product] = await attachStockAvailability([rawProduct]);

    res.status(200).json({
      success: true,
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Get product by ID error:", error);

    res.status(404).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Product not found",
    });
  }
};


/* =========================================================
   UPDATE PRODUCT
========================================================= */

export const updateProduct = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    const {
      name,
      description,
      brand,
      category,
      price,
      compareAtPrice,
      sku,
      stock,
      sizes,
      colors,
      images,
      isFeatured,
      isActive,
    } = req.body;

    // Ensure at least one field was supplied.
    if (
      name === undefined &&
      description === undefined &&
      brand === undefined &&
      category === undefined &&
      price === undefined &&
      compareAtPrice === undefined &&
      sku === undefined &&
      stock === undefined &&
      sizes === undefined &&
      colors === undefined &&
      images === undefined &&
      isFeatured === undefined &&
      isActive === undefined
    ) {
      res.status(400).json({
        success: false,
        message: "At least one field is required for update",
      });
      return;
    }

    // Validate numeric fields.
    if (
      price !== undefined &&
      (
        typeof price !== "number" ||
        !Number.isFinite(price) ||
        price < 0
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number",
      });
      return;
    }

    if (
      stock !== undefined &&
      (
        typeof stock !== "number" ||
        !Number.isInteger(stock) ||
        stock < 0
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Stock must be a valid non-negative integer",
      });
      return;
    }

    // null means the admin wants to remove the compare-at price.
    if (
      compareAtPrice !== undefined &&
      compareAtPrice !== null &&
      (
        typeof compareAtPrice !== "number" ||
        !Number.isFinite(compareAtPrice) ||
        compareAtPrice < 0
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Compare-at price must be a valid non-negative number",
      });
      return;
    }

    // Validate boolean fields.
    if (
      isFeatured !== undefined &&
      typeof isFeatured !== "boolean"
    ) {
      res.status(400).json({
        success: false,
        message: "Featured status must be a boolean",
      });
      return;
    }

    if (
      isActive !== undefined &&
      typeof isActive !== "boolean"
    ) {
      res.status(400).json({
        success: false,
        message: "Active status must be a boolean",
      });
      return;
    }

    // Validate arrays.
    if (sizes !== undefined && !Array.isArray(sizes)) {
      res.status(400).json({
        success: false,
        message: "Sizes must be an array",
      });
      return;
    }

    if (colors !== undefined && !Array.isArray(colors)) {
      res.status(400).json({
        success: false,
        message: "Colors must be an array",
      });
      return;
    }

    if (images !== undefined && !Array.isArray(images)) {
      res.status(400).json({
        success: false,
        message: "Images must be an array",
      });
      return;
    }

    const updateData: UpdateProductData = {
      name,
      description,
      brand,
      category,
      price,
      compareAtPrice,
      sku,
      stock,
      sizes,
      colors,
      images,
      isFeatured,
      isActive,
    };

    const product = await updateProductService(id, updateData);

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: {
        product,
      },
    });

  } catch (error) {
    console.error("Update product error:", error);

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update product",
    });
  }
};


/* =========================================================
   CHANGE PRODUCT STATUS
========================================================= */

export const changeProductStatus = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });

      return;
    }

    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isActive must be a boolean",
      });

      return;
    }

    const product = await updateProductStatus(
      id,
      isActive
    );

    res.status(200).json({
      success: true,
      message: `Product ${
        isActive ? "activated" : "deactivated"
      } successfully`,
      data: {
        product,
      },
    });
  } catch (error) {
    console.error(
      "Change product status error:",
      error
    );

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update product status",
    });
  }
};

/* =========================================================
   DELETE PRODUCT
========================================================= */

export const deleteProduct = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });

      return;
    }

    const product =
      await deleteProductService(id);

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    console.error("Delete product error:", error);

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to delete product",
    });
  }
};


