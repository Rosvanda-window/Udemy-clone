import { Bone, LoadingShell } from "@/components/common/skeletons";

export default function DashboardLoading() {
  return (
    <LoadingShell className="space-y-6 p-8">
      <Bone className="h-9 w-64" />
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Bone key={i} className="h-24" />
        ))}
      </div>
      <div className="space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Bone key={i} className="h-12" />
        ))}
      </div>
    </LoadingShell>
  );
}
