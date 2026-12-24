import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { adminApi, type PublicRoom, type RoomStatus } from "../lib/api";

const STATUS_BADGE: Record<RoomStatus, { label: string; className: string }> = {
  AVAILABLE: {
    label: "AVAILABLE",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  OCCUPIED: {
    label: "OCCUPIED",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  MAINTENANCE: {
    label: "MAINTENANCE",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function AdminRoomsPage() {
  const { token } = useAuth();
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Add Room form state
  const [newRoomNumber, setNewRoomNumber] = useState("");
  const [newMaxOccupancy, setNewMaxOccupancy] = useState(3);
  const [isCreating, setIsCreating] = useState(false);

  // Edit Room state
  const [editingRoom, setEditingRoom] = useState<PublicRoom | null>(null);
  const [editRoomNumber, setEditRoomNumber] = useState("");
  const [editMaxOccupancy, setEditMaxOccupancy] = useState(3);
  const [editStatus, setEditStatus] = useState<RoomStatus>("AVAILABLE");
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchRooms = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getRooms(token);
      setRooms(res.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load rooms."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const handleCreateRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSuccessMessage(null);

    if (!newRoomNumber.trim()) {
      setError("Room number is required.");
      return;
    }

    if (newMaxOccupancy < 1 || newMaxOccupancy > 3) {
      setError("Maximum occupancy must be between 1 and 3.");
      return;
    }

    setIsCreating(true);
    try {
      const res = await adminApi.createRoom(token, {
        roomNumber: newRoomNumber.trim(),
        maxOccupancy: newMaxOccupancy,
      });
      setSuccessMessage(res.message);
      setNewRoomNumber("");
      setNewMaxOccupancy(3);
      await fetchRooms();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create room."
      );
    } finally {
      setIsCreating(false);
    }
  };

  const openEditForm = (room: PublicRoom) => {
    setError(null);
    setSuccessMessage(null);
    setEditingRoom(room);
    setEditRoomNumber(room.roomNumber);
    setEditMaxOccupancy(room.maxOccupancy);
    setEditStatus(room.status);
  };

  const handleUpdateRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingRoom) return;
    setError(null);
    setSuccessMessage(null);

    if (!editRoomNumber.trim()) {
      setError("Room number is required.");
      return;
    }

    if (editMaxOccupancy < 1 || editMaxOccupancy > 3) {
      setError("Maximum occupancy must be between 1 and 3.");
      return;
    }

    setIsUpdating(true);
    try {
      const res = await adminApi.updateRoom(token, editingRoom.id, {
        roomNumber: editRoomNumber.trim(),
        maxOccupancy: editMaxOccupancy,
        status: editStatus,
      });
      setSuccessMessage(res.message);
      setEditingRoom(null);
      await fetchRooms();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update room."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Room Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create and manage hostel rooms, capacity, and availability status
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      {/* Add Room Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          Add Room
        </h2>
        <form
          onSubmit={handleCreateRoom}
          className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
          noValidate
        >
          <div>
            <label
              htmlFor="newRoomNumber"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Room Number
            </label>
            <input
              id="newRoomNumber"
              type="text"
              value={newRoomNumber}
              onChange={(e) => setNewRoomNumber(e.target.value)}
              placeholder="e.g. 101"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              disabled={isCreating}
              required
            />
          </div>

          <div>
            <label
              htmlFor="newMaxOccupancy"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Maximum Occupancy (1–3)
            </label>
            <select
              id="newMaxOccupancy"
              value={newMaxOccupancy}
              onChange={(e) => setNewMaxOccupancy(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              disabled={isCreating}
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
            </select>
          </div>

          <div>
            <button
              type="submit"
              disabled={isCreating}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? "Adding Room..." : "Add Room"}
            </button>
          </div>
        </form>
      </section>

      {/* Edit Room Form */}
      {editingRoom && (
        <section className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Edit Room {editingRoom.roomNumber} (Current Occupancy:{" "}
              {editingRoom.currentOccupancy}/{editingRoom.maxOccupancy})
            </h2>
            <button
              type="button"
              onClick={() => setEditingRoom(null)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>

          <form
            onSubmit={handleUpdateRoom}
            className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
            noValidate
          >
            <div>
              <label
                htmlFor="editRoomNumber"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Room Number
              </label>
              <input
                id="editRoomNumber"
                type="text"
                value={editRoomNumber}
                onChange={(e) => setEditRoomNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isUpdating}
                required
              />
            </div>

            <div>
              <label
                htmlFor="editMaxOccupancy"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Maximum Occupancy (1–3)
              </label>
              <select
                id="editMaxOccupancy"
                value={editMaxOccupancy}
                onChange={(e) => setEditMaxOccupancy(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isUpdating}
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="editStatus"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Status
              </label>
              <select
                id="editStatus"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as RoomStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                disabled={isUpdating}
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={isUpdating}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {isUpdating ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Rooms List */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">All Rooms</h2>
        </div>

        {isLoading && (
          <div className="p-6 text-sm text-slate-500">Loading rooms...</div>
        )}

        {!isLoading && rooms.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">
            No rooms created yet. Use the form above to add your first room.
          </div>
        )}

        {!isLoading && rooms.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Room Number</th>
                  <th className="px-6 py-3">Occupancy</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rooms.map((room) => {
                  const badge = STATUS_BADGE[room.status];
                  return (
                    <tr key={room.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        Room {room.roomNumber}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {room.currentOccupancy}/{room.maxOccupancy}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditForm(room)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
