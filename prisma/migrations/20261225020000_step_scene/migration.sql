-- AlterTable
ALTER TABLE "recipe_steps" ADD COLUMN     "contents" UUID[],
ADD COLUMN     "vessel" TEXT;
