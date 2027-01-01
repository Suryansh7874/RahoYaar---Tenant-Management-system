import crypto from "crypto";
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { getSupabaseAdmin, TENANT_DOCUMENTS_BUCKET } from "../config/supabase";
import { DocumentType } from "../generated/prisma/enums";

const SIGNED_URL_EXPIRY_SECONDS = 60;

type DetectedFileType = {
  mimeType: "image/jpeg" | "image/png" | "application/pdf";
  ext: "jpg" | "png" | "pdf";
};

const detectFileTypeFromMagicBytes = (
  buffer: Buffer
): DetectedFileType | null => {
  if (buffer.length < 4) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: "image/png", ext: "png" };
  }

  // PDF: %PDF-
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { mimeType: "application/pdf", ext: "pdf" };
  }

  return null;
};

export const uploadTenantDocument = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const rawType = req.params.type;
    if (rawType !== "PROFILE_PHOTO" && rawType !== "AADHAAR") {
      return res.status(400).json({
        success: false,
        message: "Document type must be PROFILE_PHOTO or AADHAAR",
      });
    }
    const documentType: DocumentType = rawType;

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: "File is required",
      });
    }

    const detected = detectFileTypeFromMagicBytes(req.file.buffer);
    if (!detected) {
      return res.status(400).json({
        success: false,
        message: "Unsupported or invalid file format",
      });
    }

    if (
      documentType === "PROFILE_PHOTO" &&
      detected.mimeType !== "image/jpeg" &&
      detected.mimeType !== "image/png"
    ) {
      return res.status(400).json({
        success: false,
        message: "Profile photo must be a valid JPEG or PNG image",
      });
    }

    const supabase = getSupabaseAdmin();
    const fileKey = `tenants/${req.user.userId}/${documentType.toLowerCase()}/${crypto.randomUUID()}.${detected.ext}`;

    const { error: uploadError } = await supabase.storage
      .from(TENANT_DOCUMENTS_BUCKET)
      .upload(fileKey, req.file.buffer, {
        contentType: detected.mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("Supabase upload error:", uploadError);
      return res.status(502).json({
        success: false,
        message: "Failed to upload document to storage",
      });
    }

    try {
      const document = await prisma.tenantDocument.create({
        data: {
          tenantProfile: {
            connectOrCreate: {
              where: { userId: req.user!.userId },
              create: { userId: req.user!.userId },
            },
          },
          documentType,
          fileKey,
          fileName: req.file!.originalname,
          mimeType: detected.mimeType,
          fileSize: req.file!.size,
        },
        select: {
          id: true,
          documentType: true,
          fileName: true,
          mimeType: true,
          fileSize: true,
          status: true,
          rejectionReason: true,
          createdAt: true,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Document uploaded successfully",
        data: document,
      });
    } catch (dbError) {
      await supabase.storage.from(TENANT_DOCUMENTS_BUCKET).remove([fileKey]);
      throw dbError;
    }
  } catch (error) {
    console.error("Upload tenant document error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to upload document",
    });
  }
};

export const listOwnDocuments = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const documents = await prisma.tenantDocument.findMany({
      where: {
        tenantProfile: {
          userId: req.user.userId,
        },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        documentType: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        status: true,
        rejectionReason: true,
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Documents fetched successfully",
      data: documents,
    });
  } catch (error) {
    console.error("List own documents error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch documents",
    });
  }
};

export const getOwnDocumentUrl = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const id = req.params.id as string;

    const document = await prisma.tenantDocument.findFirst({
      where: {
        id,
        tenantProfile: {
          userId: req.user.userId,
        },
      },
      select: {
        id: true,
        fileKey: true,
        fileName: true,
        mimeType: true,
      },
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage
      .from(TENANT_DOCUMENTS_BUCKET)
      .createSignedUrl(document.fileKey, SIGNED_URL_EXPIRY_SECONDS);

    if (error || !data?.signedUrl) {
      console.error("Signed URL error:", error);
      return res.status(502).json({
        success: false,
        message: "Failed to generate signed URL",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Signed URL generated successfully",
      data: {
        signedUrl: data.signedUrl,
        expiresIn: SIGNED_URL_EXPIRY_SECONDS,
      },
    });
  } catch (error) {
    console.error("Get own document URL error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate signed URL",
    });
  }
};

