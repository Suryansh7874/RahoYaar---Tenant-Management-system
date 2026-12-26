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
