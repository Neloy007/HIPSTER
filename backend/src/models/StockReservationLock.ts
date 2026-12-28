import mongoose, { Document, Schema } from "mongoose";

interface IStockReservationLock extends Document {
  product: mongoose.Types.ObjectId;
  version: number;
}

const stockReservationLockSchema =
  new Schema<IStockReservationLock>(
    {
      product: {
        type: Schema.Types.ObjectId,
        ref: "Product",
        required: true,
        unique: true,
      },
      version: {
        type: Number,
        default: 0,
      },
    },
    { timestamps: false }
  );

export default mongoose.models.StockReservationLock ||
  mongoose.model<IStockReservationLock>(
    "StockReservationLock",
    stockReservationLockSchema
  );
