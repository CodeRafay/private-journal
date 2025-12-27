-- CreateTable
CREATE TABLE IF NOT EXISTS "public"."Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Category_name_key" ON "public"."Category"("name");

-- AlterTable
ALTER TABLE "public"."Entry" ADD COLUMN IF NOT EXISTS "categoryId" TEXT;
ALTER TABLE "public"."Entry" ADD COLUMN IF NOT EXISTS "completed" BOOLEAN NOT NULL DEFAULT false;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "public"."Entry" ADD CONSTRAINT "Entry_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "public"."Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
