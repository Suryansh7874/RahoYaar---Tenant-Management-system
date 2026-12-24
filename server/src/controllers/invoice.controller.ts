import { Request, Response } from "express";
import prisma from "../config/prisma";

const BILLING_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const parsePagination = (req: Request) => {
  const rawPage = Number(req.query.page ?? 1);
  const rawLimit = Number(req.query.limit ?? 20);

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;

  return { page, limit, skip: (page - 1) * limit };
};

const calculateDueDate = (billingMonth: string, rentDueDay: number): Date => {
  const [yearStr, monthStr] = billingMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr); // 1-12
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clampedDay = Math.min(Math.max(rentDueDay, 1), daysInMonth);
  return new Date(Date.UTC(year, month - 1, clampedDay));
};

export const generateInvoice = async (req: Request, res: Response) => {
  try {
    const { tenancyId, billingMonth } = req.body;

    if (typeof tenancyId !== "string" || !tenancyId.trim()) {
      return res.status(400).json({
        success: false,
        message: "tenancyId is required",
      });
    }

    if (
      typeof billingMonth !== "string" ||
      !BILLING_MONTH_REGEX.test(billingMonth.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "billingMonth must be in YYYY-MM format",
      });
    }

    const trimmedMonth = billingMonth.trim();

    const tenancy = await prisma.tenancy.findUnique({
      where: { id: tenancyId.trim() },
      select: {
        id: true,
        tenantUserId: true,
        status: true,
        monthlyRent: true,
        rentDueDay: true,
      },
    });

    if (!tenancy) {
      return res.status(404).json({
        success: false,
        message: "Tenancy not found",
      });
    }

    if (tenancy.status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "Invoices can only be generated for ACTIVE tenancies",
      });
    }

    const dueDate = calculateDueDate(trimmedMonth, tenancy.rentDueDay);

    const invoice = await prisma.$transaction(async (tx) => {
      const createdInvoice = await tx.rentInvoice.create({
        data: {
          tenancyId: tenancy.id,
          billingMonth: trimmedMonth,
          rentAmount: tenancy.monthlyRent,
          dueDate,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          tenancyId: tenancy.id,
          entryType: "RENT_DEBIT",
          debit: tenancy.monthlyRent,
          credit: 0,
          description: `Rent for ${trimmedMonth}`,
        },
      });

      await tx.notification.create({
        data: {
          userId: tenancy.tenantUserId,
          type: "RENT_DUE",
          title: "Rent Invoice Generated",
          message: `Rent invoice of ₹${tenancy.monthlyRent} for ${trimmedMonth} has been generated.`,
        },
      });

      return createdInvoice;
    });

    return res.status(201).json({
      success: true,
      message: "Rent invoice generated successfully",
      data: invoice,
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message:
          "An invoice already exists for this tenancy and billing month",
      });
    }

    console.error("Generate invoice error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate rent invoice",
    });
  }
};

export const getAdminInvoices = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = parsePagination(req);

    const [invoices, total] = await Promise.all([
      prisma.rentInvoice.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          tenancy: {
            select: {
              id: true,
              status: true,
              tenant: {
                select: {
                  id: true,
                  name: true,
                  phone: true,
                  email: true,
                },
              },
              room: {
                select: {
                  id: true,
                  roomNumber: true,
                },
              },
            },
          },
          payments: {
            orderBy: { paymentDate: "desc" },
          },
        },
      }),
      prisma.rentInvoice.count(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Invoices fetched successfully",
      data: invoices,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get admin invoices error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch invoices",
    });
  }
};

export const getTenantInvoices = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const { page, limit, skip } = parsePagination(req);
    const where = {
      tenancy: {
        tenantUserId: req.user.userId,
      },
    };

    const [invoices, total] = await Promise.all([
      prisma.rentInvoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          tenancy: {
            select: {
              id: true,
              status: true,
              room: {
                select: {
                  id: true,
                  roomNumber: true,
                },
              },
            },
          },
          payments: {
            orderBy: { paymentDate: "desc" },
          },
        },
      }),
      prisma.rentInvoice.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Tenant invoices fetched successfully",
      data: invoices,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get tenant invoices error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch tenant invoices",
    });
  }
};

export const getTenantLedger = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const { page, limit, skip } = parsePagination(req);

    const entries = await prisma.ledgerEntry.findMany({
      where: {
        tenancy: {
          tenantUserId: req.user.userId,
        },
      },
      orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        tenancyId: true,
        paymentId: true,
        entryType: true,
        debit: true,
        credit: true,
        description: true,
        entryDate: true,
        createdAt: true,
      },
    });

    let runningBalance = 0;
    const entriesWithBalance = entries.map((entry) => {
      const debit = Number(entry.debit);
      const credit = Number(entry.credit);
      runningBalance += debit - credit;
      return {
        ...entry,
        debit,
        credit,
        runningBalance,
      };
    });

    const total = entriesWithBalance.length;
    const paginatedEntries = entriesWithBalance.slice(skip, skip + limit);

    return res.status(200).json({
      success: true,
      message: "Tenant ledger fetched successfully",
      data: {
        currentBalance: runningBalance,
        entries: paginatedEntries,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get tenant ledger error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch tenant ledger",
    });
  }
};
