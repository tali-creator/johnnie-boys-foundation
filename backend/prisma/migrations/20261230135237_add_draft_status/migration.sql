-- AlterEnum
ALTER TYPE "InitiativeStatus" ADD VALUE 'DRAFT';

-- AlterTable
ALTER TABLE "Initiative" ALTER COLUMN "status" SET DEFAULT 'DRAFT';
