-- AlterTable
ALTER TABLE "PaymentRequest" ADD COLUMN     "monthlyBillId" TEXT;

-- CreateTable
CREATE TABLE "MonthlyBill" (
    "id" TEXT NOT NULL,
    "tenancyId" TEXT NOT NULL,
    "billingMonth" VARCHAR(7) NOT NULL,
    "rentAmount" DECIMAL(10,2) NOT NULL,
    "meterReading" DECIMAL(12,2),
    "electricityAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(10,2) NOT NULL,
    "amountPaid" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'UNPAID',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyBill_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MonthlyBill_tenancyId_idx" ON "MonthlyBill"("tenancyId");

-- CreateIndex
CREATE INDEX "MonthlyBill_status_idx" ON "MonthlyBill"("status");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyBill_tenancyId_billingMonth_key" ON "MonthlyBill"("tenancyId", "billingMonth");

-- AddForeignKey
ALTER TABLE "PaymentRequest" ADD CONSTRAINT "PaymentRequest_monthlyBillId_fkey" FOREIGN KEY ("monthlyBillId") REFERENCES "MonthlyBill"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyBill" ADD CONSTRAINT "MonthlyBill_tenancyId_fkey" FOREIGN KEY ("tenancyId") REFERENCES "Tenancy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
