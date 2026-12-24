import { Request, Response } from "express";
import prisma from "../config/prisma";
import { RoomStatus } from "../generated/prisma/enums";

const VALID_ROOM_STATUSES: RoomStatus[] = [
  "AVAILABLE",
  "OCCUPIED",
  "MAINTENANCE",
];

export const getRooms = async (_req: Request, res: Response) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { roomNumber: "asc" },
      include: {
        tenancies: {
          where: { status: "ACTIVE" },
          select: {
            id: true,
            tenantUserId: true,
            joiningDate: true,
            occupancyCount: true,
            monthlyRent: true,
            rentDueDay: true,
            status: true,
            tenant: {
              select: {
                id: true,
                name: true,
                phone: true,
                email: true,
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Rooms fetched successfully",
      data: rooms,
    });
  } catch (error) {
    console.error("Get rooms error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch rooms",
    });
  }
};

export const createRoom = async (req: Request, res: Response) => {
  try {
    const { roomNumber, maxOccupancy } = req.body;

    if (typeof roomNumber !== "string" || !roomNumber.trim()) {
      return res.status(400).json({
        success: false,
        message: "Room number is required",
      });
    }

    let parsedMaxOccupancy = 3;
    if (maxOccupancy !== undefined) {
      if (
        typeof maxOccupancy !== "number" ||
        !Number.isInteger(maxOccupancy) ||
        maxOccupancy < 1 ||
        maxOccupancy > 3
      ) {
        return res.status(400).json({
          success: false,
          message: "Maximum occupancy must be an integer between 1 and 3",
        });
      }
      parsedMaxOccupancy = maxOccupancy;
    }

    const trimmedRoomNumber = roomNumber.trim();

    const existingRoom = await prisma.room.findUnique({
      where: { roomNumber: trimmedRoomNumber },
    });

    if (existingRoom) {
      return res.status(409).json({
        success: false,
        message: "Room number already exists",
      });
    }

    const room = await prisma.room.create({
      data: {
        roomNumber: trimmedRoomNumber,
        maxOccupancy: parsedMaxOccupancy,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Room created successfully",
      data: room,
    });
  } catch (error) {
    console.error("Create room error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create room",
    });
  }
};

export const updateRoom = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { roomNumber, maxOccupancy, status, currentOccupancy } = req.body;

    if (currentOccupancy !== undefined) {
      return res.status(400).json({
        success: false,
        message: "currentOccupancy cannot be manually modified",
      });
    }

    const existingRoom = await prisma.room.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            tenancies: {
              where: { status: "ACTIVE" },
            },
          },
        },
      },
    });

    if (!existingRoom) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    const updateData: {
      roomNumber?: string;
      maxOccupancy?: number;
      status?: RoomStatus;
    } = {};

    if (roomNumber !== undefined) {
      if (typeof roomNumber !== "string" || !roomNumber.trim()) {
        return res.status(400).json({
          success: false,
          message: "Room number must be a non-empty string",
        });
      }

      const trimmedRoomNumber = roomNumber.trim();
      if (trimmedRoomNumber !== existingRoom.roomNumber) {
        const duplicateRoom = await prisma.room.findUnique({
          where: { roomNumber: trimmedRoomNumber },
        });

        if (duplicateRoom) {
          return res.status(409).json({
            success: false,
            message: "Room number already exists",
          });
        }
      }

      updateData.roomNumber = trimmedRoomNumber;
    }

    if (maxOccupancy !== undefined) {
      if (
        typeof maxOccupancy !== "number" ||
        !Number.isInteger(maxOccupancy) ||
        maxOccupancy < 1 ||
        maxOccupancy > 3
      ) {
        return res.status(400).json({
          success: false,
          message: "Maximum occupancy must be an integer between 1 and 3",
        });
      }

      if (maxOccupancy < existingRoom.currentOccupancy) {
        return res.status(400).json({
          success: false,
          message:
            "Maximum occupancy cannot be less than current occupancy",
        });
      }

      updateData.maxOccupancy = maxOccupancy;
    }

    if (status !== undefined) {
      if (!VALID_ROOM_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid room status",
        });
      }

      const hasActiveTenants =
        existingRoom.currentOccupancy > 0 || existingRoom._count.tenancies > 0;

      if (
        hasActiveTenants &&
        (status === "AVAILABLE" || status === "MAINTENANCE")
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Cannot mark a room with active tenants as AVAILABLE or MAINTENANCE",
        });
      }

      updateData.status = status;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const updatedRoom = await prisma.room.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: "Room updated successfully",
      data: updatedRoom,
    });
  } catch (error) {
    console.error("Update room error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update room",
    });
  }
};

export const getPublicRoomAvailability = async (
  _req: Request,
  res: Response
) => {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { roomNumber: "asc" },
      select: {
        id: true,
        roomNumber: true,
        maxOccupancy: true,
        currentOccupancy: true,
        status: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Room availability fetched successfully",
      data: rooms,
    });
  } catch (error) {
    console.error("Get public room availability error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch room availability",
    });
  }
};
