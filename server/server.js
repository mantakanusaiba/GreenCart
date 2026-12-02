import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import connectDB from "./configs/db.js";
import userRouter from "./routes/userRoutes.js";
import sellerRouter from "./routes/sellerRoutes.js";
import productRouter from "./routes/productRoutes.js";
import cartRouter from "./routes/cartRoutes.js";
import addressRouter from "./routes/addressRoutes.js";
import orderRouter from "./routes/orderRoutes.js";
import { stripeWebhooks } from "./controllers/orderController.js";

for (const key of ["MONGODB_URI", "JWT_SECRET", "SELLER_EMAIL", "SELLER_PASSWORD", "CLIENT_URL"]) {
  if (!process.env[key]) {
    console.error(`Missing required env var: ${key}`);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 4000;
const allowedOrigins = process.env.CLIENT_URL.split(",").map((s) => s.trim());

app.set("trust proxy", Number(process.env.TRUST_PROXY || 1));
app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));

// Stripe needs the raw body for signature verification -> must come BEFORE express.json()
app.post("/stripe", express.raw({ type: "application/json" }), stripeWebhooks);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/", (req, res) => res.send("GreenCart API is running"));
app.use("/api/user", userRouter);
app.use("/api/seller", sellerRouter);
app.use("/api/product", productRouter);
app.use("/api/cart", cartRouter);
app.use("/api/address", addressRouter);
app.use("/api/order", orderRouter);

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));

// central error handler (multer errors, DB errors, anything thrown in async handlers)
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.name === "MulterError" || err.message?.startsWith("Only ") ? 400 : err.status || 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? "Something went wrong" : err.message,
  });
});

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server listening on port ${PORT}`)))
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  });
