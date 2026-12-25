
import { Request, Response } from "express";
import mongoose from "mongoose";
import Product from "../models/Product";
import Order from "../models/Order";
import User from "../models/User";
import { AuthRequest } from "../middleware/authMiddleware";

/* =========================================================
   CREATE ORDER - CASH ON DELIVERY
========================================================= */

export const createOrder = async (
  req: AuthRequest,
  res: Response
) => {
  const reservedProducts: {
    productId: string;
    quantity: number;
  }[] = [];

  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        success: false,
        message: "Customer account required",
      });
    }

    const account = await User.findById(req.user.id).select("name email role");

    if (!account || account.role !== "CUSTOMER") {
      return res.status(403).json({
        success: false,
        message: "Valid customer account required",
      });
    }

    const {
      customer,
      shippingAddress,
      items,
    } = req.body;

    // CUSTOMER VALIDATION
    if (!customer?.phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer phone is required",
      });
    }

    // ADDRESS VALIDATION
    if (
      !shippingAddress?.address?.trim() ||
      !shippingAddress?.city?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Shipping address and city are required",
      });
    }

    // ITEMS VALIDATION
    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order items",
      });
    }

    // VALIDATE PRODUCT IDS AND QUANTITIES
    const quantityMap = new Map<string, number>();

    for (const item of items) {
      if (
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        Number(item.quantity) > 99
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity",
        });
      }

      const productId = String(item.productId);

      quantityMap.set(
        productId,
        (quantityMap.get(productId) || 0) +
          Number(item.quantity)
      );
    }

    // GET REAL PRODUCTS FROM DATABASE
    const productIds = Array.from(quantityMap.keys());

    const products = await Product.find({
      _id: { $in: productIds },
      isActive: true,
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more products are unavailable",
      });
    }

    // BUILD ORDER ITEMS USING DATABASE DATA
    const orderItems = [];

    for (const item of items) {
      const product = products.find(
        (p) => p._id.toString() === String(item.productId)
      );

      if (!product) {
        return res.status(400).json({
          success: false,
          message: "Product not found",
        });
      }

      const quantity = Number(item.quantity);

      // SIZE VALIDATION
      if (
        item.size &&
        !product.sizes.includes(item.size)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid size for ${product.name}`,
        });
      }

      // COLOR VALIDATION
      let selectedColor;

      if (item.color) {
        selectedColor = product.colors.find(
          (color) =>
            color.name.toLowerCase() ===
            String(item.color.name).toLowerCase()
        );

        if (!selectedColor) {
          return res.status(400).json({
            success: false,
            message: `Invalid color for ${product.name}`,
          });
        }
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        image: product.images[0] || "",
        price: product.price,
        quantity,
        ...(item.size ? { size: item.size } : {}),
        ...(selectedColor
          ? {
              color: {
                name: selectedColor.name,
                hex: selectedColor.hex,
              },
            }
          : {}),
        subtotal: product.price * quantity,
      });
    }

    // CALCULATE TOTAL
    const subtotal = orderItems.reduce(
      (total, item) => total + item.subtotal,
      0
    );

const deliveryCharge = 0;
    const total = subtotal + deliveryCharge;

    // RESERVE STOCK
    for (const [productId, quantity] of quantityMap) {
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: productId,
          isActive: true,
          stock: { $gte: quantity },
        },
        {
          $inc: { stock: -quantity },
        },
        {
          new: true,
        }
      );

      if (!updatedProduct) {
        // RESTORE PREVIOUSLY RESERVED STOCK
        for (const reserved of reservedProducts) {
          await Product.updateOne(
            { _id: reserved.productId },
            { $inc: { stock: reserved.quantity } }
          );
        }

        return res.status(400).json({
          success: false,
          message: "Insufficient stock for one or more products",
        });
      }

      reservedProducts.push({
        productId,
        quantity,
      });
    }

    // GENERATE ORDER NUMBER
    const orderNumber =
      `HIP-${Date.now()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;

    // CREATE ORDER
    const order = await Order.create({
      orderNumber,
      user: account._id,

      customer: {
        name: account.name,
        phone: customer.phone.trim(),
        email: account.email,
      },

      shippingAddress: {
        address: shippingAddress.address.trim(),
        city: shippingAddress.city.trim(),
        area: shippingAddress.area?.trim() || undefined,
        postalCode:
          shippingAddress.postalCode?.trim() || undefined,
      },

      items: orderItems,
      subtotal,
      deliveryCharge,
      total,

      paymentMethod: "cod",
      paymentStatus: "pending",
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    // RESTORE RESERVED STOCK IF ORDER CREATION FAILS
    for (const reserved of reservedProducts) {
      try {
        await Product.updateOne(
          { _id: reserved.productId },
          { $inc: { stock: reserved.quantity } }
        );
      } catch (restoreError) {
        console.error(
          "Stock restoration failed:",
          restoreError
        );
      }
    }

    console.error("Create order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to place order",
    });
  }
};

/* =========================================================
   CUSTOMER - GET MY ACCOUNT ORDERS
========================================================= */

export const getMyOrders = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (!req.user || req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        success: false,
        message: "Customer account required",
      });
    }

    const orders = await Order.find({
      user: req.user.id,
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get customer orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your orders",
    });
  }
};
/* =========================================================
   CUSTOMER - TRACK ORDER
========================================================= */

export const getCustomerOrderTracking = async (
  req: Request,
  res: Response
) => {
  try {
    const orderNumber =
      typeof req.query.orderNumber === "string"
        ? req.query.orderNumber.trim().toUpperCase()
        : "";

    const phone =
      typeof req.query.phone === "string"
        ? req.query.phone.trim()
        : "";

    if (!orderNumber || !phone) {
      return res.status(400).json({
        success: false,
        message: "Order number and phone number are required",
      });
    }

    const order = await Order.findOne({
      orderNumber,
      "customer.phone": phone,
    })
      .select(
        "orderNumber customer.name items.name items.image items.quantity items.size items.color items.price items.subtotal subtotal deliveryCharge total paymentMethod paymentStatus status createdAt updatedAt"
      )
      .lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found. Check your order number and phone number.",
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Customer order tracking error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to track order right now",
    });
  }
};
/* =========================================================
   GET ALL ADMIN ORDERS
========================================================= */

export const getAdminOrders = async (
  _req: Request,
  res: Response
) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get admin orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};

/* =========================================================
   ADMIN - UPDATE ORDER STATUS
========================================================= */

export const updateOrderStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const orderId = req.params.orderId;
    const { status } = req.body;

    if (typeof orderId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const allowedStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findByIdAndUpdate(
      orderId,
      { $set: { status } },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });

  } catch (error) {
    console.error("Update order status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
};

