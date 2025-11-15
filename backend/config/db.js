// config/db.js
import mongoose from "mongoose";

export async function connectDB(uri) {
  return mongoose.connect(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
}
