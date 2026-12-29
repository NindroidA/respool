-- AlterTable
ALTER TABLE "TwoFactor" ADD COLUMN     "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lockedUntil" TIMESTAMP(3),
ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT true;

-- Rows left by a setup that was never confirmed must not count as verified,
-- or that user could not turn two-factor on again.
UPDATE "TwoFactor" SET "verified" = false
FROM "User"
WHERE "User"."id" = "TwoFactor"."userId" AND "User"."twoFactorEnabled" = false;
