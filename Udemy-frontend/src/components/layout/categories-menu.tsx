"use client";

import Link from "next/link";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { routes } from "@/config/site";
import { useHoverMenu } from "@/hooks/use-hover-menu";

export interface CategoryLink {
  slug: string;
  name: string;
}

export interface MenuCategory extends CategoryLink {
  courses: { slug: string; title: string }[];
}

const panel = "bg-popover text-popover-foreground z-50 border py-2 shadow-lg";
const item =
  "flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-sm outline-none data-[highlighted]:text-primary data-[state=open]:text-primary";

/** Opens on hover (click and keyboard still work); each category opens its popular courses. */
export function CategoriesMenu({ categories }: { categories: MenuCategory[] }) {
  const menu = useHoverMenu();

  return (
    <DropdownMenu {...menu.root}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="text-sm font-normal hover:text-primary"
          {...menu.trigger}
        >
          Categories
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <Menu.Portal>
        <Menu.Content align="start" sideOffset={4} className={`${panel} w-64`} {...menu.content}>
          {categories.length === 0 && (
            <p className="px-4 py-2 text-sm text-muted-foreground">No categories yet.</p>
          )}
          {categories.map((category) => (
            <Menu.Sub key={category.slug}>
              <Menu.SubTrigger asChild className={item}>
                <Link href={routes.category(category.slug)} onClick={menu.close}>
                  {category.name}
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </Menu.SubTrigger>
              <Menu.Portal>
                <Menu.SubContent className={`${panel} w-80`} {...menu.content}>
                  {category.courses.map((course) => (
                    <Menu.Item key={course.slug} asChild className={item}>
                      <Link href={routes.course(course.slug)}>{course.title}</Link>
                    </Menu.Item>
                  ))}
                  <Menu.Item asChild className={`${item} font-bold text-primary`}>
                    <Link href={routes.category(category.slug)}>All {category.name} courses</Link>
                  </Menu.Item>
                </Menu.SubContent>
              </Menu.Portal>
            </Menu.Sub>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </DropdownMenu>
  );
}
