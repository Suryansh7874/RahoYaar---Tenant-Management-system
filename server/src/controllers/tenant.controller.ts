
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../config/prisma";
import { TenancyStatus } from "../generated/prisma/enums";

const VALID_TENANCY_STATUSES: TenancyStatus[] = [
  "ACTIVE",
  "COMPLETED",
  "TERMINATED",
];


export const createTenant = async (req: Request, res: Response) => {
  try {
    const {
      name,
      phone,
      email,
      roomId,
      joiningDate,
      occupancyCount,
      monthlyRent,
      securityDeposit,
    } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Tenant name is required",
      });
    }

    if (typeof phone !== "string" || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required",
      });
    }

    if (email !== undefined && email !== null && typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email must be a string",
      });
    }

    if (typeof roomId !== "string" || !roomId.trim()) {
      return res.status(400).json({
        success: false,
        message: "roomId is required",
      });
    }

    if (!joiningDate || typeof joiningDate !== "string") {
      return res.status(400).json({
        success: false,
        message: "Valid joiningDate is required",
      });
    }

    const parsedJoiningDate = new Date(joiningDate);
    if (Number.isNaN(parsedJoiningDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid joiningDate",
      });
    }

    if (
      typeof occupancyCount !== "number" ||
      !Number.isInteger(occupancyCount) ||
      occupancyCount < 1 ||
      occupancyCount > 3
    ) {
      return res.status(400).json({
        success: false,
        message: "occupancyCount must be an integer between 1 and 3",
      });
    }

    const parsedMonthlyRent = monthlyRent !== undefined ? monthlyRent : 6000;
    if (typeof parsedMonthlyRent !== "number" || parsedMonthlyRent <= 0) {
      return res.status(400).json({
        success: false,
        message: "monthlyRent must be a positive number",
      });
    }

    let parsedSecurityDeposit:
      | { amount: number; amountPaid?: number; notes?: string }
      | undefined;

    if (securityDeposit !== undefined && securityDeposit !== null) {
      if (typeof securityDeposit === "number") {
        if (securityDeposit < 0) {
          return res.status(400).json({
            success: false,
            message: "securityDeposit amount cannot be negative",
          });
        }
        parsedSecurityDeposit = { amount: securityDeposit };
      } else if (typeof securityDeposit === "object") {
        const { amount, amountPaid, notes } = securityDeposit as {
          amount?: unknown;
          amountPaid?: unknown;
          notes?: unknown;
        };

        if (typeof amount !== "number" || amount < 0) {
          return res.status(400).json({
            success: false,
            message: "securityDeposit.amount must be a non-negative number",
          });
        }

        if (
          amountPaid !== undefined &&
          (typeof amountPaid !== "number" || amountPaid < 0)
        ) {
          return res.status(400).json({
            success: false,
            message: "securityDeposit.amountPaid must be a non-negative number",
          });
        }

        if (notes !== undefined && typeof notes !== "string") {
          return res.status(400).json({
            success: false,
            message: "securityDeposit.notes must be a string",
          });
        }

        parsedSecurityDeposit = {
          amount,
          amountPaid: amountPaid as number | undefined,
          notes: notes as string | undefined,
        };
      } else {
        return res.status(400).json({
          success: false,
          message: "Invalid securityDeposit format",
        });
      }
    }

    const trimmedPhone = phone.trim();
    const trimmedEmail =
      typeof email === "string" && email.trim() ? email.trim() : null;

    const existingPhoneUser = await prisma.user.findUnique({
      where: { phone: trimmedPhone },
    });

    if (existingPhoneUser) {
      return res.status(409).json({
        success: false,
        message: "A user with this phone number already exists",
      });
    }

    if (trimmedEmail) {
      const existingEmailUser = await prisma.user.findUnique({
        where: { email: trimmedEmail },
      });

      if (existingEmailUser) {
        return res.status(409).json({
          success: false,
          message: "A user with this email already exists",
        });
      }
    }

    const room = await prisma.room.findUnique({
      where: { id: roomId.trim() },
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    if (room.status === "MAINTENANCE") {
      return res.status(400).json({
        success: false,
        message: "Cannot assign tenant to a room under maintenance",
      });
    }

    const newOccupancy = room.currentOccupancy + occupancyCount;
    if (newOccupancy > room.maxOccupancy) {
      return res.status(400).json({
        success: false,
        message: `Room capacity exceeded. Available capacity: ${room.maxOccupancy - room.currentOccupancy}`,
      });
    }

    const temporaryPassword = process.env.DEFAULT_TENANT_PASSWORD;

    if (!temporaryPassword) {
      console.error("DEFAULT_TENANT_PASSWORD is not configured");
      return res.status(500).json({
        success: false,
        message: "Tenant default password is not configured",
      });
    }

const passwordHash = await bcrypt.hash(temporaryPassword, 10);
    const rentDueDay = parsedJoiningDate.getUTCDate();

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: name.trim(),
          phone: trimmedPhone,
          email: trimmedEmail,
          passwordHash,
          role: "TENANT",
          status: "ACTIVE",
        },
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      const tenancy = await tx.tenancy.create({
        data: {
          tenantUserId: user.id,
          roomId: room.id,
          joiningDate: parsedJoiningDate,
          occupancyCount,
          monthlyRent: parsedMonthlyRent,
          rentDueDay,
          status: "ACTIVE",
          ...(parsedSecurityDeposit
            ? {
                securityDeposit: {
                  create: {
                    amount: parsedSecurityDeposit.amount,
                    amountPaid: parsedSecurityDeposit.amountPaid ?? 0,
                    notes: parsedSecurityDeposit.notes,
                  },
                },
              }
            : {}),
        },
        include: {
          room: {
            select: {
              id: true,
              roomNumber: true,
              maxOccupancy: true,
              currentOccupancy: true,
              status: true,
            },
          },
          securityDeposit: true,
        },
      });

      const updatedRoom = await tx.room.update({
        where: { id: room.id },
        data: {
          currentOccupancy: newOccupancy,
          status: "OCCUPIED",
        },
        select: {
          id: true,
          roomNumber: true,
          maxOccupancy: true,
          currentOccupancy: true,
          status: true,
        },
      });

      return { user, tenancy, room: updatedRoom };
    });

    return res.status(201).json({
      success: true,
      message: "Tenant created and assigned to room successfully",
      data: {
        tenant: result.user,
        tenancy: result.tenancy,
        room: result.room,
        temporaryCredentials: {
          phone: result.user.phone,
          temporaryPassword,
        },
      },
    });
  } catch (error) {
    console.error("Create tenant error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create tenant",
    });
  }
};

