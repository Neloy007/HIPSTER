import { Request, Response } from "express";
import mongoose from "mongoose";
import {
  syncCartReservations,
  ReservationItem,
} from "../services/stockReservationService";

export const syncStockReservations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { cartId, items } = req.body;

    if (
      typeof cartId !== "string" ||
      !/^[a-zA-Z0-9_-]{8,128}$/.test(cartId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid cart ID",
      });
      return;
    }

    if (
      !Array.isArray(items) ||
      items.length > 50
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid cart items",
      });
      return;
    }

    const quantityMap = new Map<string, number>();

    for (const item of items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid product or quantity",
        });
        return;
      }

      const productId = item.productId;

      quantityMap.set(
        productId,
        (quantityMap.get(productId) || 0) +
          item.quantity
      );
    }

    const normalizedItems: ReservationItem[] =
      Array.from(quantityMap.entries()).map(
        ([productId, quantity]) => ({
          productId,
          quantity,
        })
      );

    if (
      normalizedItems.some(
        (item) => item.quantity > 99
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Maximum quantity per product is 99",
      });
      return;
    }

    const result = await syncCartReservations(
      cartId,
      normalizedItems
    );

    res.status(200).json({
      success: true,
      message: "Stock reservation updated",
      data: result,
    });
  } catch (error) {
    console.error("Stock reservation error:", error);

    res.status(409).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to reserve stock",
    });
  }
};
