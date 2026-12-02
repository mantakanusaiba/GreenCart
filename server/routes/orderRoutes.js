import { Router } from "express";
import authUser from "../middlewares/authUser.js";
import authSeller from "../middlewares/authSeller.js";
import {
  placeOrderCOD,
  placeOrderStripe,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";

const r = Router();

r.post("/cod", authUser, placeOrderCOD);
r.post("/stripe", authUser, placeOrderStripe);
r.get("/user", authUser, getUserOrders);
r.get("/seller", authSeller, getAllOrders);
r.post("/status", authSeller, updateOrderStatus);

export default r;
