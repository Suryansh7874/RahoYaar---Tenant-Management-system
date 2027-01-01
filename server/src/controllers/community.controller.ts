import crypto from "crypto";
import { Request, Response } from "express";
import prisma from "../config/prisma";
import {
  COMMUNITY_ASSETS_BUCKET,
  getSupabaseAdmin,
} from "../config/supabase";
import { CommunitySubmissionType } from "../generated/prisma/enums";

const detectImageType = (
  buffer: Buffer
): { mimeType: "image/jpeg" | "image/png"; ext: "jpg" | "png" } | null => {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mimeType: "image/png", ext: "png" };
  }
  return null;
};

export const listSubmissions = async (req: Request, res: Response) => {
  try {
    const typeParam = req.query.type;
    let typeFilter: CommunitySubmissionType | undefined;

    if (typeParam !== undefined) {
      if (typeParam !== "SUGGESTION" && typeParam !== "MAINTENANCE") {
        return res.status(400).json({
          success: false,
          message: "type must be SUGGESTION or MAINTENANCE",
        });
      }
      typeFilter = typeParam;
    }

    const submissions = await prisma.communitySubmission.findMany({
      where: typeFilter ? { type: typeFilter } : undefined,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        title: true,
        description: true,
        category: true,
        photoFileKey: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Community submissions fetched successfully",
      data: submissions,
    });
  } catch (error) {
    console.error("List submissions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch community submissions",
    });
  }
};

export const createSubmission = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Only tenants can submit suggestions or maintenance requests",
      });
    }

    const { type, title, description, category } = req.body;

    if (type !== "SUGGESTION" && type !== "MAINTENANCE") {
      return res.status(400).json({
        success: false,
        message: "type must be SUGGESTION or MAINTENANCE",
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "title is required",
      });
    }

    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "description is required",
      });
    }

    let photoFileKey: string | null = null;

    if (req.file?.buffer) {
      if (type !== "MAINTENANCE") {
        return res.status(400).json({
          success: false,
          message: "Photos are only allowed for MAINTENANCE requests",
        });
      }

      const detected = detectImageType(req.file.buffer);
      if (!detected) {
        return res.status(400).json({
          success: false,
          message: "Photo must be a valid JPEG or PNG image",
        });
      }

      const supabase = getSupabaseAdmin();
      photoFileKey = `maintenance/${req.user.userId}/${crypto.randomUUID()}.${detected.ext}`;

      const { error: uploadError } = await supabase.storage
        .from(COMMUNITY_ASSETS_BUCKET)
        .upload(photoFileKey, req.file.buffer, {
          contentType: detected.mimeType,
          upsert: false,
        });

      if (uploadError) {
        console.error("Maintenance photo upload error:", uploadError);
        return res.status(502).json({
          success: false,
          message: "Failed to upload maintenance photo",
        });
      }
    }

    try {
      const submission = await prisma.communitySubmission.create({
        data: {
          userId: req.user.userId,
          type,
          title: title.trim(),
          description: description.trim(),
          category:
            typeof category === "string" && category.trim()
              ? category.trim()
              : null,
          photoFileKey,
        },
        select: {
          id: true,
          type: true,
          title: true,
          description: true,
          category: true,
          photoFileKey: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      return res.status(201).json({
        success: true,
        message: "Submission created successfully",
        data: submission,
      });
    } catch (dbError) {
      if (photoFileKey) {
        const supabase = getSupabaseAdmin();
        await supabase.storage
          .from(COMMUNITY_ASSETS_BUCKET)
          .remove([photoFileKey]);
      }
      throw dbError;
    }
  } catch (error) {
    console.error("Create submission error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create submission",
    });
  }
};

export const getSubmissionPhotoUrl = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const submission = await prisma.communitySubmission.findUnique({
      where: { id },
      select: { photoFileKey: true },
    });

    if (!submission || !submission.photoFileKey) {
      return res.status(404).json({
        success: false,
        message: "Photo not found",
      });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage
      .from(COMMUNITY_ASSETS_BUCKET)
      .createSignedUrl(submission.photoFileKey, 60);

    if (error || !data?.signedUrl) {
      return res.status(502).json({
        success: false,
        message: "Failed to generate signed URL",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Signed URL generated successfully",
      data: { signedUrl: data.signedUrl, expiresIn: 60 },
    });
  } catch (error) {
    console.error("Get submission photo URL error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate signed URL",
    });
  }
};

export const deleteSubmission = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.communitySubmission.findUnique({
      where: { id },
      select: { id: true, photoFileKey: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Submission not found",
      });
    }

    if (existing.photoFileKey) {
      const supabase = getSupabaseAdmin();
      await supabase.storage
        .from(COMMUNITY_ASSETS_BUCKET)
        .remove([existing.photoFileKey]);
    }

    await prisma.communitySubmission.delete({ where: { id: existing.id } });

    return res.status(200).json({
      success: true,
      message: "Submission deleted successfully",
    });
  } catch (error) {
    console.error("Delete submission error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete submission",
    });
  }
};

