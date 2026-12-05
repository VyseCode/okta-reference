"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "@/components/icons";

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "success" | "warning" | "danger" | "neutral" | "info";
}) {
  return <span className={`status-badge status-badge-${tone}`}>{children}</span>;
}

export function Toggle({
  checked,
  label,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <button
      aria-checked={checked}
      aria-label={label}
      className={`toggle${checked ? " is-on" : ""}`}
      disabled={disabled}
      onClick={onChange}
      role="switch"
      type="button"
    >
      <span />
    </button>
  );
}

export function LoadingState({ label = "Loading records" }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div>
        <div className="loading-spinner" />
        <p>{label}</p>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-mark"><Icon name="search" size={18} /></div>
      <strong>{title}</strong>
      <p>{detail}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="error-state" role="alert">
      <div>
        <strong>We couldn&apos;t load this page</strong>
        <p>{message}</p>
        <button className="button button-small" type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}

export function Dialog({
  title,
  description,
  children,
  footer,
  onClose,
  width = "regular",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  width?: "regular" | "wide";
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="dialog-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-label={title}
        aria-modal="true"
        className={`dialog dialog-${width}`}
        role="dialog"
      >
        <header className="dialog-header">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button className="dialog-close" type="button" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" size={18} />
          </button>
        </header>
        <div className="dialog-content">{children}</div>
        {footer && <footer className="dialog-footer">{footer}</footer>}
      </section>
    </div>
  );
}

export function InlineNotice({
  message,
  tone = "success",
  onDismiss,
}: {
  message: string;
  tone?: "success" | "error";
  onDismiss: () => void;
}) {
  return (
    <div className={`inline-notice inline-notice-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <span>{message}</span>
      <button onClick={onDismiss} type="button" aria-label="Dismiss message">
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}
