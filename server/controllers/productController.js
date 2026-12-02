import Product from "../models/Product.js";
import { uploadBuffer } from "../configs/cloudinary.js";
import { asyncHandler, isValidId } from "../utils/helpers.js";

// POST /api/product/add   (seller) multipart/form-data
//   productData: JSON string { name, description, category, price, offerPrice }
//   images: up to 4 files
export const addProduct = asyncHandler(async (req, res) => {
  let data;
  try {
    data = JSON.parse(req.body.productData);
  } catch {
    return res.status(400).json({ success: false, message: "Invalid productData" });
  }

  const { name, category } = data;
  const price = Number(data.price);
  const offerPrice = Number(data.offerPrice);
  if (!name || !category || !Number.isFinite(price) || !Number.isFinite(offerPrice))
    return res.status(400).json({ success: false, message: "Missing or invalid fields" });
  if (price < 0 || offerPrice < 0 || offerPrice > price)
    return res.status(400).json({ success: false, message: "Offer price cannot exceed price" });

  // The UI sends a textarea string; the storefront expects an array of bullet lines.
  const description = Array.isArray(data.description)
    ? data.description
    : String(data.description || "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

  const files = req.files || [];
  if (files.length === 0)
    return res.status(400).json({ success: false, message: "At least one image is required" });

  const image = await Promise.all(files.map((f) => uploadBuffer(f.buffer)));
  await Product.create({ name, category, price, offerPrice, description, image });

  res.status(201).json({ success: true, message: "Product added" });
});

// GET /api/product/list   (public)
export const productList = asyncHandler(async (req, res) => {
  const products = await Product.find({}).sort({ createdAt: -1 });
  res.json({ success: true, products });
});

// GET /api/product/id?id=...   (public)
export const productById = asyncHandler(async (req, res) => {
  const { id } = req.query;
  if (!isValidId(id)) return res.status(400).json({ success: false, message: "Invalid product id" });
  const product = await Product.findById(id);
  if (!product) return res.status(404).json({ success: false, message: "Product not found" });
  res.json({ success: true, product });
});

// POST /api/product/stock   (seller)  { id, inStock }
export const changeStock = asyncHandler(async (req, res) => {
  const { id, inStock } = req.body;
  if (!isValidId(id) || typeof inStock !== "boolean")
    return res.status(400).json({ success: false, message: "Invalid request" });
  const product = await Product.findByIdAndUpdate(id, { inStock }, { new: true });
  if (!product) return res.status(404).json({ success: false, message: "Product not found" });
  res.json({ success: true, message: "Stock updated" });
});
