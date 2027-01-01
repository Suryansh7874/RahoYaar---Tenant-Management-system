import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { adminApi, type PublicRoom, type RoomStatus } from "../lib/api";
import { Badge, Button, Card, Input, Select, Table } from "../components/ui";

const STATUS_BADGE: Record<
  RoomStatus,
  { label: string; tone: "success" | "warning" | "danger" }
> = {
  AVAILABLE: { label: "AVAILABLE", tone: "success" },
  OCCUPIED: { label: "OCCUPIED", tone: "warning" },
  MAINTENANCE: { label: "MAINTENANCE", tone: "danger" },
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
      setError(err instanceof Error ? err.message : "Failed to load rooms.");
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
      setError(err instanceof Error ? err.message : "Failed to create room.");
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
      setError(err instanceof Error ? err.message : "Failed to update room.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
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
      <Card className="p-6">
        <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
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
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Room Number
            </label>
            <Input
              id="newRoomNumber"
              type="text"
              value={newRoomNumber}
              onChange={(e) => setNewRoomNumber(e.target.value)}
              placeholder="e.g. 101"
              disabled={isCreating}
              required
            />
          </div>

          <div>
            <label
              htmlFor="newMaxOccupancy"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Maximum Occupancy (1–3)
            </label>
            <Select
              id="newMaxOccupancy"
              value={newMaxOccupancy}
              onChange={(e) => setNewMaxOccupancy(Number(e.target.value))}
              disabled={isCreating}
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
            </Select>
          </div>

          <div>
            <Button type="submit" disabled={isCreating} className="w-full">
              {isCreating ? "Adding Room..." : "Add Room"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Edit Room Form */}
      {editingRoom && (
        <Card className="border-blue-200 bg-blue-50/40 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
              Edit Room {editingRoom.roomNumber} (Current Occupancy:{" "}
              {editingRoom.currentOccupancy}/{editingRoom.maxOccupancy})
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditingRoom(null)}
            >
              Cancel
            </Button>
          </div>

          <form
            onSubmit={handleUpdateRoom}
            className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
            noValidate
          >
            <div>
              <label
                htmlFor="editRoomNumber"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Room Number
              </label>
              <Input
                id="editRoomNumber"
                type="text"
                value={editRoomNumber}
                onChange={(e) => setEditRoomNumber(e.target.value)}
                disabled={isUpdating}
                required
              />
            </div>

            <div>
              <label
                htmlFor="editMaxOccupancy"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Maximum Occupancy (1–3)
              </label>
              <Select
                id="editMaxOccupancy"
                value={editMaxOccupancy}
                onChange={(e) => setEditMaxOccupancy(Number(e.target.value))}
                disabled={isUpdating}
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </Select>
            </div>

            <div>
              <label
                htmlFor="editStatus"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Status
              </label>
              <Select
                id="editStatus"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as RoomStatus)}
                disabled={isUpdating}
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </Select>
            </div>

            <div>
              <Button type="submit" disabled={isUpdating} className="w-full">
                {isUpdating ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Rooms List */}
      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">All Rooms</h2>
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading rooms...</div>
        ) : rooms.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No rooms created yet. Use the form above to add your first room.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-200 md:hidden">
              {rooms.map((room) => {
                const badge = STATUS_BADGE[room.status];
                return (
                  <div
                    key={room.id}
                    className="flex items-center justify-between p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0B1739] dark:text-white">
                          Room {room.roomNumber}
                        </span>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </div>
                      <p className="text-xs text-slate-600">
                        Occupancy: {room.currentOccupancy}/{room.maxOccupancy}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditForm(room)}
                    >
                      Edit
                    </Button>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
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
                        <td className="px-6 py-4 font-semibold text-[#0B1739] dark:text-white">
                          Room {room.roomNumber}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          {room.currentOccupancy}/{room.maxOccupancy}
                        </td>
                        <td className="px-6 py-4">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditForm(room)}
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
