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
    <header className="flex items-center justify-between px-4 pt-4 pb-3 md:hidden">
      <Link
        href={backHref}
        aria-label="Kembali"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#1A2233]"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>
      <span className="text-base font-bold tracking-tight text-[#1A2233]">
        {title}
      </span>
      {rightSlot ?? <div className="w-10" />}
    </header>
  );
}
