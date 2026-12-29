import mongoose from "mongoose";
import Product from "../models/Product";
import StockReservation from "../models/StockReservation";
import StockReservationLock from "../models/StockReservationLock";

export interface ReservationItem {
  productId: string;
  quantity: number;
}

const RESERVATION_MINUTES = 5;

export const lockProductsForTransaction = async (
  session: mongoose.ClientSession,
  productIds: string[]
): Promise<void> => {
  const sortedIds = [...new Set(productIds)].sort();

  for (const productId of sortedIds) {
    await StockReservationLock.updateOne(
      { product: new mongoose.Types.ObjectId(productId) },
      {
        $setOnInsert: {
          product: new mongoose.Types.ObjectId(productId),
        },
        $inc: { version: 1 },
      },
      {
        upsert: true,
        session,
      }
    );
  }
};

export const getReservationTotals = async (
  productIds: string[],
  session?: mongoose.ClientSession
): Promise<Map<string, number>> => {
  const ids = productIds.map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  if (ids.length === 0) return new Map();

  const reservations = await StockReservation.aggregate([
    {
      $match: {
        product: { $in: ids },
        expiresAt: { $gt: new Date() },
      },
    },
    {
      $group: {
        _id: "$product",
        reservedQuantity: { $sum: "$quantity" },
      },
    },
  ]).session(session || null);

  return new Map(
    reservations.map((entry) => [
      String(entry._id),
      Number(entry.reservedQuantity || 0),
    ])
  );
};

export const getCartReservationTotals = async (
  cartId: string,
  productIds: string[],
  session: mongoose.ClientSession
): Promise<Map<string, number>> => {
  const ids = productIds.map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  const reservations = await StockReservation.aggregate([
    {
      $match: {
        cartId,
        product: { $in: ids },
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

  return new Map(
    reservations.map((entry) => [
      String(entry._id),
      Number(entry.reservedQuantity || 0),
    ])
  );
};

export const syncCartReservations = async (
  cartId: string,
  items: ReservationItem[]
): Promise<{ expiresAt: Date; items: ReservationItem[] }> => {
  const session = await mongoose.startSession();

  let result = {
    expiresAt: new Date(),
    items,
  };

  try {
    await session.withTransaction(async () => {
      const existing = await StockReservation.find({
        cartId,
        expiresAt: { $gt: new Date() },
      })
        .select("product")
        .session(session)
        .lean();

      const allProductIds = [
        ...new Set([
          ...existing.map((entry) => String(entry.product)),
          ...items.map((entry) => entry.productId),
        ]),
      ];

      await lockProductsForTransaction(
        session,
        allProductIds
      );

      const products = await Product.find({
        _id: { $in: items.map((item) => item.productId) },
        isActive: true,
      })
        .select("_id stock")
        .session(session)
        .lean();

      if (products.length !== items.length) {
        throw new Error(
          "One or more products are unavailable"
        );
      }

      const otherReservations =
        items.length > 0
          ? await StockReservation.aggregate([
              {
                $match: {
                  product: {
                    $in: items.map(
                      (item) =>
                        new mongoose.Types.ObjectId(
                          item.productId
                        )
                    ),
                  },
                  cartId: { $ne: cartId },
                  expiresAt: { $gt: new Date() },
                },
              },
              {
                $group: {
                  _id: "$product",
                  quantity: { $sum: "$quantity" },
                },
              },
            ]).session(session)
          : [];

      const otherTotals = new Map(
        otherReservations.map((entry) => [
          String(entry._id),
          Number(entry.quantity || 0),
        ])
      );

      for (const item of items) {
        const product = products.find(
          (entry) =>
            String(entry._id) === item.productId
        );

        if (!product) {
          throw new Error("Product not found");
        }

        const otherReserved =
          otherTotals.get(item.productId) || 0;

        const available =
          Number(product.stock || 0) - otherReserved;

        if (item.quantity > available) {
          throw new Error(
            `Only ${Math.max(0, available)} item(s) available`
          );
        }
      }

      await StockReservation.deleteMany(
        { cartId },
        { session }
      );

      const expiresAt = new Date(
        Date.now() + RESERVATION_MINUTES * 60 * 1000
      );

      if (items.length > 0) {
        await StockReservation.insertMany(
          items.map((item) => ({
            cartId,
            product: new mongoose.Types.ObjectId(
              item.productId
            ),
            quantity: item.quantity,
            expiresAt,
          })),
          { session }
        );
      }

      result = { expiresAt, items };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

export const deleteCartReservations = async (
  cartId: string,
  session: mongoose.ClientSession
): Promise<void> => {
  await StockReservation.deleteMany(
    { cartId },
    { session }
  );
};

