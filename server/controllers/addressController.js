import Address from "../models/Address.js";
import { asyncHandler } from "../utils/helpers.js";

const FIELDS = ["firstName", "lastName", "email", "street", "city", "state", "zipcode", "country", "phone"];

// POST /api/address/add   { address: {...} }
export const addAddress = asyncHandler(async (req, res) => {
  const input = req.body.address || {};
  const missing = FIELDS.filter((f) => input[f] === undefined || String(input[f]).trim() === "");
  if (missing.length)
    return res.status(400).json({ success: false, message: `Missing: ${missing.join(", ")}` });

  const zipcode = Number(input.zipcode);
  if (!Number.isFinite(zipcode))
    return res.status(400).json({ success: false, message: "Invalid zip code" });

  // whitelist fields so nothing else (e.g. userId) can be injected
  const doc = Object.fromEntries(FIELDS.map((f) => [f, input[f]]));
  doc.zipcode = zipcode;
  await Address.create({ ...doc, userId: req.userId });

  res.status(201).json({ success: true, message: "Address added" });
});

// GET /api/address/get
export const getAddress = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json({ success: true, addresses });
});