export const listNotices = async (req: Request, res: Response) => {
  try {
    if (req.user?.role === "ADMIN") {
      const [notices, activeTenants] = await Promise.all([
        prisma.notice.findMany({
          orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
          include: {
            acknowledgements: {
              select: {
                userId: true,
                acknowledgedAt: true,
                user: { select: { id: true, name: true } },
              },
            },
          },
        }),
        prisma.user.findMany({
          where: { role: "TENANT", status: "ACTIVE" },
          select: { id: true, name: true },
        }),
      ]);

      const enriched = notices.map((n) => {
        const ackSet = new Set(n.acknowledgements.map((a) => a.userId));
        return {
          ...n,
          acknowledgedTenants: n.acknowledgements.map((a) => ({
            id: a.user.id,
            name: a.user.name,
            acknowledgedAt: a.acknowledgedAt,
          })),
          unacknowledgedTenants: activeTenants.filter((t) => !ackSet.has(t.id)),
        };
      });

      return res.status(200).json({
        success: true,
        message: "Notices fetched successfully",
        data: enriched,
      });
    }

    const now = new Date();
    const notices = await prisma.notice.findMany({
      where: {
        isPublished: true,
        isArchived: false,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      include: {
        acknowledgements: {
          where: { userId: req.user!.userId },
          select: { acknowledgedAt: true },
        },
      },
    });

    const data = notices.map((n) => ({
      id: n.id,
      title: n.title,
      content: n.content,
      isPinned: n.isPinned,
      expiresAt: n.expiresAt,
      createdAt: n.createdAt,
      acknowledgedByMe: n.acknowledgements.length > 0,
      acknowledgedAt: n.acknowledgements[0]?.acknowledgedAt ?? null,
    }));

    return res.status(200).json({
      success: true,
      message: "Notices fetched successfully",
      data,
    });
  } catch (error) {
    console.error("List notices error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notices",
    });
  }
};

export const createNotice = async (req: Request, res: Response) => {
  try {
    const { title, content, isPublished, isPinned, expiresAt } = req.body;

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "title is required",
      });
    }

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "content is required",
      });
    }

    let parsedExpiresAt: Date | null = null;
    if (expiresAt) {
      parsedExpiresAt = new Date(expiresAt);
      if (Number.isNaN(parsedExpiresAt.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid expiresAt date",
        });
      }
    }

    const notice = await prisma.notice.create({
      data: {
        createdByUserId: req.user!.userId,
        title: title.trim(),
        content: content.trim(),
        isPublished: Boolean(isPublished),
        isPinned: Boolean(isPinned),
        expiresAt: parsedExpiresAt,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Notice created successfully",
      data: notice,
    });
  } catch (error) {
    console.error("Create notice error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create notice",
    });
  }
};

export const updateNotice = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { title, content, isPublished, isPinned, isArchived, expiresAt } =
      req.body;

    const existing = await prisma.notice.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Notice not found",
      });
    }

    let parsedExpiresAt: Date | null | undefined = undefined;
    if (expiresAt !== undefined) {
      if (expiresAt === null || expiresAt === "") {
        parsedExpiresAt = null;
      } else {
        parsedExpiresAt = new Date(expiresAt);
        if (Number.isNaN(parsedExpiresAt.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid expiresAt date",
          });
        }
      }
    }

    const updated = await prisma.notice.update({
      where: { id },
      data: {
        ...(typeof title === "string" && title.trim()
          ? { title: title.trim() }
          : {}),
        ...(typeof content === "string" && content.trim()
          ? { content: content.trim() }
          : {}),
        ...(typeof isPublished === "boolean" ? { isPublished } : {}),
        ...(typeof isPinned === "boolean" ? { isPinned } : {}),
        ...(typeof isArchived === "boolean" ? { isArchived } : {}),
        ...(parsedExpiresAt !== undefined ? { expiresAt: parsedExpiresAt } : {}),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Notice updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Update notice error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update notice",
    });
  }
};

export const acknowledgeNotice = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Only tenants can acknowledge notices",
      });
    }

    const id = req.params.id as string;
    const now = new Date();
    const notice = await prisma.notice.findFirst({
      where: {
        id,
        isPublished: true,
        isArchived: false,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: { id: true },
    });

    if (!notice) {
      return res.status(404).json({
        success: false,
        message: "Notice not found",
      });
    }

    const ack = await prisma.noticeAcknowledgement.upsert({
      where: {
        noticeId_userId: {
          noticeId: id,
          userId: req.user.userId,
        },
      },
      create: {
        noticeId: id,
        userId: req.user.userId,
      },
      update: {},
    });

    return res.status(200).json({
      success: true,
      message: "Notice acknowledged",
      data: ack,
    });
  } catch (error) {
    console.error("Acknowledge notice error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to acknowledge notice",
    });
  }
};
