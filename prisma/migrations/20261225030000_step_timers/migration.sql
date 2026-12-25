-- AlterTable
ALTER TABLE "recipe_steps" ADD COLUMN     "title" TEXT;

-- CreateTable
CREATE TABLE "step_timers" (
    "id" UUID NOT NULL,
    "step_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "seconds" INTEGER NOT NULL,
    "mode" "timer_mode" NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "step_timers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "step_timers_step_id_position_idx" ON "step_timers"("step_id", "position");

-- AddForeignKey
ALTER TABLE "step_timers" ADD CONSTRAINT "step_timers_step_id_fkey" FOREIGN KEY ("step_id") REFERENCES "recipe_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Copy the one timer each step could hold. The old columns stay, because the previous version still reads and writes them.
INSERT INTO "step_timers" ("id", "step_id", "position", "seconds", "mode", "label")
SELECT gen_random_uuid(), "id", 0, "timer_seconds", "timer_mode", COALESCE("timer_label", '')
FROM "recipe_steps"
WHERE "timer_seconds" IS NOT NULL AND "timer_mode" IS NOT NULL;
