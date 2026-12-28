
import { Request, Response } from "express";
import mongoose from "mongoose";
import Product from "../models/Product";
import StockReservation from "../models/StockReservation";
import Order from "../models/Order";
import User from "../models/User";
import { AuthRequest } from "../middleware/authMiddleware";
import {
  lockProductsForTransaction,
  deleteCartReservations,
} from "../services/stockReservationService";

/* =========================================================
   CREATE ORDER - CASH ON DELIVERY
========================================================= */

export const createOrder = async (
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

    const account = await User.findById(req.user.id).select(
      "name email role"
    );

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
      reservationCartId,
    } = req.body;

    if (
      typeof reservationCartId !== "string" ||
      !/^[a-zA-Z0-9_-]{8,128}$/.test(reservationCartId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid stock reservation cart ID is required",
      });
    }

    if (!customer?.phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer phone is required",
      });
    }

    if (
      !shippingAddress?.address?.trim() ||
      !shippingAddress?.city?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Shipping address and city are required",
      });
    }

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

    if (
      Array.from(quantityMap.values()).some(
        (quantity) => quantity > 99
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Maximum quantity per product is 99",
      });
    }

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

    // Build order items using database values.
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

      if (
        item.size &&
        !product.sizes.includes(item.size)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid size for ${product.name}`,
        });
      }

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

    const subtotal = orderItems.reduce(
      (total, item) => total + item.subtotal,
      0
    );

    const deliveryCharge = 0;
    const total = subtotal + deliveryCharge;

    const orderNumber =
      `HIP-${Date.now()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;

    const orderData = {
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

      paymentMethod: "cod" as const,
      paymentStatus: "pending" as const,
      status: "pending" as const,
    };

    // STOCK DECREMENT + ORDER CREATION + RESERVATION CONSUMPTION
    // All three operations succeed or roll back together.
    const session = await mongoose.startSession();
    let order: any = null;

    try {
      await session.withTransaction(async () => {
        // Serialize stock operations for these products.
        await lockProductsForTransaction(
          session,
          productIds
        );

        // Read every active reservation belonging to this cart.
        const activeReservations = await StockReservation.find({
          cartId: reservationCartId,
          expiresAt: { $gt: new Date() },
        })
          .session(session)
          .lean();

        const reservationMap = new Map<string, number>();

        for (const reservation of activeReservations) {
          const id = String(reservation.product);

          reservationMap.set(
            id,
            (reservationMap.get(id) || 0) +
              Number(reservation.quantity)
          );
        }

        // Require an exact match: no missing or extra products.
        if (reservationMap.size !== quantityMap.size) {
          throw new Error(
            "Cart reservation does not match checkout items. Please refresh your bag."
          );
        }

        for (const [productId, quantity] of quantityMap) {
          if (reservationMap.get(productId) !== quantity) {
            throw new Error(
              "Reserved quantities changed. Please refresh your bag."
            );
          }
        }

        // Decrement original MongoDB stock exactly once.
        for (const [productId, quantity] of quantityMap) {
          const stockUpdate = await Product.updateOne(
            {
              _id: productId,
              isActive: true,
              stock: { $gte: quantity },
            },
            {
              $inc: { stock: -quantity },
            },
            {
              session,
            }
          );

          if (stockUpdate.modifiedCount !== 1) {
            throw new Error(
              "Insufficient stock for one or more products."
            );
          }
        }

        // Create order inside the same transaction.
        const createdOrders = await Order.create(
          [orderData],
          { session }
        );

        order = createdOrders[0];

        // Consume reservations only after successful order creation.
        await deleteCartReservations(
          reservationCartId,
          session
        );
      });
    } finally {
      await session.endSession();
    }

    if (!order) {
      throw new Error("Order transaction did not complete.");
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    console.error("Create order error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Failed to place order";

    const isConflict =
      /reservation|reserved|stock|available|checkout items/i.test(
        message
      );

    return res.status(isConflict ? 409 : 500).json({
      success: false,
      message: isConflict
        ? message
        : "Failed to place order",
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


