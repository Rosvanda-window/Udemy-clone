import { Bone, LoadingShell } from "@/components/common/skeletons";

export default function MyLearningLoading() {
  return (
    <LoadingShell className="mx-auto max-w-[1340px] px-6 py-8">
      <Bone className="mb-6 h-9 w-56" />
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Bone className="aspect-video" />
            <Bone className="h-4" />
            <Bone className="h-2 w-full" />
          </div>
        ))}
      </div>
    </LoadingShell>
  );
}
