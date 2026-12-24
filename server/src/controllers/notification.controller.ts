import { Request, Response } from "express";
import prisma from "../config/prisma";

const parsePagination = (req: Request) => {
  const rawPage = Number(req.query.page ?? 1);
  const rawLimit = Number(req.query.limit ?? 20);

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;

  return { page, limit, skip: (page - 1) * limit };
};

export const getTenantNotifications = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const { page, limit, skip } = parsePagination(req);
    const unreadOnly = req.query.unreadOnly === "true";

    const where = {
      userId: req.user.userId,
      ...(unreadOnly ? { isRead: false } : {}),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId: req.user.userId, isRead: false },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Notifications fetched successfully",
      data: {
        notifications,
        unreadCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get tenant notifications error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
    });
  }
};

export const markNotificationRead = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const id = req.params.id as string;

    const existing = await prisma.notification.findFirst({
      where: { id, userId: req.user.userId },
      select: { id: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: updated,
    });
  } catch (error) {
    console.error("Mark notification read error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to mark notification as read",
    });
  }
};

export const markAllNotificationsRead = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const result = await prisma.notification.updateMany({
      where: { userId: req.user.userId, isRead: false },
      data: { isRead: true },
    });

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      data: { updatedCount: result.count },
    });
  } catch (error) {
    console.error("Mark all notifications read error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to mark notifications as read",
    });
  }
};

export const getAdminNotifications = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = parsePagination(req);
    const unreadOnly = req.query.unreadOnly === "true";

    const where = {
      userId: req.user!.userId,
      ...(unreadOnly ? { isRead: false } : {}),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId: req.user!.userId, isRead: false },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Notifications fetched successfully",
      data: {
        notifications,
        unreadCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get admin notifications error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
    });
  }
};

export const markAdminNotificationRead = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id as string;

    const existing = await prisma.notification.findFirst({
      where: { id, userId: req.user!.userId },
      select: { id: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: updated,
    });
  } catch (error) {
    console.error("Mark admin notification read error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to mark notification as read",
    });
  }
};

export const markAllAdminNotificationsRead = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await prisma.notification.updateMany({
      where: { userId: req.user!.userId, isRead: false },
      data: { isRead: true },
    });

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      data: { updatedCount: result.count },
    });
  } catch (error) {
    console.error("Mark all admin notifications read error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to mark notifications as read",
    });
  }
};
