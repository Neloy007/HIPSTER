import { Router } from "express";

import {
  createOrder,
  getAdminOrders,
  updateOrderStatus,
} from "../controllers/orderController";

import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/roleMiddleware";

const router = Router();

router.post("/", createOrder);

router.get(
  "/admin/all",
  protect,
  adminOnly,
  getAdminOrders
);

router.patch(
  "/admin/:orderId/status",
  protect,
  adminOnly,
  updateOrderStatus
);

export default router;
