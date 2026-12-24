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

export const getAdminSettings = async (_req: Request, res: Response) => {
  try {
    let settings = await prisma.adminSettings.findFirst();
    if (!settings) {
      settings = await prisma.adminSettings.create({
        data: {
          payeeName: "RahoYaar Hostel",
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admin settings fetched successfully",
      data: settings,
    });
  } catch (error) {
    console.error("Get admin settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch admin settings",
    });
  }
};

export const updateAdminSettings = async (req: Request, res: Response) => {
  try {
    const { payeeName, upiId, contactPhone, contactEmail } = req.body;

    const existing = await prisma.adminSettings.findFirst();

    const data = {
      ...(payeeName !== undefined
        ? { payeeName: typeof payeeName === "string" ? payeeName.trim() || null : null }
        : {}),
      ...(upiId !== undefined
        ? { upiId: typeof upiId === "string" ? upiId.trim() || null : null }
        : {}),
      ...(contactPhone !== undefined
        ? { contactPhone: typeof contactPhone === "string" ? contactPhone.trim() || null : null }
        : {}),
      ...(contactEmail !== undefined
        ? { contactEmail: typeof contactEmail === "string" ? contactEmail.trim() || null : null }
        : {}),
    };

    const settings = existing
      ? await prisma.adminSettings.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.adminSettings.create({ data });

    return res.status(200).json({
      success: true,
      message: "Admin settings updated successfully",
      data: settings,
    });
  } catch (error) {
    console.error("Update admin settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update admin settings",
    });
  }
};
