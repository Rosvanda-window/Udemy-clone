import { Bone, LoadingShell } from "@/components/common/skeletons";

export default function CourseLoading() {
  return (
    <LoadingShell>
      <div className="bg-foreground/90 py-10">
        <div className="mx-auto grid max-w-[1340px] grid-cols-[1fr_340px] gap-12 px-6">
          <div className="space-y-3">
            <Bone className="h-9 w-3/4 bg-background/20" />
            <Bone className="h-5 w-full bg-background/20" />
            <Bone className="h-4 w-60 bg-background/20" />
          </div>
          <Bone className="aspect-video bg-background/20" />
        </div>
      </div>
      <div className="mx-auto max-w-[1340px] space-y-3 px-6 py-8">
        <Bone className="h-7 w-56" />
        {Array.from({ length: 5 }, (_, i) => (
          <Bone key={i} className="h-12" />
        ))}
      </div>
    </LoadingShell>
  );
}
