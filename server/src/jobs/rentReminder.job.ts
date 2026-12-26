import prisma from "../config/prisma";
import { sendExtremeOverdueEmail } from "../config/mailer";

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

const startOfUtcDay = (date: Date): number =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

const ensureNotificationOnce = async (
  userId: string,
  title: string,
  message: string,
  dedupeTag: string
) => {
  const existing = await prisma.notification.findFirst({
    where: {
      userId,
      type: "RENT_DUE",
      message: { contains: `[${dedupeTag}]` },
    },
    select: { id: true },
  });

  if (existing) return;

  await prisma.notification.create({
    data: {
      userId,
      type: "RENT_DUE",
      title,
      message: `${message} [${dedupeTag}]`,
    },
  });
};

export const runRentReminderCheck = async (): Promise<void> => {
  try {
    const todayMs = startOfUtcDay(new Date());

    const bills = await prisma.monthlyBill.findMany({
      where: {
        status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] },
        tenancy: { status: "ACTIVE" },
      },
      include: {
        tenancy: {
          select: {
            tenantUserId: true,
            tenant: { select: { name: true, email: true } },
            room: { select: { roomNumber: true } },
          },
        },
      },
    });

    const admins = await prisma.user.findMany({
      where: { role: "ADMIN", status: "ACTIVE" },
      select: { id: true },
    });

    for (const bill of bills) {
      const outstanding = Math.max(
        0,
        Number(bill.totalAmount) - Number(bill.amountPaid)
      );
      if (outstanding <= 0) continue;

      const dueMs = startOfUtcDay(bill.dueDate);
      const diffDays = Math.round((dueMs - todayMs) / (24 * 60 * 60 * 1000));

      if (diffDays >= 1 && diffDays <= 3) {
        await ensureNotificationOnce(
          bill.tenancy.tenantUserId,
          "Upcoming Rent Due",
          `Rent of ₹${outstanding} for ${bill.billingMonth} is due in ${diffDays} day(s).`,
          `${bill.id}:UPCOMING`
        );
      } else if (diffDays === 0) {
        await ensureNotificationOnce(
          bill.tenancy.tenantUserId,
          "Rent Due Today",
          `Your rent of ₹${outstanding} for ${bill.billingMonth} is due today.`,
          `${bill.id}:DUE`
        );
      } else if (diffDays < 0) {
        await ensureNotificationOnce(
          bill.tenancy.tenantUserId,
          "Rent Overdue",
          `Your rent of ₹${outstanding} for ${bill.billingMonth} is overdue.`,
          `${bill.id}:OVERDUE`
        );

        if (diffDays < -2) {
          for (const admin of admins) {
            await ensureNotificationOnce(
              admin.id,
              "Overdue Tenant Alert",
              `${bill.tenancy.tenant.name} (Room ${bill.tenancy.room.roomNumber}) has ₹${outstanding} unpaid for ${bill.billingMonth} (>2 days past due).`,
              `${bill.id}:ADMIN_OVERDUE_2D`
            );
          }
        }

        if (
          diffDays <= -7 &&
          !bill.extremeOverdueEmailSentAt &&
          bill.tenancy.tenant.email
        ) {
          const freshBill = await prisma.monthlyBill.findUnique({
            where: { id: bill.id },
            select: {
              totalAmount: true,
              amountPaid: true,
              status: true,
              extremeOverdueEmailSentAt: true,
            },
          });

          const freshOutstanding = freshBill
            ? Math.max(
                0,
                Number(freshBill.totalAmount) - Number(freshBill.amountPaid)
              )
            : 0;

          if (
            freshBill &&
            freshBill.status !== "PAID" &&
            freshOutstanding > 0 &&
            !freshBill.extremeOverdueEmailSentAt
          ) {
            try {
              await sendExtremeOverdueEmail(
                bill.tenancy.tenant.email,
                bill.tenancy.tenant.name,
                bill.billingMonth,
                freshOutstanding,
                bill.dueDate
              );

              await prisma.monthlyBill.update({
                where: { id: bill.id },
                data: { extremeOverdueEmailSentAt: new Date() },
              });
            } catch (mailError) {
              console.error(
                `Failed to send extreme-overdue email for bill ${bill.id}:`,
                mailError
              );
            }
          }
        }
      }
    }
  } catch (error) {
    console.error("Rent reminder check error:", error);
  }
};

export const startRentReminderScheduler = (): void => {
  void runRentReminderCheck();
  const timer = setInterval(() => {
    void runRentReminderCheck();
  }, SIX_HOURS_MS);
  timer.unref();
};
