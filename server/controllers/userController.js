import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { asyncHandler, cookieOptions, signToken } from "../utils/helpers.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/user/register  { name, email, password }
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ success: false, message: "Missing details" });
  if (!EMAIL_RE.test(email))
    return res.status(400).json({ success: false, message: "Invalid email" });
  if (password.length < 6)
    return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return res.status(409).json({ success: false, message: "User already exists" });

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed });

  res.cookie("token", signToken({ id: user._id }), cookieOptions());
  res.status(201).json({ success: true, user: { email: user.email, name: user.name } });
});

// POST /api/user/login  { email, password }
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: "Email and password are required" });

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) return res.status(401).json({ success: false, message: "Invalid email or password" });

  res.cookie("token", signToken({ id: user._id }), cookieOptions());
  res.json({ success: true, user: { email: user.email, name: user.name } });
});

// GET /api/user/is-auth  -> also returns the saved cart so the frontend can restore it
export const isAuth = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ success: false, message: "Not authorized" });
  res.json({
    success: true,
    user: { email: user.email, name: user.name, cartItems: user.cartItems },
  });
});

// GET /api/user/logout
export const logout = (req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie("token", opts);
  res.json({ success: true, message: "Logged out" });
};
