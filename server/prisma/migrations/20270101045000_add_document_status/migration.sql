CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
ALTER TABLE "TenantDocument" ADD COLUMN "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "TenantDocument" ADD COLUMN "rejectionReason" TEXT;
