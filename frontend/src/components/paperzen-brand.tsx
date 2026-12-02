import Link from "next/link";
import { BookOpenCheck, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

type PaperZenBrandProps = {
  href?: string;
  className?: string;
  markOnly?: boolean;
};

const BrandIcon = BookOpenCheck;
const SparkleIcon = Sparkles;

export function PaperZenBrand({
  href = "/login",
  className,
  markOnly = false,
}: PaperZenBrandProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-full text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2",
        className,
      )}
      aria-label="PaperZen home"
    >
      <span className="relative flex size-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
        <BrandIcon className="size-5" aria-hidden="true" />
        <SparkleIcon
          className="absolute -right-1 -top-1 size-3.5 rounded-full bg-white p-0.5 text-amber-500"
          aria-hidden="true"
        />
      </span>
      {!markOnly && (
        <span className="text-xl font-bold tracking-tight">PaperZen</span>
      )}
    </Link>
  );
}
