ALTER TYPE "public"."notification_type" ADD VALUE 'SITE_STATUS_CHANGED';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'GO_LIVE_SOON';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'DOCK_THREAD_WAITING';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'GO_LIVE_SLIP';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'HANDOFF_DUE';--> statement-breakpoint
ALTER TABLE "org_settings" ADD COLUMN "site_alert_recipient_ids" jsonb;--> statement-breakpoint
CREATE TABLE "site_alert_state" (
  "project_id" text PRIMARY KEY NOT NULL,
  "last_status" text NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "site_alert_fire" (
  "dedupe_key" text PRIMARY KEY NOT NULL,
  "project_id" text,
  "type" "notification_type" NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "dock_thread_first_seen" (
  "dock_thread_key" text PRIMARY KEY NOT NULL,
  "acronym" text NOT NULL,
  "first_seen_on" text NOT NULL
);--> statement-breakpoint
ALTER TABLE "site_alert_state" ADD CONSTRAINT "site_alert_state_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_alert_fire" ADD CONSTRAINT "site_alert_fire_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;
