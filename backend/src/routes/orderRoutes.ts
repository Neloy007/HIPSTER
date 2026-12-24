
import { Router } from "express";

import {
  createOrder,
  getAdminOrders,
} from "../controllers/orderController";

import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/roleMiddleware";

const router = Router();

/* =========================================================
   CUSTOMER - PLACE ORDER
========================================================= */

router.post("/", createOrder);

/* =========================================================
   ADMIN - GET ALL ORDERS
========================================================= */

router.get(
  "/admin/all",
  protect,
  adminOnly,
  getAdminOrders
);

export default router;
