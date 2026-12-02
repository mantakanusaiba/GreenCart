import { Router } from "express";
import authUser from "../middlewares/authUser.js";
import { addAddress, getAddress } from "../controllers/addressController.js";

const r = Router();
r.post("/add", authUser, addAddress);
r.get("/get", authUser, getAddress);
export default r;
