ALTER TABLE "task_comment" ALTER COLUMN "author_id" DROP NOT NULL;
ALTER TABLE "task_comment" ADD COLUMN IF NOT EXISTS "service_actor" text;

ALTER TABLE "task_comment" DROP CONSTRAINT IF EXISTS "task_comment_author_present";
ALTER TABLE "task_comment" ADD CONSTRAINT "task_comment_author_present"
  CHECK ("author_id" IS NOT NULL OR "service_actor" IS NOT NULL);
