"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AdminSignOut() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function signOut() {
    startTransition(async () => {
      const supabase = createSupabaseBrowserClient();
      await supabase?.auth.signOut();
      router.replace("/admin/login");
      router.refresh();
    });
  }

  return <button className="admin-sign-out" disabled={pending} onClick={signOut} type="button"><LogOut aria-hidden="true" size={17} />{pending ? "جارٍ الخروج…" : "تسجيل الخروج"}</button>;
}
