// models/Token.js
import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema(
  {
    storeId: { type: mongoose.Schema.Types.ObjectId, ref: "Store", required: true },
    counterId: { type: mongoose.Schema.Types.ObjectId, ref: "Counter", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // ✅ NEW FIELD
    name: { type: String, required: true },
    phone: { type: String, required: true },
    billNo: { type: String },
    tokenNumber: { type: Number, required: true },
    status: {
      type: String,
      enum: ["waiting", "served", "cancelled"],
      default: "waiting",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Token", tokenSchema);
