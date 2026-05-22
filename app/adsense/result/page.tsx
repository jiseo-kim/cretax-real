"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";

function ResultInner() {
  const params = useSearchParams();

  useEffect(() => {
    const revenue = params.get("revenue");
    const error = params.get("error");

    if (!window.opener) {
      // 팝업이 아닌 경우 그냥 닫기
      window.close();
      return;
    }

    window.opener.postMessage(
      {
        type: "adsense_result",
        revenue: revenue !== null ? parseInt(revenue, 10) : null,
        error: error ?? null,
      },
      window.location.origin
    );

    window.close();
  }, [params]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-gray-500">애드센스 수익을 불러오는 중…</p>
        <p className="text-xs text-gray-300 mt-1">잠시 후 창이 닫힙니다.</p>
      </div>
    </div>
  );
}

export default function AdSenseResultPage() {
  return (
    <Suspense>
      <ResultInner />
    </Suspense>
  );
}
