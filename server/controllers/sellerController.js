import crypto from "crypto";
import { asyncHandler, cookieOptions, signToken } from "../utils/helpers.js";

// constant-time string comparison (hash first so lengths always match)
const safeEqual = (a = "", b = "") => {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

// POST /api/seller/login  { email, password }
export const sellerLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const valid =
    safeEqual(email, process.env.SELLER_EMAIL) && safeEqual(password, process.env.SELLER_PASSWORD);
  if (!valid) return res.status(401).json({ success: false, message: "Invalid credentials" });

  res.cookie("sellerToken", signToken({ role: "seller", email }), cookieOptions());
  res.json({ success: true, message: "Logged in" });
});

// GET /api/seller/is-auth  (behind authSeller)
export const isSellerAuth = (req, res) => res.json({ success: true });

// GET /api/seller/logout
export const sellerLogout = (req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie("sellerToken", opts);
  res.json({ success: true, message: "Logged out" });
};
