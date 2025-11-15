import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import { SERVER_URL } from "../utils/config";
import ErrorPopup from "../components/ErrorPopup";

export default function TokenForm() {
  const { storeId, counterId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", phone: "", billNo: "" });
  const [loading, setLoading] = useState(false);
  const [counter, setCounter] = useState(null);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  // 🔍 Step 1: Load Counter Details
  useEffect(() => {
    const fetchCounter = async () => {
      try {
        const res = await axios.get(`${SERVER_URL}/${storeId}/counters/${counterId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const c = res.data?.counter || res.data;

        // 🧠 Access restrictions:
        if (user?.role === "store") {
          setError("Store users cannot register tokens.");
          return;
        }
        if (c?.status === "inactive") {
          setError("This counter is currently inactive.");
          return;
        }
        if ((c?.lastTokenNumber || 0) >= (c?.maxTokens || 0)) {
          setError("This counter has reached its maximum token limit.");
          return;
        }

        setCounter(c);
      } catch (err) {
        console.error("Error loading counter:", err);
        setError("Unable to load counter information.");
      }
    };
    fetchCounter();
  }, [storeId, counterId]);

  // 🚫 Block form if invalid access
  if (error) {
    return (
      <ErrorPopup
        message={error}
        onClose={() => navigate("/")}
      />
    );
  }

  if (!counter) {
    return (
      <div className="text-center mt-20 text-gray-500">Loading counter details...</div>
    );
  }

  // 🧾 Step 2: Submit Token Form
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(
        `${SERVER_URL}/${storeId}/counters/${counterId}/tokens`,
        { ...form, userId: user._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate("/user-dashboard", {
        state: {
          successMessage: `🎟️ Token created successfully! Your Queue No: ${res.data.token.tokenNumber}`,
        },
      });
    } catch (err) {
      console.error("Token creation failed:", err);
      setError(err.response?.data?.message || "Failed to create token.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Step 3: Token Form UI
  return (
    <div className="max-w-md mx-auto mt-12 bg-white shadow-lg p-6 rounded-2xl border">
      <h2 className="text-2xl font-semibold text-indigo-600 mb-2 text-center">
        Register Your Token
      </h2>
      <p className="text-gray-500 text-sm text-center mb-5">
        Counter: <strong>{counter.name}</strong> (Max Tokens: {counter.maxTokens})
      </p>

      <form onSubmit={submit} className="space-y-4">
        <input
          type="text"
          placeholder="Full Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="border rounded-lg w-full p-2.5 focus:ring-2 focus:ring-indigo-400 outline-none"
          required
        />
        <input
          type="tel"
          placeholder="Phone Number"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="border rounded-lg w-full p-2.5 focus:ring-2 focus:ring-indigo-400 outline-none"
          required
        />
        <input
          type="text"
          placeholder="Bill No (optional)"
          value={form.billNo}
          onChange={(e) => setForm({ ...form, billNo: e.target.value })}
          className="border rounded-lg w-full p-2.5 focus:ring-2 focus:ring-indigo-400 outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className={`w-full text-white py-2 rounded-lg transition ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {loading ? "Processing..." : "Submit Token"}
        </button>
      </form>
    </div>
  );
}
