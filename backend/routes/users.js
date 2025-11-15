// routes/users.js
import express from "express";
import User from "../models/User.js";
import Store from "../models/Store.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// GET /api/users/:id
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ msg: "Not found" });
    // optionally include store summary
    let storeSummary = null;
    if (user.storeId) {
      const store = await Store.findById(user.storeId).select("name address");
      storeSummary = store ? { id: store._id, name: store.name } : null;
    }
    res.json({ user, store: storeSummary });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// PUT /api/users/:id
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    if (req.user.id !== req.params.id) return res.status(403).json({ msg: "Forbidden" });

    const { name } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: "Not found" });
    if (name) user.name = name;
    await user.save();
    res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role, storeId: user.storeId } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

export default router;
