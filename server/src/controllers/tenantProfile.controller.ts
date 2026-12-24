import { Request, Response } from "express";
import prisma from "../config/prisma";

const isOptionalString = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

export const getTenantProfile = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        status: true,
        tenantProfile: {
          include: {
            parentDetails: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Tenant profile fetched successfully",
      data: user,
    });
  } catch (error) {
    console.error("Get tenant profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch tenant profile",
    });
  }
};

export const updateTenantProfile = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    if (req.body.userId !== undefined) {
      return res.status(400).json({
        success: false,
        message: "userId cannot be provided in request body",
      });
    }

    const {
      dateOfBirth,
      gender,
      currentAddress,
      permanentAddress,
      educationLevel,
      educationType,
      collegeName,
      course,
      branch,
      studyYear,
      currentYear,
      graduationYear,
      examPreparation,
      examName,
      coachingName,
      parentDetails,
    } = req.body;

    const profileUpdate: {
      dateOfBirth?: Date | null;
      gender?: string | null;
      currentAddress?: string | null;
      permanentAddress?: string | null;
      educationLevel?: string | null;
      collegeName?: string | null;
      course?: string | null;
      branch?: string | null;
      studyYear?: string | null;
      graduationYear?: number | null;
      examPreparation?: string | null;
      coachingName?: string | null;
    } = {};

    if (dateOfBirth !== undefined) {
      if (dateOfBirth === null) {
        profileUpdate.dateOfBirth = null;
      } else if (typeof dateOfBirth === "string") {
        const parsedDate = new Date(dateOfBirth);
        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid dateOfBirth",
          });
        }
        profileUpdate.dateOfBirth = parsedDate;
      } else {
        return res.status(400).json({
          success: false,
          message: "dateOfBirth must be a valid date string or null",
        });
      }
    }

    const stringProfileFields: Array<[keyof typeof profileUpdate, unknown]> = [
      ["gender", gender],
      ["currentAddress", currentAddress],
      ["permanentAddress", permanentAddress],
      ["educationLevel", educationLevel ?? educationType],
      ["collegeName", collegeName],
      ["course", course],
      ["branch", branch],
      ["studyYear", studyYear ?? currentYear],
      ["examPreparation", examPreparation ?? examName],
      ["coachingName", coachingName],
    ];

    for (const [key, value] of stringProfileFields) {
      if (value !== undefined) {
        if (!isOptionalString(value)) {
          return res.status(400).json({
            success: false,
            message: `${key} must be a string or null`,
          });
        }
        (profileUpdate[key] as string | null) =
          value === null ? null : value.trim();
      }
    }

    if (graduationYear !== undefined) {
      if (graduationYear === null) {
        profileUpdate.graduationYear = null;
      } else if (
        typeof graduationYear === "number" &&
        Number.isInteger(graduationYear)
      ) {
        profileUpdate.graduationYear = graduationYear;
      } else {
        return res.status(400).json({
          success: false,
          message: "graduationYear must be an integer or null",
        });
      }
    }

    const parentUpdate: {
      fatherName?: string | null;
      fatherPhone?: string | null;
      motherName?: string | null;
      motherPhone?: string | null;
      guardianName?: string | null;
      guardianPhone?: string | null;
      permanentAddress?: string | null;
    } = {};

    if (parentDetails !== undefined) {
      if (
        typeof parentDetails !== "object" ||
        parentDetails === null ||
        Array.isArray(parentDetails)
      ) {
        return res.status(400).json({
          success: false,
          message: "parentDetails must be an object",
        });
      }

      const parentFields: Array<[keyof typeof parentUpdate, unknown]> = [
        ["fatherName", parentDetails.fatherName],
        ["fatherPhone", parentDetails.fatherPhone],
        ["motherName", parentDetails.motherName],
        ["motherPhone", parentDetails.motherPhone],
        ["guardianName", parentDetails.guardianName],
        ["guardianPhone", parentDetails.guardianPhone],
        ["permanentAddress", parentDetails.permanentAddress],
      ];

      for (const [key, value] of parentFields) {
        if (value !== undefined) {
          if (!isOptionalString(value)) {
            return res.status(400).json({
              success: false,
              message: `parentDetails.${key} must be a string or null`,
            });
          }
          parentUpdate[key] = value === null ? null : value.trim();
        }
      }
    }

    if (
      Object.keys(profileUpdate).length === 0 &&
      Object.keys(parentUpdate).length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "No valid profile fields provided for update",
      });
    }

    const updatedProfile = await prisma.$transaction(async (tx) => {
      const profile = await tx.tenantProfile.upsert({
        where: { userId: req.user!.userId },
        create: {
          userId: req.user!.userId,
          ...profileUpdate,
        },
        update: profileUpdate,
      });

      if (Object.keys(parentUpdate).length > 0) {
        await tx.parentDetails.upsert({
          where: { tenantProfileId: profile.id },
          create: {
            tenantProfileId: profile.id,
            ...parentUpdate,
          },
          update: parentUpdate,
        });
      }

      return tx.tenantProfile.findUnique({
        where: { id: profile.id },
        include: { parentDetails: true },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Tenant profile updated successfully",
      data: updatedProfile,
    });
  } catch (error) {
    console.error("Update tenant profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update tenant profile",
    });
  }
};
