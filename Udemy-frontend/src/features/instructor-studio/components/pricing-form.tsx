"use client";

import { useState } from "react";

import { ActionForm, SubmitButton, TextField } from "@/components/common/action-form";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { savePriceAction } from "../actions";

export function PricingForm({ courseId, price }: { courseId: string; price: number }) {
  const [free, setFree] = useState(price === 0);

  return (
    <ActionForm action={savePriceAction.bind(null, courseId)} className="max-w-sm space-y-5">
      <div className="flex items-center gap-3">
        <Switch id="free" name="free" checked={free} onCheckedChange={setFree} />
        <Label htmlFor="free">Free course</Label>
      </div>
      {!free && (
        <TextField
          name="price"
          label="Price (USD)"
          inputMode="decimal"
          placeholder="19.99"
          defaultValue={price > 0 ? price.toFixed(2) : ""}
        />
      )}
      <SubmitButton>Save price</SubmitButton>
    </ActionForm>
  );
}
