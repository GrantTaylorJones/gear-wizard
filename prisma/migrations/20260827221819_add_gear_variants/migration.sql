-- AlterTable
ALTER TABLE "Gear" ADD COLUMN     "variants" TEXT[] DEFAULT ARRAY[]::TEXT[];
