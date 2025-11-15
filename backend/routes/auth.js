// routes/auth.js
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Store from "../models/Store.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "secret";

// check email (frontend uses to pre-populate)
router.post("/check-email", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ msg: "email required" });
  const user = await User.findOne({ email });
  return res.json({ exists: !!user });
});

// register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, storeName, storeAddress } = req.body;
    if (!email || !password) return res.status(400).json({ msg: "email/password required" });
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ msg: "Email already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, role: role || "user" });

    // If role=store, create a store and link
    let store = null;
    if (role === "store") {
      store = await Store.create({ name: storeName || `${name}'s Store`, address: storeAddress || "", owner: user._id });
      user.storeId = store._id;
      await user.save();
    }

    const token = jwt.sign({ id: user._id, role: role}, JWT_SECRET);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, storeId: user.storeId } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Registration failed" });
  }
});

// login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ msg: "email/password required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ msg: "User not found" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ msg: "Invalid password" });

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, storeId: user.storeId } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Login error" });
  }
});

export default router;
