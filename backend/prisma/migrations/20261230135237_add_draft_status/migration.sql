-- AlterEnum - Add DRAFT value (must be in separate transaction)
ALTER TYPE "InitiativeStatus" ADD VALUE IF NOT EXISTS 'DRAFT';
