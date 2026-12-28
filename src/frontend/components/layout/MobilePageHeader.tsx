import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface MobilePageHeaderProps {
  readonly title: string;
  readonly backHref?: string;
  readonly rightSlot?: React.ReactNode;
}

export function MobilePageHeader({
  title,
  backHref = "/",
  rightSlot,
}: MobilePageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#E5E0D5]/70 bg-[#F5F3EE]/95 px-4 py-3 backdrop-blur md:hidden">
      <Link
        href={backHref}
        aria-label="Kembali"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#1A2233] transition active:scale-95"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <span className="min-w-0 flex-1 truncate text-center text-base font-bold tracking-tight text-[#1A2233]">
        {title}
      </span>
      <div className="flex min-w-10 shrink-0 items-center justify-end gap-2">
        {rightSlot}
      </div>
    </header>
  );
}
