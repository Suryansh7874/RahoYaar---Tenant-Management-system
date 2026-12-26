import crypto from "crypto";
import { Request, Response } from "express";
import prisma from "../config/prisma";
import { ADMIN_ASSETS_BUCKET, getSupabaseAdmin } from "../config/supabase";

export const getDashboardStats = async (_req: Request, res: Response) => {
  try {
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const [
      totalRooms,
      occupiedRooms,
      availableRooms,
      maintenanceRooms,
      activeTenants,
      formerTenants,
      pendingPaymentRequests,
      activeTenancies,
      currentMonthBills,
      unpaidBills,
      unpaidInvoices,
      monthPayments,
      recentPayments,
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
      prisma.tenancy.findMany({
        where: { status: "ACTIVE" },
        select: { monthlyRent: true },
      }),
      prisma.monthlyBill.findMany({
        where: { billingMonth: currentMonth },
        select: { electricityAmount: true },
      }),
      prisma.monthlyBill.findMany({
        where: { status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] } },
        select: {
          totalAmount: true,
          amountPaid: true,
          dueDate: true,
          tenancy: {
            select: {
              tenant: { select: { id: true, name: true } },
              room: { select: { roomNumber: true } },
            },
          },
        },
      }),
      prisma.rentInvoice.findMany({
        where: { status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] } },
        select: {
          rentAmount: true,
          amountPaid: true,
          dueDate: true,
          tenancy: {
            select: {
              tenant: { select: { id: true, name: true } },
              room: { select: { roomNumber: true } },
            },
          },
        },
      }),
      prisma.payment.findMany({
        where: {
          paymentDate: { gte: monthStart, lt: nextMonthStart },
        },
        select: { amount: true },
      }),
      prisma.payment.findMany({
        take: 5,
        orderBy: { paymentDate: "desc" },
        select: {
          id: true,
          amount: true,
          paymentDate: true,
          paymentMode: true,
          paymentRequest: {
            select: {
              tenancy: {
                select: {
                  tenant: { select: { name: true } },
                  room: { select: { roomNumber: true } },
                },
              },
            },
          },
          invoice: {
            select: {
              tenancy: {
                select: {
                  tenant: { select: { name: true } },
                  room: { select: { roomNumber: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    const expectedRentThisMonth = activeTenancies.reduce(
      (sum, t) => sum + Number(t.monthlyRent),
      0
    );
    const electricityThisMonth = currentMonthBills.reduce(
      (sum, b) => sum + Number(b.electricityAmount),
      0
    );
    const collectedThisMonth = monthPayments.reduce(
      (sum, p) => sum + Number(p.amount),
      0
    );

    let totalOutstanding = 0;
    const overdueMap = new Map<
      string,
      { tenantId: string; tenantName: string; roomNumber: string; outstandingAmount: number }
    >();

    for (const bill of unpaidBills) {
      const rem = Math.max(0, Number(bill.totalAmount) - Number(bill.amountPaid));
      totalOutstanding += rem;
      if (rem > 0 && bill.dueDate < now) {
        const key = bill.tenancy.tenant.id;
        const prev = overdueMap.get(key);
        overdueMap.set(key, {
          tenantId: key,
          tenantName: bill.tenancy.tenant.name,
          roomNumber: bill.tenancy.room.roomNumber,
          outstandingAmount: (prev?.outstandingAmount ?? 0) + rem,
        });
      }
    }

    for (const inv of unpaidInvoices) {
      const rem = Math.max(0, Number(inv.rentAmount) - Number(inv.amountPaid));
      totalOutstanding += rem;
      if (rem > 0 && inv.dueDate < now) {
        const key = inv.tenancy.tenant.id;
        const prev = overdueMap.get(key);
        overdueMap.set(key, {
          tenantId: key,
          tenantName: inv.tenancy.tenant.name,
          roomNumber: inv.tenancy.room.roomNumber,
          outstandingAmount: (prev?.outstandingAmount ?? 0) + rem,
        });
      }
    }

    const recentApprovedPayments = recentPayments.map((p) => {
      const tenancy = p.paymentRequest?.tenancy ?? p.invoice?.tenancy;
      return {
        id: p.id,
        tenantName: tenancy?.tenant.name ?? "Tenant",
        roomNumber: tenancy?.room.roomNumber ?? "—",
        amount: Number(p.amount),
        paymentDate: p.paymentDate,
        paymentMode: p.paymentMode,
      };
    });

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
        currentMonth,
        expectedRentThisMonth,
        electricityThisMonth,
        collectedThisMonth,
        totalOutstanding,
        overdueTenants: Array.from(overdueMap.values()),
        recentApprovedPayments,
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

const getSignedQrUrl = async (fileKey: string | null): Promise<string | null> => {
  if (!fileKey) return null;
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.storage
      .from(ADMIN_ASSETS_BUCKET)
      .createSignedUrl(fileKey, 300);
    return data?.signedUrl ?? null;
  } catch {
    return null;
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

    const qrUrl = await getSignedQrUrl(settings.upiQrFileKey);

    return res.status(200).json({
      success: true,
      message: "Admin settings fetched successfully",
      data: { ...settings, qrUrl },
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
    const { payeeName, upiId, contactPhone, contactEmail, paymentInstructions } =
      req.body;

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
      ...(paymentInstructions !== undefined
        ? {
            paymentInstructions:
              typeof paymentInstructions === "string"
                ? paymentInstructions.trim() || null
                : null,
          }
        : {}),
    };

    const settings = existing
      ? await prisma.adminSettings.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.adminSettings.create({ data });

    const qrUrl = await getSignedQrUrl(settings.upiQrFileKey);

    return res.status(200).json({
      success: true,
      message: "Admin settings updated successfully",
      data: { ...settings, qrUrl },
    });
  } catch (error) {
    console.error("Update admin settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update admin settings",
    });
  }
};

const detectImageType = (
  buffer: Buffer
): { mimeType: "image/jpeg" | "image/png"; ext: "jpg" | "png" } | null => {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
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

export const uploadAdminQr = async (req: Request, res: Response) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({
        success: false,
        message: "QR image file is required",
      });
    }

    const detected = detectImageType(req.file.buffer);
    if (!detected) {
      return res.status(400).json({
        success: false,
        message: "QR image must be a valid JPEG or PNG",
      });
    }

    const supabase = getSupabaseAdmin();
    const fileKey = `payment-qr/${crypto.randomUUID()}.${detected.ext}`;

    const { error: uploadError } = await supabase.storage
      .from(ADMIN_ASSETS_BUCKET)
      .upload(fileKey, req.file.buffer, {
        contentType: detected.mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("QR upload error:", uploadError);
      return res.status(502).json({
        success: false,
        message: "Failed to upload QR image to storage",
      });
    }

    const existing = await prisma.adminSettings.findFirst();
    const settings = existing
      ? await prisma.adminSettings.update({
          where: { id: existing.id },
          data: { upiQrFileKey: fileKey },
        })
      : await prisma.adminSettings.create({
          data: { payeeName: "RahoYaar Hostel", upiQrFileKey: fileKey },
        });

    if (existing?.upiQrFileKey) {
      await supabase.storage
        .from(ADMIN_ASSETS_BUCKET)
        .remove([existing.upiQrFileKey]);
    }

    const qrUrl = await getSignedQrUrl(settings.upiQrFileKey);

    return res.status(200).json({
      success: true,
      message: "UPI QR image uploaded successfully",
      data: { ...settings, qrUrl },
    });
  } catch (error) {
    console.error("Upload admin QR error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to upload QR image",
    });
  }
};

export const removeAdminQr = async (_req: Request, res: Response) => {
  try {
    const existing = await prisma.adminSettings.findFirst();
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Admin settings not found",
      });
    }

    if (existing.upiQrFileKey) {
      const supabase = getSupabaseAdmin();
      await supabase.storage
        .from(ADMIN_ASSETS_BUCKET)
        .remove([existing.upiQrFileKey]);
    }

    const settings = await prisma.adminSettings.update({
      where: { id: existing.id },
      data: { upiQrFileKey: null },
    });

    return res.status(200).json({
      success: true,
      message: "UPI QR image removed successfully",
      data: { ...settings, qrUrl: null },
    });
  } catch (error) {
    console.error("Remove admin QR error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove QR image",
    });
  }
};

export const getTenantPaymentSettings = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const settings = await prisma.adminSettings.findFirst();
    const qrUrl = await getSignedQrUrl(settings?.upiQrFileKey ?? null);

    return res.status(200).json({
      success: true,
      message: "Payment settings fetched successfully",
      data: {
        payeeName: settings?.payeeName ?? "RahoYaar Hostel",
        upiId: settings?.upiId ?? null,
        paymentInstructions: settings?.paymentInstructions ?? null,
        qrUrl,
      },
    });
  } catch (error) {
    console.error("Get tenant payment settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment settings",
    });
  }
};

