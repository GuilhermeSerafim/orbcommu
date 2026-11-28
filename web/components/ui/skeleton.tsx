import { cn } from "@/lib/utils"

export function Skeleton({ className }: { className?: string }) {
  return <span data-slot="skeleton" aria-hidden="true"
    className={cn("inline-block rounded-md border border-[var(--linha)] bg-[var(--lavanda)]", className)} />
}
