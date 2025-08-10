/*
  Warnings:

  - You are about to drop the `bets` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "public"."bets";

-- CreateTable
CREATE TABLE "public"."results_bets" (
    "id" SERIAL NOT NULL,
    "result_number" INTEGER NOT NULL,
    "date" TIMESTAMP(6) NOT NULL,
    "image_base64" TEXT,

    CONSTRAINT "results_bets_pkey" PRIMARY KEY ("id")
);
