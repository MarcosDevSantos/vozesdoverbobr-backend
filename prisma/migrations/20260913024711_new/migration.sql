/*
  Warnings:

  - A unique constraint covering the columns `[date]` on the table `MissaDate` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `MissaDate_date_key` ON `MissaDate`(`date`);
