import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { routes } from "@/config/site";

export interface CategoryLink {
  slug: string;
  name: string;
}

export function CategoriesMenu({ categories }: { categories: CategoryLink[] }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="text-sm font-normal">
          Categories
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Browse categories</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {categories.length === 0 ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">No categories yet.</p>
        ) : (
          categories.map((category) => (
            <DropdownMenuItem key={category.slug} asChild>
              <Link href={routes.category(category.slug)}>{category.name}</Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
