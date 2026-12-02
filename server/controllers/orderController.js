import Stripe from "stripe";
import Order, { ORDER_STATUSES } from "../models/Order.js";
import Product from "../models/Product.js";
import Address from "../models/Address.js";
import User from "../models/User.js";
import { asyncHandler, isValidId, round2, TAX_RATE } from "../utils/helpers.js";

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

// Orders visible in lists: COD orders, or online orders that were actually paid.
const VISIBLE = { $or: [{ paymentType: "COD" }, { isPaid: true }] };

const POPULATE = [{ path: "items.product" }, { path: "address" }];

/**
 * Validates the request and computes the total on the server.
 * The client only sends product ids + quantities; prices always come from the DB.
 */
const buildOrder = async (req) => {
  const { items, address } = req.body;
  if (!Array.isArray(items) || items.length === 0) return { error: "Cart is empty" };
  if (!isValidId(address)) return { error: "Invalid address" };

  const addr = await Address.findOne({ _id: address, userId: req.userId });
  if (!addr) return { error: "Address not found" };

  // merge duplicates + validate
  const qtyById = new Map();
  for (const it of items) {
    const q = Number(it.quantity);
    if (!isValidId(it.product) || !Number.isInteger(q) || q < 1 || q > 99)
      return { error: "Invalid item in cart" };
    qtyById.set(String(it.product), (qtyById.get(String(it.product)) || 0) + q);
  }

  const products = await Product.find({ _id: { $in: [...qtyById.keys()] } });
  if (products.length !== qtyById.size) return { error: "Some products no longer exist" };

  const outOfStock = products.find((p) => !p.inStock);
  if (outOfStock) return { error: `${outOfStock.name} is out of stock` };

  let subtotal = 0;
  const orderItems = products.map((p) => {
    const quantity = qtyById.get(String(p._id));
    subtotal += p.offerPrice * quantity;
    return { product: p._id, quantity };
  });

  const amount = round2(subtotal + subtotal * TAX_RATE);
  return { orderItems, amount, products, qtyById, addr };
};

// POST /api/order/cod   { items: [{product, quantity}], address }
export const placeOrderCOD = asyncHandler(async (req, res) => {
  const built = await buildOrder(req);
  if (built.error) return res.status(400).json({ success: false, message: built.error });

  await Order.create({
    userId: req.userId,
    items: built.orderItems,
    amount: built.amount,
    address: built.addr._id,
    paymentType: "COD",
  });
  await User.findByIdAndUpdate(req.userId, { cartItems: {} });

  res.status(201).json({ success: true, message: "Order placed" });
});

// POST /api/order/stripe   -> returns { url } to redirect the browser to Stripe Checkout
export const placeOrderStripe = asyncHandler(async (req, res) => {
  if (!stripe)
    return res.status(503).json({ success: false, message: "Online payment is not configured" });

  const built = await buildOrder(req);
  if (built.error) return res.status(400).json({ success: false, message: built.error });

  const order = await Order.create({
    userId: req.userId,
    items: built.orderItems,
    amount: built.amount,
    address: built.addr._id,
    paymentType: "Online",
  });

  const currency = process.env.STRIPE_CURRENCY || "usd";
  const toMinor = (n) => Math.round(n * 100);
  const clientUrl = process.env.CLIENT_URL.split(",")[0].trim();

  const line_items = built.products.map((p) => ({
    price_data: {
      currency,
      product_data: { name: p.name },
      unit_amount: toMinor(p.offerPrice),
    },
    quantity: built.qtyById.get(String(p._id)),
  }));
  const taxMinor = toMinor(built.amount) - line_items.reduce((s, l) => s + l.price_data.unit_amount * l.quantity, 0);
  if (taxMinor > 0)
    line_items.push({
      price_data: { currency, product_data: { name: "Tax (2%)" }, unit_amount: taxMinor },
      quantity: 1,
    });

  const session = await stripe.checkout.sessions.create({
    line_items,
    mode: "payment",
    success_url: `${clientUrl}/my-orders`,
    cancel_url: `${clientUrl}/cart`,
    metadata: { orderId: String(order._id), userId: String(req.userId) },
  });

  res.json({ success: true, url: session.url });
});

// POST /stripe  (raw body, registered in server.js before express.json)
export const stripeWebhooks = async (req, res) => {
  if (!stripe) return res.status(503).end();
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    const session = event.data.object;
    const { orderId, userId } = session.metadata || {};

    if (event.type === "checkout.session.completed" && orderId) {
      await Order.findByIdAndUpdate(orderId, { isPaid: true });
      await User.findByIdAndUpdate(userId, { cartItems: {} });
    } else if (event.type === "checkout.session.expired" && orderId) {
      await Order.deleteOne({ _id: orderId, isPaid: false });
    }
    res.json({ received: true });
  } catch (err) {
    console.error("Webhook handler error:", err);
    res.status(500).end();
  }
};

// GET /api/order/user
export const getUserOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.userId, ...VISIBLE })
    .populate(POPULATE)
    .sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

// GET /api/order/seller   (seller)
export const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find(VISIBLE).populate(POPULATE).sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

// POST /api/order/status   (seller)  { orderId, status }   -- extra, not used by the UI yet
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderId, status } = req.body;
  if (!isValidId(orderId) || !ORDER_STATUSES.includes(status))
    return res.status(400).json({ success: false, message: "Invalid request" });

  const update = { status };
  if (status === "Delivered") update.isPaid = true; // COD is collected on delivery
  const order = await Order.findByIdAndUpdate(orderId, update, { new: true });
  if (!order) return res.status(404).json({ success: false, message: "Order not found" });
  res.json({ success: true, message: "Status updated" });
});
