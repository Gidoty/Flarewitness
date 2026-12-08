import { LICENCE_NOTICE, LICENCE_NOTICE_SHORT, SYNTHETIC_NOTICE } from "@/lib/generated/licence";
import { cn } from "@/lib/cn";

export type DataMode = "real" | "test";

/** The notice text for a data mode. The licence notice goes only on products that use real VNF data. */
export function noticeText(mode: DataMode, variant: "full" | "short" = "full"): string {
  if (mode === "test") return SYNTHETIC_NOTICE;
  return variant === "full" ? LICENCE_NOTICE : LICENCE_NOTICE_SHORT;
}

/**
 * Source notice required by the VIIRS Nightfire Academic Licence on every chart, map and packet that
 * shows real VNF data. The text is fixed by the licence and is not translated. Use the short form only
 * where space is tight. While the data is synthetic, the synthetic notice is shown instead.
 */
export function SourceNotice({
  mode,
  variant = "full",
  className,
}: {
  mode: DataMode;
  variant?: "full" | "short";
  className?: string;
}) {
  return (
    <p className={cn("text-xs text-ink-3", className)} data-source-notice={mode === "test" ? "synthetic" : variant}>
      {noticeText(mode, variant)}
    </p>
  );
}
