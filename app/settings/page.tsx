import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CretaxLogo from "@/components/CretaxLogo";
import SettingsClient from "./SettingsClient";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/settings");

  const name =
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "크리에이터";

  const isEmailUser = user.app_metadata?.provider === "email";

  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <header className="flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
        <Link href="/connect" className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-950">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          돌아가기
        </Link>
        <CretaxLogo size="sm" />
        <div className="w-16" />
      </header>

      <main className="flex-1 px-5 py-6 space-y-3 max-w-lg mx-auto w-full">
        <p className="text-lg font-bold text-gray-950 px-1 pb-1">설정</p>

        <SettingsClient
          name={name}
          email={user.email ?? ""}
          isEmailUser={isEmailUser}
          userId={user.id}
        />
      </main>
    </div>
  );
}
