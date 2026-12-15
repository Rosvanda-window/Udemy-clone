"use client";

import { useState, useTransition, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { languageOptions, levelLabels, ratingOptions, sortOptions, sortParams } from "../filters";
import type { Category, CourseSearchParams } from "../types";

/** Every filter lives in the URL; changing one goes back to page 1. */
function useUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const change = (edit: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    edit(params);
    params.delete("page");
    const query = params.toString();
    startTransition(() =>
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }),
    );
  };

  return { searchParams, change, pending };
}

export function SortMenu({ value }: { value: CourseSearchParams["sort"] }) {
  const { change } = useUrlFilters();

  return (
    <Select
      value={value}
      onValueChange={(next) =>
        change((params) => {
          const sort = sortParams[next as CourseSearchParams["sort"]];
          if (sort) params.set("sort", sort);
          else params.delete("sort");
        })
      }
    >
      <SelectTrigger aria-label="Sort by" className="w-52">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {sortOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t py-5">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden className="mb-3 text-base font-bold">
        {title}
      </p>
      <div className="space-y-2.5">{children}</div>
    </fieldset>
  );
}

function Option({ id, control, label }: { id: string; control: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      {control}
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  );
}

export function SearchFilters({
  params,
  categories,
}: {
  params: CourseSearchParams;
  /** Empty on a category page, where the path already picks the category. */
  categories: Category[];
}) {
  const { searchParams, change, pending } = useUrlFilters();
  const [min, setMin] = useState(params.minPrice?.toString() ?? "");
  const [max, setMax] = useState(params.maxPrice?.toString() ?? "");

  const setSingle = (key: string, value: string) =>
    change((p) => (value === "any" ? p.delete(key) : p.set(key, value)));

  const toggle = (key: string, value: string, on: boolean) =>
    change((p) => {
      const values = p.getAll(key).filter((v) => v !== value);
      p.delete(key);
      for (const v of on ? [...values, value] : values) p.append(key, v);
    });

  const applyRange = (event: FormEvent) => {
    event.preventDefault();
    change((p) => {
      for (const [key, value] of [
        ["min", min],
        ["max", max],
      ] as const) {
        if (value) p.set(key, value);
        else p.delete(key);
      }
    });
  };

  const filterKeys = ["category", "rating", "level", "language", "price", "min", "max"];
  const hasFilters = filterKeys.some((k) => searchParams.has(k));

  return (
    <aside
      aria-label="Filters"
      aria-busy={pending}
      className={cn("transition-opacity", pending && "opacity-60")}
    >
      {hasFilters && (
        <Button
          variant="link"
          className="mb-2 h-auto p-0 font-bold"
          onClick={() => {
            setMin("");
            setMax("");
            change((p) => filterKeys.forEach((k) => p.delete(k)));
          }}
        >
          Clear filters
        </Button>
      )}

      {categories.length > 0 && (
        <Group title="Category">
          <RadioGroup
            value={params.categorySlug ?? "any"}
            onValueChange={(v) => setSingle("category", v)}
          >
            <Option
              id="category-any"
              label="Any category"
              control={<RadioGroupItem id="category-any" value="any" />}
            />
            {categories.map((category) => (
              <Option
                key={category.slug}
                id={`category-${category.slug}`}
                label={category.name}
                control={<RadioGroupItem id={`category-${category.slug}`} value={category.slug} />}
              />
            ))}
          </RadioGroup>
        </Group>
      )}

      <Group title="Rating">
        <RadioGroup
          value={params.minRating?.toString() ?? "any"}
          onValueChange={(v) => setSingle("rating", v)}
        >
          <Option
            id="rating-any"
            label="Any rating"
            control={<RadioGroupItem id="rating-any" value="any" />}
          />
          {ratingOptions.map((rating) => (
            <Option
              key={rating}
              id={`rating-${rating}`}
              label={`${rating.toFixed(1)} and up`}
              control={<RadioGroupItem id={`rating-${rating}`} value={String(rating)} />}
            />
          ))}
        </RadioGroup>
      </Group>

      <Group title="Level">
        {Object.entries(levelLabels).map(([value, label]) => (
          <Option
            key={value}
            id={`level-${value}`}
            label={label}
            control={
              <Checkbox
                id={`level-${value}`}
                checked={params.levels.includes(value as keyof typeof levelLabels)}
                onCheckedChange={(on) => toggle("level", value, on === true)}
              />
            }
          />
        ))}
      </Group>

      <Group title="Language">
        {languageOptions.map((language) => (
          <Option
            key={language}
            id={`language-${language}`}
            label={language}
            control={
              <Checkbox
                id={`language-${language}`}
                checked={params.languages.includes(language)}
                onCheckedChange={(on) => toggle("language", language, on === true)}
              />
            }
          />
        ))}
      </Group>

      <Group title="Price">
        <RadioGroup value={params.priceType ?? "any"} onValueChange={(v) => setSingle("price", v)}>
          {[
            ["any", "Any price"],
            ["free", "Free"],
            ["paid", "Paid"],
          ].map(([value, label]) => (
            <Option
              key={value}
              id={`price-${value}`}
              label={label!}
              control={<RadioGroupItem id={`price-${value}`} value={value!} />}
            />
          ))}
        </RadioGroup>
        <form onSubmit={applyRange} className="flex items-center gap-2 pt-2">
          <Input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            aria-label="Lowest price in USD"
            placeholder="Min $"
            value={min}
            onChange={(e) => setMin(e.target.value)}
          />
          <Input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            aria-label="Highest price in USD"
            placeholder="Max $"
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
          <Button type="submit" variant="outline" className="font-bold">
            Apply
          </Button>
        </form>
      </Group>
    </aside>
  );
}
