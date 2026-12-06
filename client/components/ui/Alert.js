import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/utils/cn";

const ALERT_VARIANTS = {
  info: {
    container: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)] border-transparent",
    Icon: Info,
  },
  success: {
    container: "bg-[var(--status-available-bg)] text-[var(--status-available-fg)] border-transparent",
    Icon: CheckCircle2,
  },
  warning: {
    container: "bg-[var(--status-reserved-bg)] text-[var(--status-reserved-fg)] border-transparent",
    Icon: AlertTriangle,
  },
  danger: {
    container: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-transparent",
    Icon: XCircle,
  },
};

export function Alert({
  variant = "info",
  title,
  children,
  action,
  className,
}) {
  const config = ALERT_VARIANTS[variant] || ALERT_VARIANTS.info;
  const { Icon } = config;

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 text-sm",
        config.container,
        className
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-1")}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
