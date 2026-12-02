import User from "../models/User.js";
import { asyncHandler, isValidId } from "../utils/helpers.js";

// POST /api/cart/update   { cartItems: { productId: quantity } }
export const updateCart = asyncHandler(async (req, res) => {
  const { cartItems } = req.body;
  if (!cartItems || typeof cartItems !== "object" || Array.isArray(cartItems))
    return res.status(400).json({ success: false, message: "Invalid cart" });

  // keep only well-formed entries
  const clean = {};
  for (const [id, qty] of Object.entries(cartItems)) {
    const q = Number(qty);
    if (isValidId(id) && Number.isInteger(q) && q > 0 && q <= 99) clean[id] = q;
  }

  await User.findByIdAndUpdate(req.userId, { cartItems: clean });
  res.json({ success: true, message: "Cart updated" });
});
