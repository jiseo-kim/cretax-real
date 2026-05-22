import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CretaxLogo from "@/components/CretaxLogo";
import ReceiptsDashboard, { FileItem, FilingSession } from "./ReceiptsDashboard";

export default async function ReceiptsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/receipts");

  // filing_sessions
  const { data: filingSessionRaw } = await supabase
    .from("filing_sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("year", 2025)
    .maybeSingle();

  const filingSession: FilingSession | null = filingSessionRaw
    ? {
        status: filingSessionRaw.status,
        current_step: filingSessionRaw.current_step,
        updated_at: filingSessionRaw.updated_at,
        form_data: filingSessionRaw.form_data ?? {},
      }
    : null;

  // Storage 파일 목록 + 공개 URL 사전 계산
  const allFiles: FileItem[] = [];
  const { data: topFiles } = await supabase.storage
    .from("receipts")
    .list(user.id, { limit: 200, sortBy: { column: "created_at", order: "desc" } });

  if (topFiles) {
    for (const item of topFiles) {
      if (item.metadata) {
        const path = `${user.id}/${item.name}`;
        const { data: urlData } = supabase.storage.from("receipts").getPublicUrl(path);
        allFiles.push({
          name: item.name,
          path,
          size: item.metadata.size ?? 0,
          created_at: item.created_at ?? "",
          category: "기타",
          publicUrl: urlData.publicUrl,
        });
      } else {
        const { data: subFiles } = await supabase.storage
          .from("receipts")
          .list(`${user.id}/${item.name}`, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
        if (subFiles) {
          for (const sub of subFiles) {
            if (sub.metadata) {
              const path = `${user.id}/${item.name}/${sub.name}`;
              const { data: urlData } = supabase.storage.from("receipts").getPublicUrl(path);
              allFiles.push({
                name: sub.name,
                path,
                size: sub.metadata.size ?? 0,
                created_at: sub.created_at ?? "",
                category: item.name || "기타",
                publicUrl: urlData.publicUrl,
              });
            }
          }
        }
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <header className="flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
        <Link
          href="/connect"
          className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-950"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          돌아가기
        </Link>
        <CretaxLogo size="sm" />
        <div className="w-16" />
      </header>

      <ReceiptsDashboard filingSession={filingSession} files={allFiles} />
    </div>
  );
}
