import { cn } from "@/lib/utils";

export function CornerTicks({
  className,
  size = "sm",
}: {
  className?: string;
  size?: "sm" | "md";
}) {
  const dim = size === "md" ? "h-3.5 w-3.5" : "h-2.5 w-2.5";
  const stroke = cn("pointer-events-none absolute border-white/40", dim, className);

  return (
    <>
      <span aria-hidden="true" className={cn(stroke, "left-0 top-0 border-l border-t")} />
      <span aria-hidden="true" className={cn(stroke, "right-0 top-0 border-r border-t")} />
      <span aria-hidden="true" className={cn(stroke, "bottom-0 left-0 border-b border-l")} />
      <span aria-hidden="true" className={cn(stroke, "bottom-0 right-0 border-b border-r")} />
    </>
  );
}
