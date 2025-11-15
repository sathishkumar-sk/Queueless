// models/Store.js
import mongoose from "mongoose";

const StoreSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: String,
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  counters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Counter' }]
}, { timestamps: true });

export default mongoose.model("Store", StoreSchema);