export const getTenants = async (req: Request, res: Response) => {
  try {
    const statusParam = req.query.status;
    let statusFilter: TenancyStatus | undefined;

    if (statusParam !== undefined) {
      if (
        typeof statusParam !== "string" ||
        !VALID_TENANCY_STATUSES.includes(statusParam as TenancyStatus)
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid status filter. Must be ACTIVE, COMPLETED, or TERMINATED",
        });
      }
      statusFilter = statusParam as TenancyStatus;
    }

    const tenants = await prisma.user.findMany({
      where: {
        role: "TENANT",
        ...(statusFilter
          ? {
              tenancies: {
                some: { status: statusFilter },
              },
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        tenantProfile: {
          select: {
            id: true,
            dateOfBirth: true,
            gender: true,
            currentAddress: true,
            permanentAddress: true,
            educationLevel: true,
            collegeName: true,
            course: true,
            branch: true,
            studyYear: true,
            graduationYear: true,
            examPreparation: true,
            coachingName: true,
            parentDetails: true,
          },
        },
        tenancies: {
          where: statusFilter ? { status: statusFilter } : undefined,
          orderBy: { joiningDate: "desc" },
          select: {
            id: true,
            joiningDate: true,
            leavingDate: true,
            occupancyCount: true,
            monthlyRent: true,
            rentDueDay: true,
            status: true,
            room: {
              select: {
                id: true,
                roomNumber: true,
                maxOccupancy: true,
                currentOccupancy: true,
                status: true,
              },
            },
            securityDeposit: {
              select: {
                id: true,
                amount: true,
                amountPaid: true,
                amountRefunded: true,
                notes: true,
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Tenants fetched successfully",
      data: tenants,
    });
  } catch (error) {
    console.error("Get tenants error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch tenants",
    });
  }
};

export const updateTenant = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { name, phone, email } = req.body;

    const existing = await prisma.user.findFirst({
      where: { id, role: "TENANT" },
      select: { id: true, phone: true, email: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
      });
    }

    const updateData: {
      name?: string;
      phone?: string;
      email?: string | null;
    } = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "name must be a non-empty string",
        });
      }
      updateData.name = name.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== "string" || !phone.trim()) {
        return res.status(400).json({
          success: false,
          message: "phone must be a non-empty string",
        });
      }
      const trimmedPhone = phone.trim();
      if (trimmedPhone !== existing.phone) {
        const dup = await prisma.user.findUnique({
          where: { phone: trimmedPhone },
        });
        if (dup) {
          return res.status(409).json({
            success: false,
            message: "A user with this phone number already exists",
          });
        }
      }
      updateData.phone = trimmedPhone;
    }

    if (email !== undefined) {
      if (email === null || (typeof email === "string" && !email.trim())) {
        updateData.email = null;
      } else if (typeof email === "string") {
        const trimmedEmail = email.trim();
        if (trimmedEmail !== existing.email) {
          const dup = await prisma.user.findUnique({
            where: { email: trimmedEmail },
          });
          if (dup) {
            return res.status(409).json({
              success: false,
              message: "A user with this email already exists",
            });
          }
        }
        updateData.email = trimmedEmail;
      } else {
        return res.status(400).json({
          success: false,
          message: "email must be a string or null",
        });
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        status: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Tenant updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Update tenant error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update tenant",
    });
  }
};