const DEFAULT_HOUSE_RULES = [
  {
    icon: "✨",
    title: "Maintain cleanliness",
    description:
      "Keep your room, shared spaces, and washrooms neat and hygienic at all times.",
    sortOrder: 1,
  },
  {
    icon: "🤝",
    title: "Respect other occupants' privacy",
    description:
      "Be considerate of roommates' personal space, belongings, and study time.",
    sortOrder: 2,
  },
  {
    icon: "🔇",
    title: "Avoid loud noise and disturbances",
    description:
      "Keep music, calls, and conversations at a respectful volume, especially at night.",
    sortOrder: 3,
  },
  {
    icon: "⏰",
    title: "Follow entry/exit timings",
    description:
      "Adhere to hostel gate timings and inform management in advance for late returns.",
    sortOrder: 4,
  },
  {
    icon: "🚭",
    title: "No smoking, alcohol, or illegal substances",
    description:
      "Smoking, alcohol, and any prohibited substances are strictly forbidden on the premises.",
    sortOrder: 5,
  },
  {
    icon: "🪪",
    title: "Guests require prior admin permission",
    description:
      "Visitors are only permitted with prior approval from the hostel administration.",
    sortOrder: 6,
  },
  {
    icon: "💳",
    title: "Pay rent on time",
    description:
      "Clear monthly rent invoices by the due date and submit payment details promptly.",
    sortOrder: 7,
  },
  {
    icon: "💡",
    title: "Avoid unnecessary electricity wastage",
    description:
      "Switch off lights, fans, and appliances when leaving your room.",
    sortOrder: 8,
  },
  {
    icon: "🛠️",
    title: "Report maintenance issues",
    description:
      "Inform the admin promptly about any plumbing, electrical, or fixture issues.",
    sortOrder: 9,
  },
  {
    icon: "🏠",
    title: "Do not damage property",
    description:
      "Take care of furniture, walls, and fittings; damages may incur repair charges.",
    sortOrder: 10,
  },
];

