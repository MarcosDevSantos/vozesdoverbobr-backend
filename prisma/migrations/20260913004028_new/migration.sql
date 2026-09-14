/*
  Warnings:

  - Added the required column `name` to the `JornadaDeMissas` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `JornadaDeMissas` ADD COLUMN `name` VARCHAR(191) NOT NULL;
