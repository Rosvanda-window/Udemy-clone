import { Bone, LoadingShell } from "@/components/common/skeletons";

export default function PlayerLoading() {
  return (
    <LoadingShell className="grid min-h-screen grid-cols-[1fr_340px]">
      <div className="bg-foreground/90 p-6">
        <Bone className="aspect-video bg-background/20" />
      </div>
      <div className="space-y-3 border-l p-4">
        <Bone className="h-6 w-40" />
        {Array.from({ length: 8 }, (_, i) => (
          <Bone key={i} className="h-10" />
        ))}
      </div>
    </LoadingShell>
  );
}
