export interface ReceiptData {
  receiptNumber: string;
  tenantName: string;
  roomNumber: string;
  billingMonth?: string | null;
  paymentDate: string;
  monthlyRent?: string | null;
  electricityAmount?: string | null;
  meterReading?: string | null;
  totalBill?: string | null;
  amountPaidTotal?: string | null;
  currentPayment: string;
  paymentMode: string;
  utrNumber?: string | null;
  status: string;
}

const escapePdfText = (text: string): string =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, "");

export function downloadPaymentReceiptPdf(data: ReceiptData): void {
  const lines: string[] = [
    "RahoYaar - Payment Receipt",
    "------------------------------------------------------------",
    `Receipt Number : ${data.receiptNumber}`,
    `Status         : ${data.status}`,
    `Tenant Name    : ${data.tenantName}`,
    `Room Number    : Room ${data.roomNumber}`,
    `Payment Date   : ${new Date(data.paymentDate).toLocaleDateString()}`,
    `Payment Mode   : ${data.paymentMode}`,
    `UTR / Ref No   : ${data.utrNumber || "N/A"}`,
    "------------------------------------------------------------",
  ];

  if (data.billingMonth) {
    const rent = Number(data.monthlyRent ?? 0);
    const elec = Number(data.electricityAmount ?? 0);
    const total = Number(data.totalBill ?? rent + elec);
    const totalPaid = Number(data.amountPaidTotal ?? data.currentPayment);
    const current = Number(data.currentPayment);
    const previouslyPaid = Math.max(0, totalPaid - current);
    const remaining = Math.max(0, total - totalPaid);

    lines.push(
      `Billing Month  : ${data.billingMonth}`,
      `Monthly Rent   : INR ${rent.toFixed(2)}`,
      `Meter Reading  : ${data.meterReading || "N/A"}`,
      `Electricity    : INR ${elec.toFixed(2)}`,
      `Total Bill     : INR ${total.toFixed(2)}`,
      `Previously Paid: INR ${previouslyPaid.toFixed(2)}`,
      `Current Payment: INR ${current.toFixed(2)}`,
      `Remaining Bal  : INR ${remaining.toFixed(2)}`
    );
  } else {
    lines.push(
      `Current Payment: INR ${Number(data.currentPayment).toFixed(2)}`
    );
  }

  lines.push("------------------------------------------------------------");

  const contentLines = [
    "BT",
    "/F1 11 Tf",
    "50 760 Td",
    "16 TL",
    ...lines.map((line, i) =>
      i === 0
        ? `(${escapePdfText(line)}) Tj`
        : `T* (${escapePdfText(line)}) Tj`
    ),
    "ET",
  ].join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${contentLines.length} >>\nstream\n${contentLines}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `RahoYaar-Receipt-${data.receiptNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
