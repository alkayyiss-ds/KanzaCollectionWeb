import { Suspense } from "react";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";
import { LoginClient } from "@/frontend/components/auth/LoginClient";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const hasGoogleOAuth = Boolean(
    process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim()
  );

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Masuk" />
      <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6 md:pt-12 lg:px-8">
        <Suspense
          fallback={
            <div className="mx-auto max-w-md h-80 rounded-3xl bg-white/70 animate-pulse" />
          }
        >
          <LoginClient hasGoogleOAuth={hasGoogleOAuth} />
        </Suspense>
      </div>
      <BottomNav />
    </div>
  );
}
