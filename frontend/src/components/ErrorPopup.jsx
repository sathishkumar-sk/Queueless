import React from "react";

export default function ErrorPopup({ message, onClose }) {
  if (!message) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-80 text-center p-6 animate-fadeIn">
        <div className="text-red-600 text-4xl mb-3">⚠️</div>
        <h2 className="text-lg font-semibold text-gray-800 mb-2">Access Denied</h2>
        <p className="text-gray-600 text-sm mb-5">{message}</p>
        <button
          onClick={onClose}
          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition"
        >
          Okay
        </button>
      </div>
    </div>
  );
}
