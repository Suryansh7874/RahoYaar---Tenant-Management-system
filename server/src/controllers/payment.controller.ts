import { Request, Response } from "express";
import prisma from "../config/prisma";
import { PaymentMode, PaymentRequestStatus } from "../generated/prisma/enums";

const VALID_PAYMENT_MODES: PaymentMode[] = [
  "UPI",
  "CASH",
  "BANK_TRANSFER",
  "OTHER",
];

const VALID_REQUEST_STATUSES: PaymentRequestStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
];

const BILLING_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const calculateDueDate = (billingMonth: string, rentDueDay: number): Date => {
  const [yearStr, monthStr] = billingMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clampedDay = Math.min(Math.max(rentDueDay, 1), daysInMonth);
  return new Date(Date.UTC(year, month - 1, clampedDay));
};

class ApprovalError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const getTenantBillingSummary = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const tenancy = await prisma.tenancy.findFirst({
      where: {
        tenantUserId: req.user.userId,
        status: "ACTIVE",
      },
      include: {
        room: {
          select: {
            id: true,
            roomNumber: true,
          },
        },
      },
    });

    if (!tenancy) {
      return res.status(200).json({
        success: true,
        message: "No active tenancy found",
        data: {
          tenancy: null,
          currentMonth: new Date().toISOString().slice(0, 7),
          monthlyBill: null,
        },
      });
    }

    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyBill = await prisma.monthlyBill.findUnique({
      where: {
        tenancyId_billingMonth: {
          tenancyId: tenancy.id,
          billingMonth: currentMonth,
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Billing summary fetched successfully",
      data: {
        tenancy: {
          id: tenancy.id,
          monthlyRent: tenancy.monthlyRent,
          rentDueDay: tenancy.rentDueDay,
          room: tenancy.room,
        },
        currentMonth,
        monthlyBill,
      },
    });
  } catch (error) {
    console.error("Get tenant billing summary error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch billing summary",
    });
  }
};

