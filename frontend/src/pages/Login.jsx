import axios from "axios";
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { SERVER_URL } from "../utils/config";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const q = new URLSearchParams(location.search);
  const preEmail = q.get("email") || "";

  const [email, setEmail] = useState(preEmail);
  const [password, setPassword] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) navigate("/dashboard");
  }, [navigate]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${SERVER_URL}/auth/login`, { email, password });
      const { token, user } = res.data;

      // Store token and full user details for future use
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user)); // ✅ store entire object

      // Backward-compatible individual keys (optional)
      localStorage.setItem("userId", user.id || user._id);
      localStorage.setItem("userName", user.name);
      localStorage.setItem("role", user.role);

      // Redirect based on role
      if (user.role === "store") {
        navigate("/store-dashboard");
      } else {
        navigate("/user-dashboard");
      }
    } catch (err) {
      if (err.response?.status === 404) {
        // Redirect to register with prefilled email
        navigate(`/register?email=${encodeURIComponent(email)}`);
      } else {
        alert(err.response?.data?.msg || "Login failed");
      }
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 bg-white p-6 rounded shadow">
      <h2 className="text-xl font-semibold mb-4 text-indigo-600">Login to QueueLess</h2>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="email"
          className="w-full p-2 border rounded"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          className="w-full p-2 border rounded"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button className="w-full bg-indigo-600 text-white p-2 rounded">
          Login
        </button>
      </form>
    </div>
  );
}
