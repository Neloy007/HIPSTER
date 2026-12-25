import { Router } from "express";

import {
  createOrder,
  getMyOrders,
  getCustomerOrderTracking,
  getAdminOrders,
  updateOrderStatus,
} from "../controllers/orderController";

import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/roleMiddleware";

const router = Router();

router.post("/", protect, createOrder);

router.get("/my", protect, getMyOrders);

router.get("/track", getCustomerOrderTracking);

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
