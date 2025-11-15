import Counter from "../models/Counter.js";
import QRCode from "qrcode";
import Token from "../models/Token.js";
import mongoose from "mongoose";
import Store from "../models/Store.js";


// ✅ Get all counters by store
export const getCounters = async (req, res) => {
  try {
    const { storeId } = req.params;
    const counters = await Counter.find({ storeId });
    const withRemaining = counters.map(c => ({
      ...c.toObject(),
      remaining: Math.max((c.lastTokenNumber || 0) - (c.currentTokenNumber || 0), 0)
    }));
    res.json(withRemaining);
  } catch (error) {
    res.status(500).json({ message: "Error fetching counters", error });
  }
};

// ✅ Create a new counter
export const createCounter = async (req, res) => {
  try {
    const { storeId } = req.params;
    const { name, counterNo, maxTokens } = req.body;

    if (!storeId || !name || !counterNo || !maxTokens) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const counter = new Counter({
      storeId,
      name,
      counterNo,
      maxTokens,
      status: "draft",
    });

    await counter.save();
    res.status(201).json(counter);
  } catch (error) {
    res.status(500).json({ message: "Error creating counter", error });
  }
};

// ✅ Update counter
export const updateCounter = async (req, res) => {
  try {
    const { counterId } = req.params;
    const updated = await Counter.findByIdAndUpdate(counterId, req.body, { new: true });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Error updating counter", error });
  }
};

// ✅ Generate QR Code and persist active status
export const generateCounterQR = async (req, res) => {
  try {
    const { storeId, counterId } = req.params;

    const counter = await Counter.findOne({ _id: counterId, storeId });
    if (!counter) return res.status(404).json({ message: "Counter not found" });

    // ✅ Create a token form URL (public link)
    const tokenFormUrl = `${process.env.CLIENT_URL}/token/${storeId}/${counterId}`;

    // ✅ Generate QR with redirect URL
    const qrImage = await QRCode.toDataURL(tokenFormUrl);

    // ✅ Save details to DB
    counter.qrCodeUrl = qrImage;
    counter.tokenFormUrl = tokenFormUrl;
    counter.status = "active";
    await counter.save();

    return res.json({
      message: "QR generated successfully",
      qrUrl: qrImage,
      tokenFormUrl,
      counter,
    });
  } catch (error) {
    console.error("Error generating QR:", error);
    return res.status(500).json({ message: "Error generating QR", error });
  }
};


export const deleteCounter = async (req, res) => {
  try {
    const { counterId } = req.params;
    const deleted = await Counter.findByIdAndDelete(counterId);
    if (!deleted) return res.status(404).json({ message: "Counter not found" });
    res.json({ message: "Counter deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting counter", error });
  }
};

export const getActiveCounters = async (req, res) => {
  try {
    const { storeId } = req.params;

    // Fetch all active counters for this store
    const counters = await Counter.find({ storeId, status: "active" });

    if (!counters || counters.length === 0) {
      return res.status(404).json({ message: "No active counters found" });
    }

    // Prepare a clean response
    const formatted = counters.map((c) => {
      const totalTokens = c.lastTokenNumber || 0;
      const served = c.currentTokenNumber || 0;
      const remaining = Math.max(totalTokens - served, 0);

      return {
        _id: c._id,
        name: c.name,
        counterNo: c.counterNo,
        status: c.status,
        maxTokens: c.maxTokens || 0,
        currentTokenNumber: c.currentTokenNumber || 0,
        lastTokenNumber: c.lastTokenNumber || 0,
        remaining,
      };
    });

    res.status(200).json(formatted);
  } catch (err) {
    console.error("getActiveCounters error:", err);
    res.status(500).json({ message: "Failed to fetch active counters" });
  }
};


// POST create token for a counter (atomic increment then create token)
export const createTokenForCounter = async (req, res) => {
  try {
    const { storeId, counterId } = req.params;
    const { name, phone, billNo } = req.body;
    const userId = req.user.id;


    if (!name || !phone) {
      return res.status(400).json({ message: "Name and phone are required" });
    }

    // // Inside createTokenForCounter
    if (req.user.role === "store") {
      return res.status(403).json({ message: "Store owners cannot register tokens" });
    }


    // Fetch counter
    const counter = await Counter.findOne({ _id: counterId, storeId });

    if (!counter) {

      return res.status(404).json({ message: "Counter not found" });
    }

    // Check limit
    if (counter.lastTokenNumber >= counter.maxTokens) {
      counter.status = "inactive";
      await counter.save();
      return res.status(400).json({ message: "All tokens issued for this counter" });
    }

    // Atomically increment lastTokenNumber
    const updated = await Counter.findOneAndUpdate(
      { _id: counterId },
      { $inc: { lastTokenNumber: 1 } },
      { new: true }
    );

    const tokenNumber = updated.lastTokenNumber;

    const tokenDoc = await Token.create({
      storeId,
      counterId,
      userId,
      name,
      phone,
      billNo,
      tokenNumber,
      status: "waiting",
    });

    // Notify store + user dashboards
    const io = req.app.get("io");
    io.to(`store_${storeId}`).emit("new_token", {
      counterId,
      lastTokenNumber: updated.lastTokenNumber,
    });

    return res.status(201).json({
      message: "Token created successfully",
      token: tokenDoc,
      counter: updated,
    });
  } catch (error) {
    console.error("createTokenForCounter:", error);
    res.status(500).json({ message: "Error creating token", error });
  }
};



