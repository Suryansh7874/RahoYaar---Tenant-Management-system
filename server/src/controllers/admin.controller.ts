import { Request, Response } from "express";
import prisma from "../config/prisma";

export const getDashboardStats = async (_req: Request, res: Response) => {
  try {
    const [
      totalRooms,
      occupiedRooms,
      availableRooms,
      maintenanceRooms,
      activeTenants,
      formerTenants,
      pendingPaymentRequests,
    ] = await Promise.all([
      prisma.room.count(),
      prisma.room.count({ where: { status: "OCCUPIED" } }),
      prisma.room.count({ where: { status: "AVAILABLE" } }),
      prisma.room.count({ where: { status: "MAINTENANCE" } }),
      prisma.user.count({
        where: {
          role: "TENANT",
          tenancies: {
            some: { status: "ACTIVE" },
          },
        },
      }),
      prisma.user.count({
        where: {
          role: "TENANT",
          tenancies: {
            some: { status: { in: ["COMPLETED", "TERMINATED"] } },
            none: { status: "ACTIVE" },
          },
        },
      }),
      prisma.paymentRequest.count({
        where: { status: "PENDING" },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Admin dashboard statistics fetched successfully",
      data: {
        totalRooms,
        occupiedRooms,
        availableRooms,
        maintenanceRooms,
        activeTenants,
        formerTenants,
        pendingPaymentRequests,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch admin dashboard statistics",
    });
  }
};