const ensureDefaultHouseRules = async () => {
  const count = await prisma.houseRule.count();
  if (count === 0) {
    await prisma.houseRule.createMany({
      data: DEFAULT_HOUSE_RULES,
    });
  }
};

export const getPublicHouseRules = async (_req: Request, res: Response) => {
  try {
    await ensureDefaultHouseRules();
    const rules = await prisma.houseRule.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return res.status(200).json({
      success: true,
      message: "House rules fetched successfully",
      data: rules,
    });
  } catch (error) {
    console.error("Get public house rules error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch house rules",
    });
  }
};

export const getAdminHouseRules = async (_req: Request, res: Response) => {
  try {
    await ensureDefaultHouseRules();
    const rules = await prisma.houseRule.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return res.status(200).json({
      success: true,
      message: "House rules fetched successfully",
      data: rules,
    });
  } catch (error) {
    console.error("Get admin house rules error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch house rules",
    });
  }
};

export const createHouseRule = async (req: Request, res: Response) => {
  try {
    const { title, description, icon } = req.body;
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Rule title is required",
      });
    }
    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Rule description is required",
      });
    }

    const maxOrder = await prisma.houseRule.aggregate({
      _max: { sortOrder: true },
    });

    const rule = await prisma.houseRule.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        icon: typeof icon === "string" && icon.trim() ? icon.trim() : "📌",
        sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    return res.status(201).json({
      success: true,
      message: "House rule created successfully",
      data: rule,
    });
  } catch (error) {
    console.error("Create house rule error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create house rule",
    });
  }
};

export const updateHouseRule = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { title, description, icon, isActive } = req.body;

    const existing = await prisma.houseRule.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "House rule not found",
      });
    }

    const rule = await prisma.houseRule.update({
      where: { id },
      data: {
        ...(typeof title === "string" && title.trim()
          ? { title: title.trim() }
          : {}),
        ...(typeof description === "string" && description.trim()
          ? { description: description.trim() }
          : {}),
        ...(typeof icon === "string" && icon.trim()
          ? { icon: icon.trim() }
          : {}),
        ...(typeof isActive === "boolean" ? { isActive } : {}),
      },
    });

    return res.status(200).json({
      success: true,
      message: "House rule updated successfully",
      data: rule,
    });
  } catch (error) {
    console.error("Update house rule error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update house rule",
    });
  }
};

export const deleteHouseRule = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.houseRule.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "House rule not found",
      });
    }

    await prisma.houseRule.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "House rule deleted successfully",
    });
  } catch (error) {
    console.error("Delete house rule error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete house rule",
    });
  }
};
