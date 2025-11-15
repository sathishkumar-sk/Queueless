// routes/stores.js
import express from "express";
import Store from "../models/Store.js";
import Counter from "../models/Counter.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// GET /api/stores/:id
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const store = await Store.findById(req.params.id).populate("counters");
    if (!store) return res.status(404).json({ msg: "Store not found" });
    res.json(store);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// PUT /api/stores/:id
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const store = await Store.findOne({ _id: req.params.id, owner: req.user.id });
    if (!store) return res.status(404).json({ msg: "Store not found or forbidden" });
    const { name, address } = req.body;
    if (name) store.name = name;
    if (address) store.address = address;
    await store.save();
    res.json(store);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// GET counters for store
// GET /api/stores/:id/counters
router.get("/:id/counters", authenticateToken, async (req, res) => {
  try {
    const counters = await Counter.find({ store: req.params.id });
    res.json(counters);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// POST /api/stores/:id/counters
router.post("/:id/counters", authenticateToken, async (req, res) => {
  try {
    const { name, maxTokens } = req.body;
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ msg: "Store not found" });

    // only store owner can create
    if (String(store.owner) !== String(req.user.id)) return res.status(403).json({ msg: "Forbidden" });

    const counter = await Counter.create({ name, maxTokens: maxTokens || 1000, store: store._id });
    store.counters.push(counter._id);
    await store.save();

    // emit via socket (if server set io)
    const io = req.app.get("io");
    if (io) io.to(`store_${store._id}`).emit("counter_created", counter);

    res.json(counter);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

export default router;