export const submitPaymentRequest = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const {
      tenancyId,
      amount,
      paymentDate,
      paymentMode,
      utrNumber,
      utr,
      remarks,
      billingMonth,
      meterReading,
      electricityAmount,
    } = req.body;

    if (typeof tenancyId !== "string" || !tenancyId.trim()) {
      return res.status(400).json({
        success: false,
        message: "tenancyId is required",
      });
    }

    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "amount must be a positive number",
      });
    }

    if (!paymentDate || typeof paymentDate !== "string") {
      return res.status(400).json({
        success: false,
        message: "Valid paymentDate is required",
      });
    }

    const parsedPaymentDate = new Date(paymentDate);
    if (Number.isNaN(parsedPaymentDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid paymentDate",
      });
    }

    if (!VALID_PAYMENT_MODES.includes(paymentMode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid paymentMode",
      });
    }

    const resolvedMonth =
      typeof billingMonth === "string" && billingMonth.trim()
        ? billingMonth.trim()
        : new Date().toISOString().slice(0, 7);

    if (!BILLING_MONTH_REGEX.test(resolvedMonth)) {
      return res.status(400).json({
        success: false,
        message: "billingMonth must be in YYYY-MM format",
      });
    }

    const parsedElectricity =
      electricityAmount !== undefined && electricityAmount !== null
        ? Number(electricityAmount)
        : 0;
    if (!Number.isFinite(parsedElectricity) || parsedElectricity < 0) {
      return res.status(400).json({
        success: false,
        message: "electricityAmount must be a non-negative number",
      });
    }

    let parsedMeterReading: number | null = null;
    if (meterReading !== undefined && meterReading !== null) {
      parsedMeterReading = Number(meterReading);
      if (!Number.isFinite(parsedMeterReading) || parsedMeterReading < 0) {
        return res.status(400).json({
          success: false,
          message: "meterReading must be a non-negative number",
        });
      }
    }

    const resolvedUtr = utrNumber ?? utr;
    if (
      resolvedUtr !== undefined &&
      resolvedUtr !== null &&
      typeof resolvedUtr !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "utrNumber must be a string",
      });
    }

    if (
      remarks !== undefined &&
      remarks !== null &&
      typeof remarks !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "remarks must be a string",
      });
    }

    const paymentRequest = await prisma.$transaction(async (tx) => {
      const tenancy = await tx.tenancy.findUnique({
        where: { id: tenancyId.trim() },
        select: {
          id: true,
          tenantUserId: true,
          status: true,
          monthlyRent: true,
          rentDueDay: true,
        },
      });

      if (!tenancy || tenancy.tenantUserId !== req.user!.userId) {
        throw new ApprovalError(404, "Tenancy not found");
      }

      if (tenancy.status !== "ACTIVE") {
        throw new ApprovalError(
          400,
          "Payments can only be submitted for ACTIVE tenancies"
        );
      }

      let monthlyBill = await tx.monthlyBill.findUnique({
        where: {
          tenancyId_billingMonth: {
            tenancyId: tenancy.id,
            billingMonth: resolvedMonth,
          },
        },
      });

      if (!monthlyBill) {
        const rentAmount = Number(tenancy.monthlyRent);
        const totalAmount = rentAmount + parsedElectricity;
        monthlyBill = await tx.monthlyBill.create({
          data: {
            tenancyId: tenancy.id,
            billingMonth: resolvedMonth,
            rentAmount,
            meterReading: parsedMeterReading,
            electricityAmount: parsedElectricity,
            totalAmount,
            amountPaid: 0,
            dueDate: calculateDueDate(resolvedMonth, tenancy.rentDueDay),
            status: "UNPAID",
          },
        });
      }

      const remainingBalance =
        Number(monthlyBill.totalAmount) - Number(monthlyBill.amountPaid);

      if (Math.round(amount * 100) > Math.round(remainingBalance * 100)) {
        throw new ApprovalError(
          400,
          `Payment amount exceeds remaining balance (₹${remainingBalance})`
        );
      }

      const existingPending = await tx.paymentRequest.findFirst({
        where: {
          monthlyBillId: monthlyBill.id,
          status: "PENDING",
        },
        select: { id: true },
      });

      if (existingPending) {
        throw new ApprovalError(
          409,
          "A pending payment request already exists for this monthly bill"
        );
      }

      const createdRequest = await tx.paymentRequest.create({
        data: {
          tenancyId: tenancy.id,
          monthlyBillId: monthlyBill.id,
          amount,
          paymentDate: parsedPaymentDate,
          paymentMode,
          utrNumber:
            typeof resolvedUtr === "string" && resolvedUtr.trim()
              ? resolvedUtr.trim()
              : null,
          remarks:
            typeof remarks === "string" && remarks.trim()
              ? remarks.trim()
              : null,
          status: "PENDING",
        },
        include: {
          monthlyBill: true,
        },
      });

      const admins = await tx.user.findMany({
        where: { role: "ADMIN", status: "ACTIVE" },
        select: { id: true },
      });

      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: "PAYMENT_SUBMITTED",
            title: "New Payment Request",
            message: `Payment request of ₹${amount} submitted for ${resolvedMonth} (Request ID: ${createdRequest.id.slice(0, 8)}).`,
          })),
        });
      }

      return createdRequest;
    });

    return res.status(201).json({
      success: true,
      message: "Payment request submitted successfully",
      data: paymentRequest,
    });
  } catch (error: unknown) {
    if (error instanceof ApprovalError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message:
          "A pending payment request already exists for this monthly bill",
      });
    }

    console.error("Submit payment request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit payment request",
    });
  }
};

export const getTenantPayments = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const requests = await prisma.paymentRequest.findMany({
      where: {
        tenancy: {
          tenantUserId: req.user.userId,
        },
      },
      orderBy: { createdAt: "desc" },
      include: {
        tenancy: {
          select: {
            id: true,
            room: {
              select: {
                id: true,
                roomNumber: true,
              },
            },
          },
        },
        monthlyBill: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Payment requests fetched successfully",
      data: requests,
    });
  } catch (error) {
    console.error("Get tenant payments error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment requests",
    });
  }
};

