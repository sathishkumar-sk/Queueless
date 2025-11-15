import mongoose from "mongoose";

const counterSchema = new mongoose.Schema(
  {
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    counterNo: {
      type: Number,
      required: true,
    },
    maxTokens: {
      type: Number,
      required: true,
      default: 100,
    },
    qrCodeUrl: String,
    tokenFormUrl: String,
    status: {
      type: String,
      enum: ["draft", "active", "inactive"],
      default: "draft",
    },
    currentTokenNumber: {
      type: Number,
      default: 0,
    },
    lastTokenNumber: {
      type: Number,
      default: 0,
    },

  },
  { timestamps: true }
);

export default mongoose.model("Counter", counterSchema);