export const endTenancy = async (req: Request, res: Response) => {
  try {
    const tenancyId = req.params.tenancyId as string;
    const { status, leavingDate } = req.body;

    const endStatus: TenancyStatus =
      status === "TERMINATED" ? "TERMINATED" : "COMPLETED";
    const parsedLeavingDate = leavingDate ? new Date(leavingDate) : new Date();

    if (Number.isNaN(parsedLeavingDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid leavingDate",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const tenancy = await tx.tenancy.findUnique({
        where: { id: tenancyId },
        include: { room: true },
      });

      if (!tenancy) {
        return { error: { status: 404, message: "Tenancy not found" } };
      }

      if (tenancy.status !== "ACTIVE") {
        return {
          error: { status: 400, message: "Tenancy is already ended" },
        };
      }

      const updatedTenancy = await tx.tenancy.update({
        where: { id: tenancy.id },
        data: {
          status: endStatus,
          leavingDate: parsedLeavingDate,
        },
      });

      const newOccupancy = Math.max(
        0,
        tenancy.room.currentOccupancy - tenancy.occupancyCount
      );

      await tx.room.update({
        where: { id: tenancy.roomId },
        data: {
          currentOccupancy: newOccupancy,
          status:
            tenancy.room.status === "MAINTENANCE"
              ? "MAINTENANCE"
              : newOccupancy === 0
              ? "AVAILABLE"
              : "OCCUPIED",
        },
      });

      return { updatedTenancy };
    });

    if ("error" in result && result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Tenancy ended successfully",
      data: result.updatedTenancy,
    });
  } catch (error) {
    console.error("End tenancy error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to end tenancy",
    });
  }
};
