import { useEffect, useState } from "react";
import axios from "axios";
import { SERVER_URL } from "../utils/config";
import { io } from "socket.io-client";

export default function UserDashboard() {

  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");


  useEffect(() => {
    const fetchTokens = async () => {
      try {
        const res = await axios.get(`${SERVER_URL}/users/${userId}/tokens`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTokens(res.data);
      } catch (err) {
        console.error("Error fetching tokens:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchTokens();
  }, [userId, token]);

  useEffect(() => {
    const socket = io(SERVER_URL);

    // Join all stores where this user has tokens
    const storeIds = [...new Set(tokens.map((t) => t.storeId._id))];
    storeIds.forEach((sid) => socket.emit("join_store", sid));

    // 🔄 Update Now Serving when counter moves
    socket.on("queue_updated", (data) => {
      setTokens((prev) =>
        prev.map((t) =>
          t.counterId._id === data.counterId
            ? {
              ...t,
              counterId: {
                ...t.counterId,
                currentTokenNumber: data.currentTokenNumber,
              },
            }
            : t
        )
      );
    });

    // 🔄 Update Last Issued token when a new token is created
    socket.on("new_token", (data) => {
      setTokens((prev) =>
        prev.map((t) =>
          t.counterId._id === data.counterId
            ? {
              ...t,
              counterId: {
                ...t.counterId,
                lastTokenNumber: data.lastTokenNumber,
              },
            }
            : t
        )
      );
    });

    return () => socket.disconnect();
  }, [tokens]);


  if (loading) return <div className="p-6">Loading your tokens...</div>;

  return (
    <div className="max-w-4xl mx-auto mt-8 p-6 bg-white rounded shadow space-y-6">
      <h2 className="text-2xl font-semibold text-indigo-600 mb-4">
        Your Active Tokens
      </h2>

      {tokens.length === 0 ? (
        <div className="text-gray-500 italic">No active tokens found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tokens.map((t) => (
            <div
              key={t._id}
              className="border border-gray-200 rounded-lg shadow-sm p-4 hover:shadow-md transition"
            >
              <h3 className="font-semibold text-lg text-gray-800 mb-1">
                Counter: {t.counterId?.name || "N/A"}
              </h3>
              <p className="text-sm text-gray-600">
               Your Token No: <span className="font-medium">{t.tokenNumber}</span>
              </p>
              <p className="text-sm text-gray-600">
                Store: {t.storeId?.name || "N/A"}
              </p>
              <p className="text-sm text-gray-600">
                Address: {t.storeId?.address || "-"}
              </p>
              <p className="text-sm text-gray-600">
                Now Serving:{" "}
                <span className="font-medium">{t.counterId?.currentTokenNumber ?? "-"}</span>
              </p>

              <p className="text-sm text-gray-600">
                Last Issued:{" "}
                <span className="font-medium">{t.counterId?.lastTokenNumber ?? "-"}</span>
              </p>

              <p className="text-sm mt-2">
                Status:{" "}
                <div className="flex justify-between items-center mt-2">
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded ${t.counterId?.status === "active"
                        ? "bg-green-100 text-green-700"
                        : "bg-yellow-100 text-yellow-700"
                      }`}
                  >
                    {t.counterId?.status === "active" ? "Active" : "Inactive"}
                  </span>
                  <span className="text-xs text-gray-500">
                    Remaining:{" "}
                    {(t.counterId?.lastTokenNumber ?? 0) -
                      (t.counterId?.currentTokenNumber ?? 0)}
                  </span>
                </div>

              </p>
              <p className="text-xs text-gray-400 mt-2">
                Created: {new Date(t.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
