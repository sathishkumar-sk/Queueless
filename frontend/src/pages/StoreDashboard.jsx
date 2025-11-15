import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { SERVER_URL } from "../utils/config";
import { io } from "socket.io-client";

export default function StoreDashboard() {
  const [store, setStore] = useState(null);
  const [counters, setCounters] = useState([]);
  const [filteredCounters, setFilteredCounters] = useState([]);
  const [selectedCounter, setSelectedCounter] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false); // <-- new: edit modal toggle
  const [newCounter, setNewCounter] = useState({ name: "", counterNo: "", maxTokens: "" });
  const [editingCounter, setEditingCounter] = useState(null);
  const scrollContainerRef = useRef(null);

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");


  // 🏪 Fetch Store & Counters
  const fetchStoreAndCounters = async () => {
    try {
      if (!user?.storeId) return;
      const { data: storeData } = await axios.get(`${SERVER_URL}/stores/${user.storeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStore(storeData);

      const res = await axios.get(`${SERVER_URL}/${storeData._1d || storeData._id}/counters`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // note: I used your prior logic for response shape
      const list = Array.isArray(res.data) ? res.data : res.data?.counters || [];
      setCounters(list);
      setFilteredCounters(list);
    } catch (err) {
      console.error("Error fetching store or counters:", err);
    }
  };

  useEffect(() => {
    fetchStoreAndCounters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 🔄 Live socket updates
  useEffect(() => {
    const socket = io(SERVER_URL);

    if (store?._id) socket.emit("join_store", store._id);

    socket.on("queue_updated", (data) => {
      setCounters((prev) =>
        prev.map((c) =>
          c._id === data.counterId ? { ...c, currentTokenNumber: data.currentTokenNumber } : c
        )
      );
      setSelectedCounter((prev) =>
        prev && prev._id === data.counterId
          ? { ...prev, currentTokenNumber: data.currentTokenNumber }
          : prev
      );
    });

    socket.on("new_token", (data) => {
      setCounters((prev) =>
        prev.map((c) =>
          c._id === data.counterId
            ? { ...c, lastTokenNumber: data.lastTokenNumber }
            : c
        )
      );

      setSelectedCounter((prev) => {
        if (prev && prev._id === data.counterId) {
          const noMore =
            (data.lastTokenNumber || 0) <= (prev.currentTokenNumber || 0);
          return { ...prev, lastTokenNumber: data.lastTokenNumber, noMoreCustomers: noMore };
        }
        return prev;
      });
    });


    return () => socket.disconnect();
  }, [store]);

  // 🔍 Search
  useEffect(() => {
    if (!search.trim()) setFilteredCounters(counters);
    else {
      const q = search.toLowerCase();
      setFilteredCounters(counters.filter((c) => (c.name || "").toLowerCase().includes(q)));
    }
  }, [search, counters]);

  // ➕ Create Counter
  const createCounter = async (e) => {
    if (e) e.preventDefault();
    try {
      const payload = {
        name: newCounter.name,
        counterNo: Number(newCounter.counterNo),
        maxTokens: Number(newCounter.maxTokens),
      };
      const res = await axios.post(`${SERVER_URL}/${store._id}/counters`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const newList = [...counters, res.data];
      setCounters(newList);
      setFilteredCounters(newList);
      setNewCounter({ name: "", counterNo: "", maxTokens: "" });
      setShowAddModal(false);
    } catch (err) {
      console.error("createCounter error:", err);
      alert("Failed to create counter");
    }
  };

  // 📋 Open Counter Detail
  const openCounterDetails = async (counter) => {
    // derive noMoreCustomers flag before selecting
    const noMore = (counter.lastTokenNumber || 0) <= (counter.currentTokenNumber || 0);
    setSelectedCounter({ ...counter, noMoreCustomers: noMore });

    setTokens(null);
    try {
      const res = await axios.get(`${SERVER_URL}/${store._id}/counters/${counter._id}/tokens`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const list = Array.isArray(res.data) ? res.data : res.data?.tokens || [];
      setTokens(list);
    } catch (err) {
      console.error("Error loading tokens:", err);
      setTokens([]);
    }
  };

  const closeCounterModal = () => {
    setSelectedCounter(null);
    setTokens([]);
    setEditingCounter(null);
    setShowEditModal(false);
  };

  // 🧾 Generate QR
  const generateQRInModal = async (counterId) => {
    try {
      const res = await axios.post(
        `${SERVER_URL}/${store._id}/counters/${counterId}/qr`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = res.data || {};
      const updatedCounter = {
        ...selectedCounter,
        status: "active",
        qrCodeUrl: data.qrUrl || data.qrImage || data.qr || data.qrCodeUrl,
        tokenFormUrl: data.tokenFormUrl,
      };
      setSelectedCounter(updatedCounter);
      setCounters((prev) => prev.map((c) => (c._id === counterId ? updatedCounter : c)));
    } catch (err) {
      console.error("generateQRInModal error:", err);
      alert("Failed to generate QR");
    }
  };

  // ✏️ Save Edited Counter (unchanged)
  const saveEditedCounter = async () => {
    if (!editingCounter) return;
    try {
      const payload = {
        name: editingCounter.name,
        counterNo: Number(editingCounter.counterNo),
        maxTokens: Number(editingCounter.maxTokens),
      };
      const res = await axios.put(
        `${SERVER_URL}/${store._id}/counters/${editingCounter._id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCounters((prev) => prev.map((c) => (c._id === res.data._id ? res.data : c)));
      setFilteredCounters((prev) => prev.map((c) => (c._id === res.data._id ? res.data : c)));
      setSelectedCounter(res.data);
      setEditingCounter(null);
      setShowEditModal(false); // close edit modal after save
    } catch (err) {
      console.error("saveEditedCounter error:", err);
      alert("Failed to save changes");
    }
  };

  // ▶️ Serve Next Token
  const serveNextCounter = async (counterId) => {
    try {
      const res = await axios.post(
        `${SERVER_URL}/${store._id}/counters/${counterId}/next`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = res.data;

      // ✅ If queue finished, mark counter as inactive & refresh tokens
      if (data.message === "No more customers in queue") {
        setSelectedCounter({
          ...data.counter,
          noMoreCustomers: true,
        });
        const refresh = await axios.get(`${SERVER_URL}/${store._id}/counters/${counterId}/tokens`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTokens(refresh.data || []);
        return;
      }

      // ✅ Else update state normally
      setSelectedCounter((prev) => ({
        ...prev,
        lastServedToken: prev.currentTokenNumber,
        currentTokenNumber: (prev.currentTokenNumber || 0) + 1,
      }));

      // Refresh tokens to update status in UI
      const refresh = await axios.get(`${SERVER_URL}/${store._id}/counters/${counterId}/tokens`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTokens(refresh.data || []);

      // Auto-scroll to current
      setTimeout(() => {
        const el = scrollContainerRef.current?.querySelector(
          `[data-token="${data.counter?.currentTokenNumber || ""}"]`
        );
        if (el && scrollContainerRef.current) {
          scrollContainerRef.current.scrollTo({
            top:
              el.offsetTop -
              scrollContainerRef.current.offsetHeight / 2 +
              el.offsetHeight / 2,
            behavior: "smooth",
          });
        }
      }, 500);
    } catch (err) {
      console.error("serveNextCounter error:", err);
      alert("Failed to serve next");
    }
  };


  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Link copied!");
    } catch {
      alert("Copy failed!");
    }
  };

  return (

    <div className="p-6 relative">
      <h1 className="text-2xl font-semibold mb-1">
        Welcome {user?.name} from {store?.name || "Your Store"}
      </h1>

      {/* Search + Add */}
      <div className="flex justify-between items-center mb-6 max-w-3xl">
        <input
          type="text"
          placeholder="🔍 Search counters..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border rounded px-3 py-2 w-2/3"
        />
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          + Add Counter
        </button>
      </div>

      {/* Counter list */}
      {filteredCounters.length === 0 ? (
        <p className="text-gray-500">No counters found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {filteredCounters.map((c) => (
            <div
              key={c._id}
              onClick={() => openCounterDetails(c)}
              className="bg-white p-4 rounded-xl shadow-sm border hover:shadow-lg transition cursor-pointer"
            >
              <h3 className="font-semibold text-lg text-gray-800">{c.name}</h3>
              <p className="text-gray-600">Counter No: {c.counterNo}</p>
              <p className="text-gray-600">
                Status:{" "}
                <span className={c.status === "active" ? "text-green-700" : "text-yellow-600"}>
                  {c.status}
                </span>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Add Counter Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center backdrop-blur-sm z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md">
            <h2 className="text-lg font-medium mb-4">Create New Counter</h2>
            <form onSubmit={createCounter}>
              <input
                type="text"
                placeholder="Counter Name"
                value={newCounter.name}
                onChange={(e) => setNewCounter({ ...newCounter, name: e.target.value })}
                className="border rounded px-3 py-2 w-full mb-3"
                required
              />
              <input
                type="number"
                placeholder="Counter No"
                value={newCounter.counterNo}
                onChange={(e) => setNewCounter({ ...newCounter, counterNo: e.target.value })}
                className="border rounded px-3 py-2 w-full mb-3"
                required
              />
              <input
                type="number"
                placeholder="Max Tokens"
                value={newCounter.maxTokens}
                onChange={(e) => setNewCounter({ ...newCounter, maxTokens: e.target.value })}
                className="border rounded px-3 py-2 w-full mb-3"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded border"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------- NEW: Edit Counter Modal (appears when top Edit is clicked) ---------- */}
      {showEditModal && editingCounter && (
        <div
          className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center backdrop-blur-sm z-[9999]"
          onClick={() => {
            setShowEditModal(false);
            setEditingCounter(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white p-6 rounded-lg shadow-2xl w-full max-w-md relative"
          >
            <h2 className="text-lg font-medium mb-4">Edit Counter</h2>
            <div>
              <input
                type="text"
                placeholder="Counter Name"
                value={editingCounter.name}
                onChange={(e) =>
                  setEditingCounter({ ...editingCounter, name: e.target.value })
                }
                className="border rounded px-3 py-2 w-full mb-3"
                required
              />
              <input
                type="number"
                placeholder="Counter No"
                value={editingCounter.counterNo}
                onChange={(e) =>
                  setEditingCounter({ ...editingCounter, counterNo: e.target.value })
                }
                className="border rounded px-3 py-2 w-full mb-3"
                required
              />
              <input
                type="number"
                placeholder="Max Tokens"
                value={editingCounter.maxTokens}
                onChange={(e) =>
                  setEditingCounter({
                    ...editingCounter,
                    maxTokens: e.target.value,
                  })
                }
                className="border rounded px-3 py-2 w-full mb-3"
                required
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCounter(null);
                }}
                className="px-4 py-2 rounded border"
              >
                Cancel
              </button>
              <button
                onClick={saveEditedCounter}
                className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
              >
                Save
              </button>
            </div>

            {/* Close “X” */}
            <button
              onClick={() => {
                setShowEditModal(false);
                setEditingCounter(null);
              }}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 text-xl"
            >
              ✕
            </button>
          </div>
        </div>
      )}


      {/* Counter Detail Modal */}
      {/* Counter Detail Modal */}
      {selectedCounter && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={closeCounterModal}
        >
          {(() => {
            // 🔹 Safely compute the "no more customers" flag before rendering
            return (
              <div className="w-full max-w-6xl px-6 py-10">
                {/* Modal container: constrained height, internal overflow handled per-column */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white rounded-xl shadow-xl w-full p-6 flex gap-6 relative"
                  style={{
                    maxHeight: "calc(100vh - 80px)",
                  }}
                >
                  {/* ---------- LEFT COLUMN ---------- */}
                  <div className="flex-shrink-0 w-full md:w-1/2 pr-6 overflow-visible">
                    <div className="flex justify-between items-start mb-2">
                      <h2 className="text-2xl font-semibold text-gray-800">
                        {selectedCounter.name}
                      </h2>

                      {/* TOP Edit button */}
                      <button
                        onClick={() => {
                          setEditingCounter({ ...selectedCounter });
                          setShowEditModal(true);
                        }}
                        className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded ml-2"
                      >
                        Edit
                      </button>
                    </div>

                    {/* ---------- STATUS SECTION ---------- */}
                    <div className="mb-4">
                      {selectedCounter.noMoreCustomers ? (
                        <div className="text-sm text-gray-700 font-medium bg-gray-100 border border-gray-200 rounded-lg px-3 py-2">
                          🚫 No more customers waiting
                        </div>
                      ) : selectedCounter.status === "inactive" ? (
                        <div className="text-sm text-gray-700 font-medium bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
                          ⚠️ Counter is inactive
                        </div>
                      ) : (
                        <div className="text-sm text-green-700 font-medium bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                          ✅ Counter is active and serving
                        </div>
                      )}
                    </div>

                    {/* ---------- COUNTER DETAILS ---------- */}
                    <p className="text-gray-600 mb-1">
                      <strong>Counter No:</strong> {selectedCounter.counterNo}
                    </p>
                    <p className="text-gray-600 mb-1">
                      <strong>Now Serving:</strong>{" "}
                      <span className="text-green-700 font-bold">
                        {selectedCounter.currentTokenNumber || 0}
                      </span>
                    </p>
                    <p className="text-gray-600 mb-1">
                      <strong>Registered Tokens:</strong>{" "}
                      <span className="text-indigo-700 font-bold">
                        {selectedCounter.lastTokenNumber || 0}
                      </span>
                    </p>
                    <p className="text-gray-600 mb-4">
                      <strong>In Queue:</strong>{" "}
                      {Math.max(
                        (selectedCounter.lastTokenNumber || 0) -
                        (selectedCounter.currentTokenNumber || 0),
                        0
                      )}
                    </p>

                    <p className="text-gray-600 mb-4">
                      <strong>Maximum Tokens:</strong>{" "}
                      <span className="text-indigo-700 font-bold">
                        {selectedCounter.maxTokens || 0}
                      </span>
                    </p>

                    {/* ---------- QR Section ---------- */}
                    <div className="mt-4 mb-4 border-t pt-4">
                      {selectedCounter.qrCodeUrl ? (
                        <>
                          <h4 className="text-lg font-medium mb-2">Customer QR</h4>
                          <img
                            src={selectedCounter.qrCodeUrl}
                            alt="QR"
                            className="w-48 h-48 border rounded-lg mb-3"
                          />
                          {selectedCounter.tokenFormUrl && (
                            <div className="text-sm text-gray-600">
                              <div>Token form link:</div>
                              <a
                                href={selectedCounter.tokenFormUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-indigo-600 hover:underline break-all"
                              >
                                {selectedCounter.tokenFormUrl}
                              </a>
                              <button
                                onClick={() =>
                                  copyToClipboard(selectedCounter.tokenFormUrl)
                                }
                                className="ml-2 px-2 py-1 text-xs border rounded"
                              >
                                Copy
                              </button>
                            </div>
                          )}
                        </>
                      ) : (
                        <button
                          onClick={() => generateQRInModal(selectedCounter._id)}
                          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                        >
                          Generate QR
                        </button>
                      )}
                    </div>

                    {/* ---------- SERVE NEXT BUTTON ---------- */}
                    <div className="mt-4">
                      {selectedCounter.status === "active" && !selectedCounter.noMoreCustomers && (
                        <button
                          onClick={() => serveNextCounter(selectedCounter._id)}
                          className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600"
                        >
                          Serve Next
                        </button>
                      )}
                    </div>

                    <div style={{ height: 20 }} />
                  </div>

                  {/* ---------- RIGHT COLUMN ---------- */}
                  <div className="flex-1 flex flex-col min-w-0">
                    <h3 className="text-lg font-semibold mb-3 text-gray-800">
                      Token Queue
                    </h3>

                    {!Array.isArray(tokens) || tokens.length === 0 ? (
                      <p className="text-gray-500 italic">No tokens registered yet.</p>
                    ) : (
                      <>
                        {/* Fixed top sections (non-scrollable) */}
                        {/* Previously Served */}
                        <div>
                          <h4 className="font-semibold text-gray-700 text-sm mb-1">Previously Served</h4>
                          {tokens
                            .filter((t) => t.status === "served")
                            .slice(-1)
                            .map((t) => (
                              <div
                                key={t._id}
                                className="p-2 mb-1 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                              >
                                #{t.tokenNumber} — {t.name}
                                <div className="text-xs text-gray-500">
                                  {t.phone} {t.billNo && `• Bill: ${t.billNo}`}
                                </div>
                              </div>
                            ))}
                        </div>

                        {/* Currently Serving */}
                        <div>
                          <h4 className="font-semibold text-gray-700 text-sm mb-1">Currently Serving</h4>
                          {tokens
                            .filter(
                              (t) =>
                                t.tokenNumber === selectedCounter.currentTokenNumber &&
                                t.status === "waiting"
                            )
                            .slice(0, 1)
                            .map((t) => (
                              <div
                                key={t._id}
                                className="p-3 mb-1 bg-yellow-100 border-l-4 border-yellow-500 rounded-lg"
                              >
                                <p className="font-medium text-gray-800">
                                  #{t.tokenNumber} — {t.name}
                                </p>
                                <p className="text-xs text-gray-600">
                                  {t.phone} {t.billNo && `• Bill: ${t.billNo}`}
                                </p>
                              </div>
                            ))}
                        </div>

                        {/* Upcoming */}
                        <div>
                          <h4 className="font-semibold text-gray-700 text-sm mb-1">Upcoming</h4>
                          {tokens
                            .filter(
                              (t) =>
                                t.tokenNumber === selectedCounter.currentTokenNumber + 1 &&
                                t.status === "waiting"
                            )
                            .slice(0, 1)
                            .map((t) => (
                              <div
                                key={t._id}
                                className="p-2 mb-1 bg-green-50 border border-green-200 rounded-lg text-sm"
                              >
                                #{t.tokenNumber} — {t.name}
                                <div className="text-xs text-gray-500">
                                  {t.phone} {t.billNo && `• Bill: ${t.billNo}`}
                                </div>
                              </div>
                            ))}
                        </div>


                        {/* Scrollable All Tokens area only */}
                        <div
                          ref={scrollContainerRef}
                          className="flex-1 overflow-y-auto border-t border-gray-200 pt-3 pr-2"
                          style={{ minHeight: 0 }}
                        >
                          <h4 className="font-semibold text-gray-700 text-sm mb-2">
                            All Tokens
                          </h4>
                          <div className="space-y-2 pb-4">
                            {tokens.map((t) => {
                              // 🔹 Determine background color based on status
                              let bgClass = "bg-white border-gray-100";
                              if (t.status === "served") bgClass = "bg-gray-50 border-gray-200";
                              else if (
                                t.status === "waiting" &&
                                t.tokenNumber === selectedCounter.currentTokenNumber
                              )
                                bgClass = "bg-yellow-100 border-yellow-300";
                              else if (
                                t.status === "waiting" &&
                                t.tokenNumber === selectedCounter.currentTokenNumber + 1
                              )
                                bgClass = "bg-green-50 border-green-200";

                              return (
                                <div
                                  key={t._id}
                                  data-token={t.tokenNumber}
                                  className={`p-2 border rounded-lg text-sm ${bgClass}`}
                                >
                                  #{t.tokenNumber} — {t.name}
                                  <div className="text-xs text-gray-500">
                                    {t.phone} {t.billNo && `• Bill: ${t.billNo}`}{" "}
                                    {t.status === "served" && (
                                      <span className="ml-1 text-gray-400 italic">(served)</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                      </>
                    )}
                  </div>

                  {/* Close Button */}
                  <button
                    onClick={closeCounterModal}
                    className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 text-xl"
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

    </div>
  );
}
