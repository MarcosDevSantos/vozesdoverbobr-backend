/*
  Warnings:

  - You are about to drop the column `date` on the `JornadaDeMissas` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `JornadaDeMissas` DROP COLUMN `date`;

-- CreateTable
CREATE TABLE `MissaDate` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `date` DATETIME(3) NOT NULL,
    `jornadaId` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `MissaDate` ADD CONSTRAINT `MissaDate_jornadaId_fkey` FOREIGN KEY (`jornadaId`) REFERENCES `JornadaDeMissas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
