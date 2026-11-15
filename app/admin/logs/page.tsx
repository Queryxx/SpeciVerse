import { ActivityLog } from "@/components/admin/activity-log";
import { requireAdmin } from "@/lib/server/current-user";

export default async function AdminLogsPage() {
  await requireAdmin();
  return <ActivityLog />;
}
