import { Router } from "express";

import {
  createOrder,
  getMyOrders,
  getCustomerOrderTracking,
  getAdminOrders,
  getAdminTrashOrders,
  moveOrderToTrash,
  restoreOrderFromTrash,
  permanentlyDeleteOrder,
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

router.get(
  "/admin/trash",
  protect,
  adminOnly,
  getAdminTrashOrders
);

router.patch(
  "/admin/:orderId/trash",
  protect,
  adminOnly,
  moveOrderToTrash
);

router.patch(
  "/admin/:orderId/restore",
  protect,
  adminOnly,
  restoreOrderFromTrash
);

router.delete(
  "/admin/:orderId/permanent",
  protect,
  adminOnly,
  permanentlyDeleteOrder
);
export default router;
