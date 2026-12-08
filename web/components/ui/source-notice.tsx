import { LICENCE_NOTICE, LICENCE_NOTICE_SHORT } from "@/lib/generated/licence";
import { cn } from "@/lib/cn";

/**
 * Source notice required by the VIIRS Nightfire Academic Licence. It must appear on every chart,
 * map and packet. The text is fixed by the licence and is not translated.
 * Use the short form only where space is tight.
 */
export function SourceNotice({ variant = "full", className }: { variant?: "full" | "short"; className?: string }) {
  return (
    <p className={cn("text-xs text-ink-3", className)} data-source-notice={variant}>
      {variant === "full" ? LICENCE_NOTICE : LICENCE_NOTICE_SHORT}
    </p>
  );
}
