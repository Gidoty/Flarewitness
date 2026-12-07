import { AlertTriangle, Info, OctagonAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const styles = {
  estimate: "border-notice-line bg-notice-bg text-notice-ink",
  info: "border-line-strong bg-action-soft text-ink",
  error: "border-error bg-error-bg text-ink",
} as const;
const icons = { estimate: AlertTriangle, info: Info, error: OctagonAlert } as const;

export function Notice({
  variant = "info",
  title,
  children,
  className,
  role = "note",
}: {
  variant?: keyof typeof styles;
  title?: string;
  children: ReactNode;
  className?: string;
  role?: "note" | "alert" | "status";
}) {
  const Icon = icons[variant];
  return (
    <div role={role} className={cn("flex gap-3 rounded-md border p-4 text-sm", styles[variant], className)}>
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={cn(title && "mt-1")}>{children}</div>
      </div>
    </div>
  );
}