// GET all tokens created by a phone number (user lookup) - optional but useful
export const getTokensByPhone = async (req, res) => {
  try {
    const { phone } = req.query;
    if (!phone) return res.status(400).json({ message: "phone query required" });

    const tokens = await Token.find({ phone }).populate("counterId", "name counterNo storeId").sort({ createdAt: -1 });
    res.json(tokens);
  } catch (error) {
    console.error("getTokensByPhone:", error);
    res.status(500).json({ message: "Error fetching tokens", error });
  }
};

// ✅ Get all tokens created by a user
export const getTokensByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const tokens = await Token.find({ userId })
      .populate({
        path: "counterId",
        select: "name currentTokenNumber lastTokenNumber maxTokens status",
      })
      .populate({
        path: "storeId",
        select: "name address",
      })
      .sort({ createdAt: -1 });

    res.status(200).json(tokens);
  } catch (error) {
    console.error("getTokensByUser error:", error);
    res.status(500).json({ message: "Failed to fetch tokens" });
  }
};

// ✅ Increment currentTokenNumber (when store serves next user)
// ▶️ Serve Next Counter Logic
// ▶️ Serve Next Token
export const serveNextToken = async (req, res) => {
  try {
    const { storeId, counterId } = req.params;

    const counter = await Counter.findOne({ _id: counterId, storeId });
    if (!counter) return res.status(404).json({ message: "Counter not found" });

    const { currentTokenNumber, lastTokenNumber } = counter;

    // ✅ 1. Mark the currently serving token (if any) as served
    if (currentTokenNumber && currentTokenNumber <= lastTokenNumber) {
      await Token.findOneAndUpdate(
        { storeId, counterId, tokenNumber: currentTokenNumber },
        { status: "served" },
        { new: true }
      );
    }

    // ✅ 2. Check if any more tokens remain to serve
    if (currentTokenNumber >= lastTokenNumber) {
      await counter.save();
      return res.json({
        message: "No more customers in queue",
        counter,
      });
    }

    // ✅ 3. Increment and save the new serving number
    counter.currentTokenNumber = currentTokenNumber + 1;
    await counter.save();

    return res.json({
      message: "Serving next token",
      counter,
    });
  } catch (error) {
    console.error("serveNextToken error:", error);
    res.status(500).json({ message: "Error serving next token", error });
  }
};


export const getCounterById = async (req, res) => {
  try {
    const { storeId, counterId } = req.params;

    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    const counter = await Counter.findOne({ _id: counterId, storeId });
    if (!counter) {
      return res.status(404).json({ message: "Counter not found" });
    }

    // Compute queue information
    const totalTokens = counter.lastTokenNumber || 0;
    const served = counter.currentTokenNumber || 0;
    const inQueue = Math.max(totalTokens - served, 0);

    res.status(200).json({
      store: {
        _id: store._id,
        name: store.name,
        owner: store.owner,
        email: store.email,
        status: store.status,
      },
      counter: {
        _id: counter._id,
        name: counter.name,
        counterNo: counter.counterNo,
        maxTokens: counter.maxTokens,
        status: counter.status,
        currentTokenNumber: counter.currentTokenNumber,
        lastTokenNumber: counter.lastTokenNumber,
        inQueue,
      },
    });
  } catch (err) {
    console.error("Error in getCounterById:", err);
    res.status(500).json({ message: "Failed to fetch counter details" });
  }
};

// Fetch tokens for a specific counter
export const getTokensByCounter = async (req, res) => {
  try {
    const { counterId } = req.params;
    const tokens = await Token.find({ counterId }).sort({ tokenNumber: 1 });
    res.json(tokens);
  } catch (error) {
    res.status(500).json({ message: "Error fetching tokens", error });
  }
};


