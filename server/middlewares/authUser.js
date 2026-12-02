import jwt from "jsonwebtoken";

const authUser = (req, res, next) => {
  const { token } = req.cookies;
  if (!token) return res.status(401).json({ success: false, message: "Not authorized" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id) throw new Error("bad token");
    req.userId = decoded.id; // always taken from the token, never from the request body
    next();
  } catch {
    res.status(401).json({ success: false, message: "Not authorized" });
  }
};

export default authUser;
