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

export const submitPaymentRequest = async (req: Request, res: Response) => {
  try {
    if (req.user?.role !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access required",
      });
    }

    const { tenancyId, amount, paymentDate, paymentMode, utrNumber, utr, remarks } =
      req.body;

    if (typeof tenancyId !== "string" || !tenancyId.trim()) {
      return res.status(400).json({
        success: false,
        message: "tenancyId is required",
      });
    }

    if (typeof amount !== "number" || amount <= 0) {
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

    const tenancy = await prisma.tenancy.findUnique({
      where: { id: tenancyId.trim() },
      select: {
        id: true,
        tenantUserId: true,
        status: true,
      },
    });

    if (!tenancy || tenancy.tenantUserId !== req.user.userId) {
      return res.status(404).json({
        success: false,
        message: "Tenancy not found",
      });
    }

    if (tenancy.status !== "ACTIVE") {
      return res.status(400).json({
        success: false,
        message: "Payments can only be submitted for ACTIVE tenancies",
      });
    }

    const paymentRequest = await prisma.paymentRequest.create({
      data: {
        tenancyId: tenancy.id,
        amount,
        paymentDate: parsedPaymentDate,
        paymentMode,
        utrNumber:
          typeof resolvedUtr === "string" && resolvedUtr.trim()
            ? resolvedUtr.trim()
            : null,
        remarks:
          typeof remarks === "string" && remarks.trim() ? remarks.trim() : null,
        status: "PENDING",
      },
    });

    return res.status(201).json({
      success: true,
      message: "Payment request submitted successfully",
      data: paymentRequest,
    });
  } catch (error) {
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
          message: "Invalid status filter. Must be PENDING, APPROVED, or REJECTED",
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

class ApprovalError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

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
