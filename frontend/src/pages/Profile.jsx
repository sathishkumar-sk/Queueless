import { useEffect, useState } from "react";
import axios from "axios";
import { SERVER_URL } from "../utils/config";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [store, setStore] = useState(null);
  const [counters, setCounters] = useState([]);

  const [editingName, setEditingName] = useState(false);
  const [editingStore, setEditingStore] = useState(false);

  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const u = await axios.get(`${SERVER_URL}/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUser(u.data.user);

        if (u.data.user.storeId) {
          const s = await axios.get(
            `${SERVER_URL}/stores/${u.data.user.storeId}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          setStore(s.data);

          const c = await axios.get(
            `${SERVER_URL}/${u.data.user.storeId}/counters`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          setCounters(c.data);
        }
      } catch (err) {
        console.error("Profile load error:", err);
      }
    };
    fetchAll();
  }, [userId, token]);

  const saveUser = async () => {
    try {
      await axios.put(
        `${SERVER_URL}/users/${userId}`,
        { name: user.name },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditingName(false);
      localStorage.setItem("userName", user.name);
    } catch {
      alert("Failed to update user");
    }
  };

  const saveStore = async () => {
    try {
      await axios.put(
        `${SERVER_URL}/stores/${store._id}`,
        { name: store.name, address: store.address },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditingStore(false);
    } catch {
      alert("Failed to update store");
    }
  };

  const deleteCounter = async (id) => {
    if (!window.confirm("Delete this counter?")) return;
    try {
      await axios.delete(`${SERVER_URL}/${store._id}/counters/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCounters(counters.filter((c) => c._id !== id));
    } catch {
      alert("Failed to delete counter");
    }
  };

  const toggleCounterStatus = async (counterId, currentStatus) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    await axios.put(`${SERVER_URL}/${store._id}/counters/${counterId}`, { status: newStatus }, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setCounters((prev) =>
      prev.map((c) => (c._id === counterId ? { ...c, status: newStatus } : c))
    );
  };


  if (!user) return <div>Loading...</div>;

  return (
    <div className="max-w-4xl mx-auto mt-8 space-y-6">
      {/* USER DETAILS */}
      <div className="bg-white shadow rounded p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">User Details</h3>
          <button
            onClick={() => setEditingName(!editingName)}
            className="text-indigo-600"
          >
            {editingName ? "Cancel" : "Edit"}
          </button>
        </div>
        <div>
          <label className="text-sm text-gray-600">Name</label>
          <input
            className="w-full p-2 border rounded"
            value={user.name}
            disabled={!editingName}
            onChange={(e) => setUser({ ...user, name: e.target.value })}
          />
        </div>
        <div className="mt-3">
          <label className="text-sm text-gray-600">Email</label>
          <input
            className="w-full p-2 border rounded bg-gray-100"
            value={user.email}
            readOnly
          />
        </div>
        {editingName && (
          <button
            onClick={saveUser}
            className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded"
          >
            Save
          </button>
        )}
      </div>

      {/* STORE DETAILS */}
      {store && (
        <div className="bg-white shadow rounded p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Store Details</h3>
            <button
              onClick={() => setEditingStore(!editingStore)}
              className="text-indigo-600"
            >
              {editingStore ? "Cancel" : "Edit"}
            </button>
          </div>
          <div>
            <label className="text-sm text-gray-600">Store Name</label>
            <input
              className="w-full p-2 border rounded"
              value={store.name}
              disabled={!editingStore}
              onChange={(e) => setStore({ ...store, name: e.target.value })}
            />
          </div>
          <div className="mt-3">
            <label className="text-sm text-gray-600">Address</label>
            <input
              className="w-full p-2 border rounded"
              value={store.address}
              disabled={!editingStore}
              onChange={(e) => setStore({ ...store, address: e.target.value })}
            />
          </div>
          {editingStore && (
            <button
              onClick={saveStore}
              className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded"
            >
              Save Store
            </button>
          )}

          {/* COUNTERS SECTION */}
          <div className="mt-6">
            <h4 className="font-semibold mb-4 text-lg text-gray-800">Counters</h4>

            {counters.length === 0 ? (
              <div className="text-gray-500 italic">No counters available</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {counters.map((c) => (
                  <div
                    key={c._id}
                    className="flex justify-between items-center bg-gray-50 border border-gray-200 shadow-sm rounded-xl p-4 hover:shadow-md transition"
                  >
                    <span className="text-gray-800 font-medium">
                      {c.name || "Unnamed Counter"}
                    </span>
                    <button
                      onClick={() => deleteCounter(c._id)}
                      className="text-red-600 hover:text-red-800 text-sm font-medium"
                    >
                      Delete
                    </button>

                    <button
                      onClick={() => toggleCounterStatus(c._id, c.status)}
                      className={`${c.status === "active"
                        ? "bg-red-600 hover:bg-red-700"
                        : "bg-green-600 hover:bg-green-700"
                        } text-white px-3 py-1 rounded`}
                    >
                      {c.status === "active" ? "Deactivate" : "Activate"}
                    </button>

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
