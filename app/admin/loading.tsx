import { ActionProgress } from "@/components/admin/action-progress";

export default function AdminLoading() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-3 py-8">
      <ActionProgress label="Loading page…" />
    </div>
  );
}
