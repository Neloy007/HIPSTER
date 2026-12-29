
import mongoose, {
  Document,
  Model,
  Schema,
  Types,
} from "mongoose";

/* =========================================================
   ORDER ITEM INTERFACE
========================================================= */

export interface IOrderItem {
  product: Types.ObjectId;
  name: string;
  slug: string;
  sku: string;
  image: string;
  price: number;
  quantity: number;
  size?: string;
  color?: {
    name: string;
    hex: string;
  };
  subtotal: number;
}

/* =========================================================
   ORDER INTERFACE
========================================================= */

export interface IOrder extends Document {
  orderNumber: string;
  user?: Types.ObjectId;

  customer: {
    name: string;
    phone: string;
    email?: string;
  };

  shippingAddress: {
    address: string;
    city: string;
    area?: string;
    postalCode?: string;
  };

  items: IOrderItem[];

  subtotal: number;
  deliveryCharge: number;
  total: number;

  paymentMethod: "cod";

  paymentStatus: "pending" | "paid" | "failed";

  status:
    | "pending"
    | "confirmed"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled";

  reservationCartId: string;
  stockDeducted: boolean;
  isTrashed: boolean;
  trashedAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

/* =========================================================
   ORDER ITEM SCHEMA
========================================================= */

const orderItemSchema = new Schema<IOrderItem>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
    },

    sku: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    size: {
      type: String,
      trim: true,
    },

    color: {
      name: {
        type: String,
        trim: true,
      },

      hex: {
        type: String,
        trim: true,
      },
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

/* =========================================================
   ORDER SCHEMA
========================================================= */

const orderSchema = new Schema<IOrder>(
  {    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    customer: {
      name: {
        type: String,
        required: true,
        trim: true,
      },

      phone: {
        type: String,
        required: true,
        trim: true,
      },

      email: {
        type: String,
        trim: true,
        lowercase: true,
      },
    },

    shippingAddress: {
      address: {
        type: String,
        required: true,
        trim: true,
      },

      city: {
        type: String,
        required: true,
        trim: true,
      },

      area: {
        type: String,
        trim: true,
      },

      postalCode: {
        type: String,
        trim: true,
      },
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) =>
          items.length > 0,
        message: "Order must contain at least one product",
      },
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    total: {
      type: Number,
      required: true,
      min: 0,
    },

    paymentMethod: {
      type: String,
      enum: ["cod"],
      default: "cod",
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ],
      default: "pending",
    },

    reservationCartId: {
      type: String,
      trim: true,
      default: "",
    },

    stockDeducted: {
      type: Boolean,
      default: false,
    },

    isTrashed: {
      type: Boolean,
      default: false,
      index: true,
    },

    trashedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/* =========================================================
   ORDER MODEL
========================================================= */

const Order: Model<IOrder> =
  mongoose.models.Order ||
  mongoose.model<IOrder>("Order", orderSchema);

export default Order;