export const getAdminPayments = async (req: Request, res: Response) => {
  try {
    const statusParam = req.query.status;
    let statusFilter: PaymentRequestStatus | undefined;

    if (statusParam !== undefined) {
      if (
        typeof statusParam !== "string" ||
        !VALID_REQUEST_STATUSES.includes(statusParam as PaymentRequestStatus)
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid status filter. Must be PENDING, APPROVED, or REJECTED",
        });
      }
      statusFilter = statusParam as PaymentRequestStatus;
    }

    const requests = await prisma.paymentRequest.findMany({
      where: statusFilter ? { status: statusFilter } : undefined,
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
        monthlyBill: true,
        payments: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Payment requests fetched successfully",
      data: requests,
    });
  } catch (error) {
    console.error("Get admin payments error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment requests",
    });
  }
};

export const approvePaymentRequest = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;

    const result = await prisma.$transaction(async (tx) => {
      const claimed = await tx.paymentRequest.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: "APPROVED",
          reviewedAt: new Date(),
          reviewedBy: req.user!.userId,
        },
      });

      if (claimed.count === 0) {
        const existing = await tx.paymentRequest.findUnique({
          where: { id },
          select: { id: true, status: true },
        });
        if (!existing) {
          throw new ApprovalError(404, "Payment request not found");
        }
        throw new ApprovalError(
          409,
          `Payment request is already ${existing.status}`
        );
      }

      const paymentRequest = await tx.paymentRequest.findUnique({
        where: { id },
        include: {
          tenancy: {
            select: {
              tenantUserId: true,
            },
          },
        },
      });

      if (!paymentRequest) {
        throw new ApprovalError(404, "Payment request not found");
      }

      if (paymentRequest.monthlyBillId) {
        const bill = await tx.monthlyBill.findUnique({
          where: { id: paymentRequest.monthlyBillId },
        });

        if (!bill) {
          throw new ApprovalError(404, "Associated monthly bill not found");
        }

        const totalAmount = Number(bill.totalAmount);
        const currentPaid = Number(bill.amountPaid);
        const remaining = totalAmount - currentPaid;
        const reqAmount = Number(paymentRequest.amount);

        if (Math.round(reqAmount * 100) > Math.round(remaining * 100)) {
          throw new ApprovalError(
            400,
            "Payment amount exceeds remaining monthly bill balance"
          );
        }

        const newAmountPaid = currentPaid + reqAmount;
        const newStatus =
          Math.round(newAmountPaid * 100) >= Math.round(totalAmount * 100)
            ? "PAID"
            : "PARTIALLY_PAID";

        await tx.monthlyBill.update({
          where: { id: bill.id },
          data: {
            amountPaid: newAmountPaid,
            status: newStatus,
          },
        });

        const payment = await tx.payment.create({
          data: {
            paymentRequestId: paymentRequest.id,
            amount: reqAmount,
            paymentDate: paymentRequest.paymentDate,
            paymentMode: paymentRequest.paymentMode,
            referenceNumber: paymentRequest.utrNumber,
          },
        });

        await tx.ledgerEntry.create({
          data: {
            tenancyId: paymentRequest.tenancyId,
            paymentId: payment.id,
            entryType: "PAYMENT_CREDIT",
            debit: 0,
            credit: reqAmount,
            description: `Payment approved for ${bill.billingMonth}`,
          },
        });

        await tx.notification.create({
          data: {
            userId: paymentRequest.tenancy.tenantUserId,
            type: "PAYMENT_APPROVED",
            title: "Payment Approved",
            message: `Your payment of ₹${paymentRequest.amount} for ${bill.billingMonth} has been approved.`,
          },
        });

        return { paymentRequest, payments: [payment] };
      }

      // Legacy RentInvoice allocation
      const invoices = await tx.rentInvoice.findMany({
        where: {
          tenancyId: paymentRequest.tenancyId,
          status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] },
        },
        orderBy: { dueDate: "asc" },
      });

      if (invoices.length === 0) {
        throw new ApprovalError(
          400,
          "No unpaid or partially paid invoices found for this tenancy"
        );
      }

      let remainingAmount = Number(paymentRequest.amount);
      const createdPayments: unknown[] = [];

      for (let i = 0; i < invoices.length && remainingAmount > 0; i++) {
        const invoice = invoices[i];
        const rentAmount = Number(invoice.rentAmount);
        const currentPaid = Number(invoice.amountPaid);
        const outstanding = rentAmount - currentPaid;

        if (outstanding <= 0) {
          continue;
        }

        const allocated = Math.min(remainingAmount, outstanding);
        const newAmountPaid = currentPaid + allocated;
        const newStatus = newAmountPaid >= rentAmount ? "PAID" : "PARTIALLY_PAID";

        await tx.rentInvoice.update({
          where: { id: invoice.id },
          data: {
            amountPaid: newAmountPaid,
            status: newStatus,
          },
        });

        const payment = await tx.payment.create({
          data: {
            invoiceId: invoice.id,
            paymentRequestId: paymentRequest.id,
            amount: allocated,
            paymentDate: paymentRequest.paymentDate,
            paymentMode: paymentRequest.paymentMode,
            referenceNumber: paymentRequest.utrNumber,
          },
        });

        await tx.ledgerEntry.create({
          data: {
            tenancyId: paymentRequest.tenancyId,
            paymentId: payment.id,
            entryType: "PAYMENT_CREDIT",
            debit: 0,
            credit: allocated,
            description: `Payment approved for ${invoice.billingMonth}`,
          },
        });

        createdPayments.push(payment);
        remainingAmount -= allocated;
      }

      if (Math.round(remainingAmount * 100) > 0) {
        throw new ApprovalError(
          400,
          "Payment amount exceeds total outstanding invoice balance"
        );
      }

      await tx.notification.create({
        data: {
          userId: paymentRequest.tenancy.tenantUserId,
          type: "PAYMENT_APPROVED",
          title: "Payment Approved",
          message: `Your payment of ₹${paymentRequest.amount} has been approved.`,
        },
      });

      return { paymentRequest, payments: createdPayments };
    });

    return res.status(200).json({
      success: true,
      message: "Payment request approved successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof ApprovalError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Approve payment request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to approve payment request",
    });
  }
};

