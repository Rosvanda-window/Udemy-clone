import { Bone, LoadingShell } from "@/components/common/skeletons";

export default function CartLoading() {
  return (
    <LoadingShell className="mx-auto max-w-[1340px] px-6 py-8">
      <Bone className="mb-6 h-9 w-56" />
      <div className="grid grid-cols-[1fr_320px] gap-12">
        <div>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="grid grid-cols-[160px_1fr_140px_90px] gap-4 border-b py-4">
              <Bone className="aspect-video" />
              <div className="space-y-2">
                <Bone className="h-5 w-3/4" />
                <Bone className="h-3 w-32" />
              </div>
              <Bone className="ml-auto h-4 w-24" />
              <Bone className="ml-auto h-5 w-14" />
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <Bone className="h-4 w-16" />
          <Bone className="h-10 w-32" />
          <Bone className="h-12" />
        </div>
      </div>
    </LoadingShell>
  );
}
