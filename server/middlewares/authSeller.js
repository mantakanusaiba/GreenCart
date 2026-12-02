import jwt from "jsonwebtoken";

const authSeller = (req, res, next) => {
  const { sellerToken } = req.cookies;
  if (!sellerToken) return res.status(401).json({ success: false, message: "Not authorized" });
  try {
    const decoded = jwt.verify(sellerToken, process.env.JWT_SECRET);
    if (decoded.role !== "seller") throw new Error("not seller");
    next();
  } catch {
    res.status(401).json({ success: false, message: "Not authorized" });
  }
};

export default authSeller;
