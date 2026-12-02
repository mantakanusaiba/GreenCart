import { Router } from "express";
import rateLimit from "express-rate-limit";
import { sellerLogin, isSellerAuth, sellerLogout } from "../controllers/sellerController.js";
import authSeller from "../middlewares/authSeller.js";

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
const r = Router();

r.post("/login", limiter, sellerLogin);
r.get("/is-auth", authSeller, isSellerAuth);
r.get("/logout", sellerLogout);

export default r;
