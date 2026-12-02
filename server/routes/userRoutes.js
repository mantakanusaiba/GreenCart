import { Router } from "express";
import rateLimit from "express-rate-limit";
import { register, login, isAuth, logout } from "../controllers/userController.js";
import authUser from "../middlewares/authUser.js";

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const r = Router();

r.post("/register", limiter, register);
r.post("/login", limiter, login);
r.get("/is-auth", authUser, isAuth);
r.get("/logout", logout);

export default r;
