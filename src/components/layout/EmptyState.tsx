import Link from "next/link";

interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  readonly icon?: React.ReactNode;
  readonly actionLabel?: string;
  readonly actionHref?: string;
  readonly onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="rounded-3xl border border-[#E5E0D5] bg-white p-8 md:p-10 text-center">
      {icon && (
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAE5DC] text-[#24354F]">
          {icon}
        </div>
      )}
      <p className="text-lg font-bold tracking-tight text-[#1A2233]">{title}</p>
      <p className="mt-1 text-xs text-gray-500 max-w-md mx-auto">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#24354F] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#19263A]"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#24354F] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#19263A]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
