import { Bone, LoadingShell } from "@/components/common/skeletons";

export default function SearchLoading() {
  return (
    <LoadingShell className="mx-auto max-w-[1340px] px-6 py-8">
      <Bone className="h-9 w-80" />
      <div className="mt-6 grid grid-cols-[250px_1fr] gap-8">
        <div className="space-y-6">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-2 border-t pt-5">
              <Bone className="h-5 w-24" />
              <Bone className="h-4 w-36" />
              <Bone className="h-4 w-28" />
              <Bone className="h-4 w-32" />
            </div>
          ))}
        </div>
        <div>
          <Bone className="h-10 w-52" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="grid grid-cols-[260px_1fr_90px] gap-4 border-b py-4">
              <Bone className="aspect-video" />
              <div className="space-y-2">
                <Bone className="h-5 w-3/4" />
                <Bone className="h-4 w-full" />
                <Bone className="h-3 w-40" />
              </div>
              <Bone className="ml-auto h-5 w-14" />
            </div>
          ))}
        </div>
      </div>
    </LoadingShell>
  );
}
