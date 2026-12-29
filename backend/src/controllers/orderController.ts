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
   IMPORTANT:
   - Order placement does NOT deduct MongoDB stock.
   - Active cart reservation remains until Admin confirms,
     cancels, or the reservation expires.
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

    if (
      typeof customer?.phone !== "string" ||
      !customer.phone.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer phone is required",
      });
    }

    if (
      typeof shippingAddress?.address !== "string" ||
      !shippingAddress.address.trim() ||
      typeof shippingAddress?.city !== "string" ||
      !shippingAddress.city.trim()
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

    const orderItems: any[] = [];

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

      let selectedColor: { name: string; hex: string } | undefined;

      if (item.color) {
        selectedColor = product.colors.find(
          (color) =>
            color.name.toLowerCase() ===
            String(
              typeof item.color === "string"
                ? item.color
                : item.color.name
            ).toLowerCase()
        );

        if (!selectedColor) {
          return res.status(400).json({
            success: false,
            message: `Invalid color for ${product.name}`,
          });
        }
      }

      const itemSubtotal = product.price * quantity;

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
        subtotal: itemSubtotal,
      });
    }

    const subtotal = orderItems.reduce(
      (total, item) =>
        total + item.price * item.quantity,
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

      reservationCartId,
      stockDeducted: false,
    };

    const session = await mongoose.startSession();
    let order: any = null;

    try {
      await session.withTransaction(async () => {
        await lockProductsForTransaction(
          session,
          productIds
        );

        // Prevent duplicate orders from the same active cart.
        const existingOrder = await Order.findOne({
          reservationCartId,
          status: { $ne: "cancelled" },
        }).session(session);

        if (existingOrder) {
          throw new Error(
            "An order has already been created from this cart."
          );
        }

        // Check that this cart still owns its active reservations.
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

        if (reservationMap.size !== quantityMap.size) {
          throw new Error(
            "Cart reservation expired or does not match checkout items. Please refresh your bag."
          );
        }

        for (const [productId, quantity] of quantityMap) {
          if (reservationMap.get(productId) !== quantity) {
            throw new Error(
              "Reserved quantities changed. Please refresh your bag."
            );
          }
        }

        // IMPORTANT:
        // No Product.stock update here.
        // No reservation deletion here.
        // Stock remains unchanged until Admin confirms.

        const createdOrders = await Order.create(
          [orderData],
          { session }
        );

        order = createdOrders[0];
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
      /reservation|reserved|stock|available|checkout items|already been created/i.test(
        message
      );

    return res.status(isConflict ? 409 : 500).json({
      success: false,
      message,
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
        message:
          "Order not found. Check your order number and phone number.",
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

   Confirm / Processing / Shipped / Delivered:
   - Deduct stock once.
   - Consume cart reservation.

   Pending cancellation:
   - Release reservation.
   - Do not change MongoDB stock.

   Confirmed cancellation:
   - Restore stock once.

   Duplicate status requests:
   - Never deduct or restore stock twice.
========================================================= */

export const updateOrderStatus = async (
  req: Request,
  res: Response
) => {
  const orderId = req.params.orderId;
  const { status } = req.body;

  const allowedStatuses = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ];

  if (
    typeof orderId !== "string" ||
    !mongoose.Types.ObjectId.isValid(orderId)
  ) {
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

  const session = await mongoose.startSession();
  let updatedOrder: any = null;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      // Cancelled orders cannot be reopened.
      if (
        order.status === "cancelled" &&
        status !== "cancelled"
      ) {
        throw new Error(
          "A cancelled order cannot be reopened."
        );
      }

      // Repeated cancellation is safe.
      if (
        order.status === "cancelled" &&
        status === "cancelled"
      ) {
        updatedOrder = order;
        return;
      }

      const productQuantities = new Map<string, number>();

      for (const item of order.items) {
        const productId = String(item.product);

        productQuantities.set(
          productId,
          (productQuantities.get(productId) || 0) +
            Number(item.quantity)
        );
      }

      const productIds = Array.from(
        productQuantities.keys()
      );

      const requiresStockDeduction = [
        "confirmed",
        "processing",
        "shipped",
        "delivered",
      ].includes(status);

      // Deduct stock only when the order first becomes committed.
      if (requiresStockDeduction && !order.stockDeducted) {
        await lockProductsForTransaction(
          session,
          productIds
        );

        // Every order must have its own valid active reservation.
        if (
          typeof order.reservationCartId !== "string" ||
          !/^[a-zA-Z0-9_-]{8,128}$/.test(order.reservationCartId)
        ) {
          throw new Error(
            "Stock reservation is missing. This order cannot be confirmed."
          );
        }

        const activeReservations = await StockReservation.find({
          cartId: order.reservationCartId,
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

        if (reservationMap.size !== productQuantities.size) {
          throw new Error(
            "Stock reservation expired or is missing. This order cannot be confirmed."
          );
        }

        for (const [productId, quantity] of productQuantities) {
          if (reservationMap.get(productId) !== quantity) {
            throw new Error(
              "Stock reservation does not match this order."
            );
          }
        }

        // Exclude this order's reservation and protect other customers' reservations.
        const otherReservations = await StockReservation.aggregate([
          {
            $match: {
              product: {
                $in: productIds.map(
                  (id) => new mongoose.Types.ObjectId(id)
                ),
              },
              cartId: { $ne: order.reservationCartId },
              expiresAt: { $gt: new Date() },
            },
          },
          {
            $group: {
              _id: "$product",
              reservedQuantity: { $sum: "$quantity" },
            },
          },
        ]).session(session);

        const otherReservationMap = new Map<string, number>(
          otherReservations.map((entry) => [
            String(entry._id),
            Number(entry.reservedQuantity),
          ])
        );

        // Deduct only stock that is not reserved by other customers.
        for (const [productId, quantity] of productQuantities) {
          const otherReserved =
            otherReservationMap.get(productId) || 0;

          const stockUpdate = await Product.updateOne(
            {
              _id: productId,
              stock: { $gte: quantity + otherReserved },
            },
            {
              $inc: { stock: -quantity },
            },
            { session }
          );

          if (stockUpdate.modifiedCount !== 1) {
            throw new Error(
              "Insufficient available stock after protecting other customers' reservations. Order cannot be confirmed."
            );
          }
        }

        order.stockDeducted = true;

        // Reservation is consumed only after successful confirmation.
        if (order.reservationCartId) {
          await deleteCartReservations(
            order.reservationCartId,
            session
          );
        }
      }

      // Cancellation: restore only if stock was previously deducted.
      if (status === "cancelled") {
        if (order.stockDeducted) {
          await lockProductsForTransaction(
            session,
            productIds
          );

          for (const [productId, quantity] of productQuantities) {
            const restoreResult = await Product.updateOne(
              { _id: productId },
              {
                $inc: { stock: quantity },
              },
              { session }
            );

            if (restoreResult.matchedCount !== 1) {
              throw new Error(
                "A product could not be found while restoring stock."
              );
            }
          }

          order.stockDeducted = false;
        }

        // Pending cancellation releases reservation without stock change.
        if (order.reservationCartId) {
          await deleteCartReservations(
            order.reservationCartId,
            session
          );
        }
      }

      // Do not allow a committed order to return to pending.
      if (
        status === "pending" &&
        order.status !== "pending"
      ) {
        throw new Error(
          "A confirmed order cannot return to pending."
        );
      }

      order.status = status as typeof order.status;

      await order.save({ session });

      updatedOrder = order;
    });

    if (!updatedOrder) {
      throw new Error("Order status transaction did not complete.");
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Update order status error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Failed to update order status";

    if (message === "ORDER_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(409).json({
      success: false,
      message,
    });
  } finally {
    await session.endSession();
  }
};
