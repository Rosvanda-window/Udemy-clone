import * as React from "react";

import { cn } from "@/lib/utils";

const Table = ({ className, ...props }: React.ComponentProps<"table">) => (
  <table className={cn("w-full caption-bottom text-sm", className)} {...props} />
);
const TableHeader = (props: React.ComponentProps<"thead">) => <thead {...props} />;
const TableBody = (props: React.ComponentProps<"tbody">) => <tbody {...props} />;
const TableRow = ({ className, ...props }: React.ComponentProps<"tr">) => (
  <tr className={cn("border-b last:border-b-0", className)} {...props} />
);
const TableHead = ({ className, ...props }: React.ComponentProps<"th">) => (
  <th className={cn("h-11 bg-secondary px-4 text-left font-bold", className)} {...props} />
);
const TableCell = ({ className, ...props }: React.ComponentProps<"td">) => (
  <td className={cn("px-4 py-3 align-middle", className)} {...props} />
);

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
