
import { google } from "googleapis";

const sendEmail = async (
  to: string,
  subject: string,
  text: string,
  html: string
): Promise<void> => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const gmailUser = process.env.GMAIL_USER;

  if (!clientId || !clientSecret || !refreshToken || !gmailUser) {
    throw new Error("Gmail API configuration is incomplete");
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret
  );

  oauth2Client.setCredentials({
    refresh_token: refreshToken,
  });

  const gmail = google.gmail({
    version: "v1",
    auth: oauth2Client,
  });

  const boundary = `RahoYaar_${Date.now()}`;

  const message = [
    `From: RahoYaar <${gmailUser}>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(text, "utf8").toString("base64"),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(html, "utf8").toString("base64"),
    `--${boundary}--`,
  ].join("\r\n");

  const raw = Buffer.from(message, "utf8").toString("base64url");

  await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw },
  });
};

export const sendPasswordResetEmail = async (
  to: string,
  resetUrl: string
): Promise<void> => {
  await sendEmail(
    to,
    "RahoYaar Password Reset",
    `You requested a password reset. Click the link below to reset your password (valid for 10 minutes):\n\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
    `<p>You requested a password reset. Click the link below to reset your password (valid for 10 minutes):</p><p><a href="${resetUrl}">Reset Password</a></p><p>If you did not request this, please ignore this email.</p>`
  );
};

export const sendExtremeOverdueEmail = async (
  to: string,
  tenantName: string,
  billingMonth: string,
  outstandingAmount: number,
  dueDate: Date
): Promise<void> => {
  const dueDateStr = dueDate.toLocaleDateString();

  await sendEmail(
    to,
    `Urgent: Overdue Rent Notice for ${billingMonth} - RahoYaar`,
    `Hello ${tenantName},\n\nYour rent payment of ₹${outstandingAmount} for ${billingMonth} (due on ${dueDateStr}) is now 7 or more days overdue.\n\nPlease clear the outstanding balance at the earliest and submit your payment details in the RahoYaar portal.\n\nRegards,\nRahoYaar Management`,
    `<p>Hello ${tenantName},</p><p>Your rent payment of <strong>₹${outstandingAmount}</strong> for <strong>${billingMonth}</strong> (due on ${dueDateStr}) is now <strong>7 or more days overdue</strong>.</p><p>Please clear the outstanding balance at the earliest and submit your payment details in the RahoYaar portal.</p><p>Regards,<br/>RahoYaar Management</p>`
  );
};
