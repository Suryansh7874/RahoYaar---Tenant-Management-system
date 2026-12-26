CREATE UNIQUE INDEX "PaymentRequest_one_pending_per_monthly_bill"
ON "PaymentRequest" ("monthlyBillId")
WHERE "status" = 'PENDING' AND "monthlyBillId" IS NOT NULL;
