import { Router } from "express";
import { upload } from "../configs/multer.js";
import authSeller from "../middlewares/authSeller.js";
import { addProduct, productList, productById, changeStock } from "../controllers/productController.js";

const r = Router();

r.post("/add", authSeller, upload.array("images", 4), addProduct);
r.get("/list", productList);
r.get("/id", productById);
r.post("/stock", authSeller, changeStock);

export default r;
