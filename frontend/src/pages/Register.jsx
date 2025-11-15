import axios from "axios";
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { SERVER_URL } from "../utils/config";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const q = new URLSearchParams(location.search);
  const preEmail = q.get("email") || "";

  const [form, setForm] = useState({ name: "", email: preEmail, password: "", role: "user", storeName: "", storeAddress: "" });

  useEffect(()=> {
    if (localStorage.getItem("token")) navigate("/dashboard");
  }, [navigate]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${SERVER_URL}/auth/register`, form);
      const { token, user } = res.data;
      localStorage.setItem("token", token);
      localStorage.setItem("userId", user.id);
      localStorage.setItem("userName", user.name);
      localStorage.setItem("role", user.role);
      localStorage.setItem("user", user);
      navigate(user.role === "store" ? "/store-dashboard" : "/user-dashboard");
    } catch (err) {
      if (err.response?.status === 400 && err.response.data.msg?.includes("Email")) {
        navigate(`/login?email=${encodeURIComponent(form.email)}`);
      } else {
        alert(err.response?.data?.msg || "Registration failed");
      }
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 bg-white p-6 rounded shadow">
      <h2 className="text-xl font-semibold mb-4 text-indigo-600">Register</h2>
      <form onSubmit={submit} className="space-y-3">
        <input value={form.name} onChange={e=>setForm({...form, name:e.target.value})} placeholder="Name" className="w-full p-2 border rounded" />
        <input value={form.email} onChange={e=>setForm({...form, email:e.target.value})} placeholder="Email" type="email" className="w-full p-2 border rounded" />
        <input value={form.password} onChange={e=>setForm({...form, password:e.target.value})} placeholder="Password" type="password" className="w-full p-2 border rounded" />
        <select value={form.role} onChange={e=>setForm({...form, role:e.target.value})} className="w-full p-2 border rounded">
          <option value="user">User</option>
          <option value="store">Store</option>
        </select>

        {form.role === "store" && (
          <>
            <input value={form.storeName} onChange={e=>setForm({...form, storeName:e.target.value})} placeholder="Store name" className="w-full p-2 border rounded" />
            <input value={form.storeAddress} onChange={e=>setForm({...form, storeAddress:e.target.value})} placeholder="Store address" className="w-full p-2 border rounded" />
          </>
        )}

        <button className="w-full bg-indigo-600 text-white p-2 rounded">Register</button>
      </form>
    </div>
  );
}
