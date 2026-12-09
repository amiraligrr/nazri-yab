"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LegacyOnboardingRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/onboarding");
  }, [router]);

  return <div className="grid min-h-[50vh] place-items-center text-sm text-muted">در حال انتقال…</div>;
}
