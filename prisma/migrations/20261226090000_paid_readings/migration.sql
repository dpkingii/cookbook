-- CreateTable
CREATE TABLE "paid_readings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "paid_readings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "paid_readings_created_at_idx" ON "paid_readings"("created_at");

-- AddForeignKey
ALTER TABLE "paid_readings" ADD CONSTRAINT "paid_readings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
