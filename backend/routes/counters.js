// routes/counter.js
import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import {
  getCounters,
  createCounter,
  updateCounter,
  deleteCounter,
  generateCounterQR,
  getActiveCounters,
  createTokenForCounter,
  getTokensByPhone,
  getTokensByUser,
  serveNextToken,
  getTokensByCounter,
  getCounterById
  
} from "../controllers/counterController.js";

const router = express.Router();

// existing routes (no /api prefix here)
router.get("/:storeId/counters", authenticateToken, getCounters);
router.post("/:storeId/counters", authenticateToken, createCounter);
router.put("/:storeId/counters/:counterId", authenticateToken, updateCounter);
router.get("/:storeId/counters/:counterId", authenticateToken, getCounterById);


router.delete("/:storeId/counters/:counterId", authenticateToken, deleteCounter);

// QR generation route (you already have)
router.post("/:storeId/counters/:counterId/qr", authenticateToken, generateCounterQR); // or GET as you prefer

// NEW - active counters for user view
router.get("/:storeId/active-counters", authenticateToken, getActiveCounters);

// NEW - create token for a counter
router.post("/:storeId/counters/:counterId/tokens", authenticateToken, createTokenForCounter);
router.get("/:storeId/counters/:counterId/tokens", authenticateToken, getTokensByCounter);


// OPTIONAL - get tokens by phone (user history)
router.get("/tokens", authenticateToken, getTokensByPhone);
router.get("/users/:userId/tokens", authenticateToken, getTokensByUser);
router.post("/:storeId/counters/:counterId/next", authenticateToken, serveNextToken);


export default router;
