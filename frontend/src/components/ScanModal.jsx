// src/components/ScanModal.jsx
import React, { useState } from "react";
import axios from "axios";
import { SERVER_URL } from "../utils/config";

export default function ScanModal({ counter, storeId, onClose, onCreated }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [billNo, setBillNo] = useState("");
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");

  const submit = async (e) => {
    e.preventDefault();
    if (!name || !phone || !billNo) return alert("Please fill all fields");
    setLoading(true);
    try {
      const res = await axios.post(
        `${SERVER_URL}/${storeId}/counters/${counter._id}/tokens`,
        { name, phone, billNo },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // res.data: { token: ..., counter: updatedCounter }
      onCreated(res.data);
    } catch (err) {
      console.error("create token error", err);
      alert(err?.response?.data?.message || "Failed to create token");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Scan / Register Token</h3>
          <button onClick={onClose} className="text-gray-600">Close</button>
        </div>

        <div className="mb-3 text-sm text-gray-700">
          Counter: <b>{counter.name}</b> &nbsp; • &nbsp; Counter No: {counter.counterNo}
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input className="w-full p-2 border rounded" placeholder="Name" value={name} onChange={(e)=>setName(e.target.value)} />
          <input className="w-full p-2 border rounded" placeholder="Phone" value={phone} onChange={(e)=>setPhone(e.target.value)} />
          <input className="w-full p-2 border rounded" placeholder="Bill No" value={billNo} onChange={(e)=>setBillNo(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded border">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-indigo-600 text-white" disabled={loading}>
              {loading ? "Registering…" : "Register Token"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
