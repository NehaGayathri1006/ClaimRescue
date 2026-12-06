import type { ComponentPropsWithoutRef, ReactNode } from "react";

type CardProps = ComponentPropsWithoutRef<"section">;

export function Card({ className = "", ...props }: CardProps) {
  return <section className={`rounded-card border border-line bg-surface shadow-card ${className}`} {...props} />;
}

export function Badge({ variant = "neutral", className = "", children }: {
  variant?: "neutral" | "success" | "warning" | "danger";
  className?: string;
  children: ReactNode;
}) {
  const styles = {
    neutral: "border-line bg-surface-muted text-muted",
    success: "border-transparent bg-success-bg text-success-ink",
    warning: "border-transparent bg-warning-bg text-warning-ink",
    danger: "border-transparent bg-danger-bg text-danger-ink",
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[variant]} ${className}`}>{children}</span>;
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return <span aria-label={label} role="status" className="inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />;
}

export function Button({ variant = "secondary", loading = false, className = "", children, disabled, ...props }:
  ComponentPropsWithoutRef<"button"> & { variant?: "primary" | "secondary"; loading?: boolean }) {
  const styles = variant === "primary"
    ? "border border-accent bg-accent text-accent-ink hover:bg-accent-hover hover:border-accent-hover"
    : "border border-line bg-surface text-ink hover:bg-surface-muted";
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-muted disabled:text-muted ${styles} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Banner({ tone = "info", title, role, className = "", children }: {
  tone?: "info" | "warning" | "danger";
  title?: string;
  role?: "status" | "alert";
  className?: string;
  children: ReactNode;
}) {
  const styles = {
    info: "border-line bg-surface-muted text-ink",
    warning: "border-warning-ink/40 bg-warning-bg text-warning-ink",
    danger: "border-danger-ink/40 bg-danger-bg text-danger-ink",
  };
  return (
    <div role={role ?? (tone === "danger" ? "alert" : "status")} className={`rounded-lg border px-4 py-3 ${styles[tone]} ${className}`}>
      {title && <h3 className="text-sm font-semibold">{title}</h3>}
      <div className={title ? "mt-1" : ""}>{children}</div>
    </div>
  );
}