export const rejectPaymentRequest = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { rejectionReason } = req.body;

    if (typeof rejectionReason !== "string" || !rejectionReason.trim()) {
      return res.status(400).json({
        success: false,
        message: "rejectionReason is required",
      });
    }

    const updatedRequest = await prisma.$transaction(async (tx) => {
      const claimed = await tx.paymentRequest.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: "REJECTED",
          reviewedAt: new Date(),
          reviewedBy: req.user!.userId,
          rejectionReason: rejectionReason.trim(),
        },
      });

      if (claimed.count === 0) {
        const existing = await tx.paymentRequest.findUnique({
          where: { id },
          select: { id: true, status: true },
        });
        if (!existing) {
          throw new ApprovalError(404, "Payment request not found");
        }
        throw new ApprovalError(
          409,
          `Payment request is already ${existing.status}`
        );
      }

      const rejected = await tx.paymentRequest.findUniqueOrThrow({
        where: { id },
        include: {
          tenancy: {
            select: { tenantUserId: true },
          },
        },
      });

      await tx.notification.create({
        data: {
          userId: rejected.tenancy.tenantUserId,
          type: "PAYMENT_REJECTED",
          title: "Payment Rejected",
          message: `Your payment of ₹${rejected.amount} was rejected. Reason: ${rejectionReason.trim()}`,
        },
      });

      return rejected;
    });

    return res.status(200).json({
      success: true,
      message: "Payment request rejected successfully",
      data: updatedRequest,
    });
  } catch (error) {
    if (error instanceof ApprovalError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Reject payment request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reject payment request",
    });
  }
};
