import mongoose, { Document, Schema } from "mongoose";

export interface IStockReservation extends Document {
  cartId: string;
  product: mongoose.Types.ObjectId;
  quantity: number;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const stockReservationSchema = new Schema<IStockReservation>(
  {
    cartId: {
      type: String,
      required: true,
      trim: true,
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

stockReservationSchema.index(
  { cartId: 1, product: 1 },
  { unique: true }
);

stockReservationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

export default mongoose.models.StockReservation ||
  mongoose.model<IStockReservation>(
    "StockReservation",
    stockReservationSchema
  );
