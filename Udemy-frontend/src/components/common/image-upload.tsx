"use client";

import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/action-result";
import { createUploadAction } from "@/features/uploads/actions";
import { mockFileUrl, uploadRules } from "@/features/uploads/rules";
import { cn } from "@/lib/utils";

/** Uploads an image straight away; the surrounding form saves its address as `name`. */
export function ImageUpload({
  name,
  label,
  current,
  shape = "wide",
  upload,
}: {
  name: string;
  label: string;
  current: string | null;
  shape?: "wide" | "round";
  /** Live mode: saves the picture on the server. Answers `live: false` in mock mode. */
  upload?: (formData: FormData) => Promise<ActionResult<{ live: boolean }>>;
}) {
  const [url, setUrl] = useState(current);
  const [busy, setBusy] = useState(false);

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      if (upload) {
        const body = new FormData();
        body.set("file", file);
        const saved = await upload(body);
        if (!saved.ok) throw new Error(saved.message);
        if (saved.data?.live) {
          setUrl(URL.createObjectURL(file));
          toast.success("Picture saved");
          return;
        }
      }
      const ticket = await createUploadAction("image", file.type, file.size);
      if (!ticket.ok || !ticket.data) throw new Error(ticket.message);
      const response = await fetch(ticket.data.url, { method: "PUT", body: file });
      if (!response.ok) throw new Error("The upload failed. Try again.");
      setUrl(mockFileUrl(ticket.data.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The upload failed. Try again.");
      event.target.value = "";
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "shrink-0 overflow-hidden border bg-muted",
            shape === "round" ? "size-20 rounded-full" : "aspect-video w-48 rounded-md",
          )}
        >
          {url && (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded file served by the app
            <img src={url} alt="" className="size-full object-cover" />
          )}
        </div>
        <label className="space-y-1 text-sm">
          <input
            type="file"
            accept={uploadRules.image.types.join(",")}
            onChange={pick}
            disabled={busy}
            aria-label={label}
            className="file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm file:font-bold"
          />
          <span className="block text-xs text-muted-foreground">
            {busy ? "Uploading…" : uploadRules.image.label}
          </span>
        </label>
      </div>
      <input type="hidden" name={name} value={url ?? ""} />
    </div>
  );
}
