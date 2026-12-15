import Link from "next/link";

import { archivedModulesEnabled } from "@/lib/archived-modules";
import { requireStaff } from "@/lib/guard";
import { canManageTemplates, isAdmin } from "@/lib/authz";
import { dayToDayEnabled, isDirectorHomeRole } from "@/lib/day-to-day";
import { directorMoreLinks } from "@/lib/director-nav";
import { listPeopleForSettings, loadPathConfig } from "@/lib/path-config";
import { AddTeamMemberForm } from "./add-team-member-form";
import { WorkspaceSettingsForm } from "./workspace-form";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { PageHeader, Card, CardHeader, Badge, LinkButton } from "@/components/ui";
import { APP_VERSION } from "@/lib/version";
import { ProfileForm } from "./profile-form";
import { PasswordForm } from "@/components/password-form";
import { MyAlertSettings } from "@/components/alert-settings";
import { saveSiteAlertRecipients } from "@/actions/site-alert-settings";
import { typesFor, resolvePrefs, getOrgSettings } from "@/lib/notification-prefs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const actor = await requireStaff();
  const me = await db.query.users.findFirst({ where: eq(users.id, actor.id) });
  if (!me) return null;

  const org = await getOrgSettings();
  const prefs = resolvePrefs(me, org);
  const alertTypes = typesFor("staff");
  const canEdit = isAdmin(actor);
  const config = await loadPathConfig();
  const people = await listPeopleForSettings();

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle={
          canEdit
            ? "Workspace settings are on this page. Profile stays here too."
            : "You can read workspace settings. An owner or admin can change them."
        }
      />

      <div className="mx-auto max-w-3xl space-y-5">
        {isDirectorHomeRole(actor.role) ? (
          <Card>
            <CardHeader
              title="More"
              subtitle="Charts, the roster, and the Dock list. Each link opens the same page as before."
            />
            <ul className="grid gap-1 px-4 py-3 sm:grid-cols-2">
              {directorMoreLinks({
                showDayToDay: archivedModulesEnabled() && dayToDayEnabled(),
                showTemplates: canManageTemplates(actor),
                showArchivedModules: archivedModulesEnabled(),
              }).map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-[13.5px] font-medium text-brand hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        {canEdit ? <AddTeamMemberForm /> : null}
        <WorkspaceSettingsForm config={config} people={people} canEdit={canEdit} actorRole={me.role} />

        <Card>
          <CardHeader
            title="Profile"
            subtitle={me.email}
            action={<Badge tone="brand">{me.role.toLowerCase()}</Badge>}
          />
          <ProfileForm
            defaults={{
              name: me.name ?? "",
              title: me.title ?? "",
              timeZone: me.timeZone,
              capacityHoursPerWeek: me.capacityHoursPerWeek,
              zoomBookingUrl: me.zoomBookingUrl ?? "",
            }}
          />
        </Card>

        <Card>
          <CardHeader
            title="Password"
            subtitle={me.passwordHash ? undefined : "Set a password to skip magic-link email."}
          />
          <PasswordForm hasPassword={!!me.passwordHash} />
        </Card>

        {canEdit ? (
          <Card>
            <CardHeader
              title="Site alert recipients"
              subtitle="These people get site alerts. Leave everyone unchecked to use directors. If nobody is marked director, owners and admins get them."
            />
            <form action={saveSiteAlertRecipients} className="px-4 py-3">
              <ul className="space-y-2">
                {people.map((person) => (
                  <li key={person.id}>
                    <label className="flex items-start gap-2 text-[13.5px] text-ink">
                      <input
                        type="checkbox"
                        name="recipient"
                        value={person.id}
                        defaultChecked={org.siteAlertRecipientIds?.includes(person.id) ?? false}
                        className="mt-0.5 size-4 accent-[var(--color-brand)]"
                      />
                      <span>
                        {person.name}
                        <span className="text-ink-3">
                          {" "}
                          · {person.role.toLowerCase()}
                          {person.isDirector ? " · director" : ""}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <button
                type="submit"
                className="mt-3 rounded-md bg-brand px-3 py-1.5 text-[13px] font-medium text-white"
              >
                Save recipients
              </button>
            </form>
          </Card>
        ) : null}

        <Card>
          <CardHeader
            title="Alerts"
            subtitle="Email for each kind of alert. The bell always shows them."
          />
          <MyAlertSettings
            types={alertTypes}
            prefs={prefs}
            usingDefaults={!me.notificationPrefs}
            audienceNote="Only for the projects and conversations you're part of."
          />
        </Card>

        {canManageTemplates(actor) && archivedModulesEnabled() ? (
          <Card>
            <CardHeader title="Playbooks" />
            <div className="flex flex-wrap gap-2 px-4 py-3">
              <LinkButton href="/templates" size="sm">
                Playbooks
              </LinkButton>
              <LinkButton href="/library" size="sm">
                File library
              </LinkButton>
              <LinkButton href="/learning" size="sm">
                Learning Center
              </LinkButton>
            </div>
          </Card>
        ) : null}

        <Card>
          <CardHeader
            title="Update History"
            action={
              archivedModulesEnabled() ? (
                <LinkButton href="/updates" size="sm" variant="secondary">
                  What&apos;s new
                </LinkButton>
              ) : null
            }
          />
          <div className="px-4 py-3 text-[13px] text-ink-2">
            v{APP_VERSION} — staff only. Customers never see this list.
          </div>
        </Card>

        <Card>
          <CardHeader title="About this workspace" />
          <div className="space-y-2 p-4 text-[13px] text-ink-2">
            <p>Implementation logistics only — timelines, checklists, training, correspondence.</p>
            <p className="rounded-lg bg-amber-soft px-3 py-2 text-amber">
              <strong className="font-semibold">No PHI.</strong> Never post patient names, records,
              or clinical detail.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
