-- CreateEnum
CREATE TYPE "public"."TitleStyle" AS ENUM ('CUSTOM_TITLE', 'AUTO_NUMBER', 'CUSTOM_AND_AUTO');

-- AlterTable
ALTER TABLE "public"."Category" ADD COLUMN     "allowDelete" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "allowEdit" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "icon" TEXT,
ADD COLUMN     "showDate" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "titleStyle" "public"."TitleStyle" NOT NULL DEFAULT 'CUSTOM_TITLE';

-- AlterTable
ALTER TABLE "public"."Entry" ADD COLUMN     "number" INTEGER;

