import React from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const name = localStorage.getItem("userName") || "";

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <nav className="flex justify-between items-center bg-white p-4 shadow">
      <div className="text-indigo-600 text-xl font-bold cursor-pointer" onClick={() => navigate("/dashboard")}>
        QueueLess
      </div>

      <div className="space-x-4">
        {!token ? (
          <>
            <Link to="/login" className="text-gray-700">Login</Link>
            <Link to="/register" className="bg-indigo-600 text-white px-3 py-1 rounded">Register</Link>
          </>
        ) : (
          <>
            <button onClick={() => navigate("/profile")} className="mr-2">{name || "Profile"}</button>
            <button onClick={handleLogout} className="text-red-600">Logout</button>
          </>
        )}
      </div>
    </nav>
  );
}
