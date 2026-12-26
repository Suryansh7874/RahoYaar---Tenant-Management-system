import nodemailer from "nodemailer";

export const sendPasswordResetEmail = async (
  to: string,
  resetUrl: string
): Promise<void> => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !user || !pass || !from) {
    throw new Error("SMTP configuration is incomplete");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  await transporter.sendMail({
    from,
    to,
    subject: "RahoYaar Password Reset",
    text: `You requested a password reset. Click the link below to reset your password (valid for 10 minutes):\n\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
    html: `<p>You requested a password reset. Click the link below to reset your password (valid for 10 minutes):</p><p><a href="${resetUrl}">Reset Password</a></p><p>If you did not request this, please ignore this email.</p>`,
  });
};

export const sendExtremeOverdueEmail = async (
  to: string,
  tenantName: string,
  billingMonth: string,
  outstandingAmount: number,
  dueDate: Date
): Promise<void> => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !user || !pass || !from) {
    throw new Error("SMTP configuration is incomplete");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  const dueDateStr = dueDate.toLocaleDateString();

  await transporter.sendMail({
    from,
    to,
    subject: `Urgent: Overdue Rent Notice for ${billingMonth} - RahoYaar`,
    text: `Hello ${tenantName},\n\nYour rent payment of ₹${outstandingAmount} for ${billingMonth} (due on ${dueDateStr}) is now 7 or more days overdue.\n\nPlease clear the outstanding balance at the earliest and submit your payment details in the RahoYaar portal.\n\nRegards,\nRahoYaar Management`,
    html: `<p>Hello ${tenantName},</p><p>Your rent payment of <strong>₹${outstandingAmount}</strong> for <strong>${billingMonth}</strong> (due on ${dueDateStr}) is now <strong>7 or more days overdue</strong>.</p><p>Please clear the outstanding balance at the earliest and submit your payment details in the RahoYaar portal.</p><p>Regards,<br/>RahoYaar Management</p>`,
  });
};
