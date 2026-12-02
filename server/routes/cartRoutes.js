import { Router } from "express";
import authUser from "../middlewares/authUser.js";
import { updateCart } from "../controllers/cartController.js";

const r = Router();
r.post("/update", authUser, updateCart);
export default r;
