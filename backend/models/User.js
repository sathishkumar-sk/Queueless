// models/User.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  name: { type: String },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user','store'], default: 'user' },
  storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', default: null }
}, { timestamps: true });

export default mongoose.model("User", UserSchema);
