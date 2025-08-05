-- CreateEnum
CREATE TYPE "public"."Visibility" AS ENUM ('PRIVATE', 'SHARED');

-- CreateTable
CREATE TABLE "public"."Entry" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "visibility" "public"."Visibility" NOT NULL DEFAULT 'PRIVATE',

    CONSTRAINT "Entry_pkey" PRIMARY KEY ("id")
);
