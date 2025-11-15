// server.js
import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";

import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import storeRoutes from "./routes/stores.js";
import counterRoutes from "./routes/counters.js";

dotenv.config();
const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "*" }));
app.use(express.json());

// mount routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api", counterRoutes);

app.get("/health", (req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.FRONTEND_ORIGIN || "*" } });

io.on("connection", (socket) => {
  console.log("Socket connected", socket.id);
  socket.on("join_store", (storeId) => { socket.join(`store_${storeId}`); });
  socket.on("leave_store", (storeId) => { socket.leave(`store_${storeId}`); });
});

app.set("io", io);

// connect db and start
const PORT = process.env.PORT || 5002;
connectDB(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/queueless_dev")
  .then(() => server.listen(PORT, () => console.log("Server listening on", PORT)))
  .catch((err) => { console.error(err); process.exit(1); });
