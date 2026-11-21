-- CreateEnum
CREATE TYPE "SportType" AS ENUM ('CYCLING', 'RUNNING', 'SWIMMING', 'TRIATHLON', 'ROWING', 'FOOTBALL', 'HOCKEY', 'RUGBY', 'BASKETBALL', 'HANDBALL', 'VOLLEYBALL', 'TENNIS', 'PADEL', 'HYROX', 'CROSS_TRAINING', 'MARTIAL_ARTS', 'BODYBUILDING', 'POWERLIFTING');

-- CreateEnum
CREATE TYPE "TrainingGoal" AS ENUM ('STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'POWER', 'INJURY_PREVENTION', 'GENERAL_FITNESS');

-- CreateEnum
CREATE TYPE "ExperienceLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "WeightUnit" AS ENUM ('KG', 'LB');

-- CreateEnum
CREATE TYPE "RoutineSource" AS ENUM ('GENERATED', 'CUSTOM');

-- CreateEnum
CREATE TYPE "WorkoutStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SetType" AS ENUM ('WARMUP', 'WORKING', 'DROPSET', 'FAILURE');

-- CreateEnum
CREATE TYPE "PersonalRecordType" AS ENUM ('MAX_WEIGHT', 'ESTIMATED_1RM', 'MAX_SET_VOLUME');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sport_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "primary_sport" "SportType" NOT NULL DEFAULT 'BODYBUILDING',
    "days_per_week" INTEGER NOT NULL DEFAULT 3,
    "session_duration_min" INTEGER NOT NULL DEFAULT 60,
    "goal" "TrainingGoal" NOT NULL DEFAULT 'GENERAL_FITNESS',
    "experience_level" "ExperienceLevel" NOT NULL DEFAULT 'INTERMEDIATE',
    "preferred_unit" "WeightUnit" NOT NULL DEFAULT 'KG',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sport_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercises" (
    "id" UUID NOT NULL,
    "external_id" VARCHAR(64) NOT NULL,
    "source" VARCHAR(32) NOT NULL DEFAULT 'exercisedb',
    "name" VARCHAR(200) NOT NULL,
    "name_es" VARCHAR(200) NOT NULL,
    "body_part" VARCHAR(80) NOT NULL,
    "body_part_es" VARCHAR(80) NOT NULL,
    "target_muscle" VARCHAR(80) NOT NULL,
    "target_muscle_es" VARCHAR(80) NOT NULL,
    "secondary_muscles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "secondary_muscles_es" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "equipment" VARCHAR(80) NOT NULL,
    "equipment_es" VARCHAR(80) NOT NULL,
    "gif_url" TEXT,
    "instructions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "instructions_es" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_compound" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_synced_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercise_sync_logs" (
    "id" UUID NOT NULL,
    "provider" VARCHAR(32) NOT NULL,
    "synced_count" INTEGER NOT NULL,
    "status" VARCHAR(24) NOT NULL,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exercise_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routines" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "split_group_id" UUID,
    "split_name" VARCHAR(120),
    "day_number" INTEGER,
    "source" "RoutineSource" NOT NULL DEFAULT 'CUSTOM',
    "sport_context" "SportType",
    "estimated_minutes" INTEGER,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "routines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routine_exercises" (
    "id" UUID NOT NULL,
    "routine_id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "order_index" INTEGER NOT NULL,
    "target_sets" INTEGER NOT NULL DEFAULT 3,
    "min_reps" INTEGER NOT NULL DEFAULT 8,
    "max_reps" INTEGER NOT NULL DEFAULT 12,
    "rest_seconds" INTEGER NOT NULL DEFAULT 90,
    "notes" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "routine_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "routine_id" UUID,
    "title" VARCHAR(160) NOT NULL,
    "status" "WorkoutStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "duration_seconds" INTEGER,
    "total_volume_kg" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workout_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_sets" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "set_number" INTEGER NOT NULL,
    "set_type" "SetType" NOT NULL DEFAULT 'WORKING',
    "input_weight" DECIMAL(6,2) NOT NULL,
    "input_unit" "WeightUnit" NOT NULL DEFAULT 'KG',
    "weight_kg" DECIMAL(6,2) NOT NULL,
    "reps" INTEGER NOT NULL,
    "volume_kg" DECIMAL(9,2) NOT NULL,
    "estimated_1rm_kg" DECIMAL(7,2) NOT NULL,
    "is_personal_record" BOOLEAN NOT NULL DEFAULT false,
    "notes" VARCHAR(400),
    "completed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workout_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_records" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "record_type" "PersonalRecordType" NOT NULL,
    "value_kg" DECIMAL(9,2) NOT NULL,
    "reps" INTEGER,
    "workout_set_id" UUID,
    "achieved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "personal_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "sport_profiles_user_id_key" ON "sport_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "exercises_external_id_key" ON "exercises"("external_id");

-- CreateIndex
CREATE INDEX "exercises_name_idx" ON "exercises"("name");

-- CreateIndex
CREATE INDEX "exercises_name_es_idx" ON "exercises"("name_es");

-- CreateIndex
CREATE INDEX "exercises_body_part_idx" ON "exercises"("body_part");

-- CreateIndex
CREATE INDEX "exercises_body_part_es_idx" ON "exercises"("body_part_es");

-- CreateIndex
CREATE INDEX "exercises_target_muscle_idx" ON "exercises"("target_muscle");

-- CreateIndex
CREATE INDEX "exercises_equipment_idx" ON "exercises"("equipment");

-- CreateIndex
CREATE INDEX "exercises_is_active_body_part_idx" ON "exercises"("is_active", "body_part");

-- CreateIndex
CREATE INDEX "exercise_sync_logs_started_at_idx" ON "exercise_sync_logs"("started_at" DESC);

-- CreateIndex
CREATE INDEX "routines_user_id_is_archived_idx" ON "routines"("user_id", "is_archived");

-- CreateIndex
CREATE INDEX "routines_user_id_split_group_id_day_number_idx" ON "routines"("user_id", "split_group_id", "day_number");

-- CreateIndex
CREATE INDEX "routine_exercises_routine_id_order_index_idx" ON "routine_exercises"("routine_id", "order_index");

-- CreateIndex
CREATE INDEX "workout_sessions_user_id_started_at_idx" ON "workout_sessions"("user_id", "started_at" DESC);

-- CreateIndex
CREATE INDEX "workout_sessions_user_id_status_idx" ON "workout_sessions"("user_id", "status");

-- CreateIndex
CREATE INDEX "workout_sets_session_id_exercise_id_set_number_idx" ON "workout_sets"("session_id", "exercise_id", "set_number");

-- CreateIndex
CREATE INDEX "workout_sets_user_id_exercise_id_completed_at_idx" ON "workout_sets"("user_id", "exercise_id", "completed_at" DESC);

-- CreateIndex
CREATE INDEX "personal_records_user_id_achieved_at_idx" ON "personal_records"("user_id", "achieved_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "personal_records_user_id_exercise_id_record_type_key" ON "personal_records"("user_id", "exercise_id", "record_type");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sport_profiles" ADD CONSTRAINT "sport_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routines" ADD CONSTRAINT "routines_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routine_exercises" ADD CONSTRAINT "routine_exercises_routine_id_fkey" FOREIGN KEY ("routine_id") REFERENCES "routines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routine_exercises" ADD CONSTRAINT "routine_exercises_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_routine_id_fkey" FOREIGN KEY ("routine_id") REFERENCES "routines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "workout_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
