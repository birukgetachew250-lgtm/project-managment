/*
  Warnings:

  - You are about to drop the column `pmoDivisionId` on the `Project` table. All the data in the column will be lost.
  - You are about to drop the column `pmoDivisionId` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `Department` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PmoDivision` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_ResponsibleDepartments` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Project" DROP CONSTRAINT "Project_pmoDivisionId_fkey";

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_pmoDivisionId_fkey";

-- DropForeignKey
ALTER TABLE "_ResponsibleDepartments" DROP CONSTRAINT "_ResponsibleDepartments_A_fkey";

-- DropForeignKey
ALTER TABLE "_ResponsibleDepartments" DROP CONSTRAINT "_ResponsibleDepartments_B_fkey";

-- AlterTable
ALTER TABLE "Project" DROP COLUMN "pmoDivisionId";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "pmoDivisionId";

-- DropTable
DROP TABLE "Department";

-- DropTable
DROP TABLE "PmoDivision";

-- DropTable
DROP TABLE "_ResponsibleDepartments";