export const deleteOwnDocument = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const id = req.params.id as string;
    const document = await prisma.tenantDocument.findFirst({
      where: {
        id,
        tenantProfile: { userId: req.user.userId },
      },
      select: { id: true, fileKey: true },
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const supabase = getSupabaseAdmin();
    await supabase.storage
      .from(TENANT_DOCUMENTS_BUCKET)
      .remove([document.fileKey]);

    await prisma.tenantDocument.delete({ where: { id: document.id } });

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    console.error("Delete own document error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete document",
    });
  }
};

export const adminReviewDocument = async (req: Request, res: Response) => {
  try {
    const tenantUserId = req.params.tenantUserId as string;
    const id = req.params.id as string;
    const { status, rejectionReason } = req.body;

    if (status !== "APPROVED" && status !== "REJECTED") {
      return res.status(400).json({
        success: false,
        message: "status must be APPROVED or REJECTED",
      });
    }

    if (
      status === "REJECTED" &&
      (typeof rejectionReason !== "string" || !rejectionReason.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "rejectionReason is required when rejecting a document",
      });
    }

    const existing = await prisma.tenantDocument.findFirst({
      where: {
        id,
        tenantProfile: {
          userId: tenantUserId,
          user: { role: "TENANT" },
        },
      },
      select: { id: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const updated = await prisma.tenantDocument.update({
      where: { id: existing.id },
      data: {
        status,
        rejectionReason:
          status === "REJECTED" ? rejectionReason.trim() : null,
      },
      select: {
        id: true,
        documentType: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        status: true,
        rejectionReason: true,
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Document ${status.toLowerCase()} successfully`,
      data: updated,
    });
  } catch (error) {
    console.error("Admin review document error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to review document",
    });
  }
};

export const adminListTenantDocuments = async (req: Request, res: Response) => {
  try {
    const tenantUserId = req.params.tenantUserId as string;

    const tenant = await prisma.user.findFirst({
      where: { id: tenantUserId, role: "TENANT" },
      select: { id: true },
    });

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
      });
    }

    const documents = await prisma.tenantDocument.findMany({
      where: {
        tenantProfile: {
          userId: tenantUserId,
        },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        documentType: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        status: true,
        rejectionReason: true,
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Tenant documents fetched successfully",
      data: documents,
    });
  } catch (error) {
    console.error("Admin list tenant documents error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch tenant documents",
    });
  }
};

export const adminGetTenantDocumentUrl = async (req: Request, res: Response) => {
  try {
    const tenantUserId = req.params.tenantUserId as string;
    const id = req.params.id as string;

    const document = await prisma.tenantDocument.findFirst({
      where: {
        id,
        tenantProfile: {
          userId: tenantUserId,
          user: { role: "TENANT" },
        },
      },
      select: {
        id: true,
        fileKey: true,
      },
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage
      .from(TENANT_DOCUMENTS_BUCKET)
      .createSignedUrl(document.fileKey, SIGNED_URL_EXPIRY_SECONDS);

    if (error || !data?.signedUrl) {
      console.error("Admin signed URL error:", error);
      return res.status(502).json({
        success: false,
        message: "Failed to generate signed URL",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Signed URL generated successfully",
      data: {
        signedUrl: data.signedUrl,
        expiresIn: SIGNED_URL_EXPIRY_SECONDS,
      },
    });
  } catch (error) {
    console.error("Admin get tenant document URL error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate signed URL",
    });
  }
};
