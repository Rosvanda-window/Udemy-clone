"use client";

import type { ReactNode } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface CategoryTab {
  value: string;
  label: string;
  content: ReactNode;
}

/** One course row with a tab per category, so the home page stays short. */
export function CategoryTabs({ title, tabs }: { title: string; tabs: CategoryTab[] }) {
  const first = tabs[0];

  return (
    <section className="mt-12" aria-label={title}>
      <h2 className="text-2xl font-bold">{title}</h2>
      {first ? (
        <Tabs defaultValue={first.value}>
          <TabsList aria-label={title} className="mt-2 mb-5">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabs.map((tab) => (
            <TabsContent key={tab.value} value={tab.value}>
              {tab.content}
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <p className="mt-4 text-muted-foreground">No courses here yet.</p>
      )}
    </section>
  );
}
