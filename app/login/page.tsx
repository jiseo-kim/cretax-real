"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Disclaimer from "@/components/Disclaimer";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import CretaxLogo from "@/components/CretaxLogo";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginShell />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const redirectTo = searchParams.get("next") || "/connect";
  const configured = isSupabaseConfigured();

  const handleGoogleLogin = async () => {
    if (!configured) {
      setError("Supabase 환경변수를 먼저 설정해 주세요.");
      return;
    }
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`
            : undefined,
      },
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!configured) {
      setError("Supabase URL과 Publishable Key 환경변수를 먼저 설정해 주세요.");
      return;
    }

    if (password.length < 6) {
      setError("비밀번호는 6자 이상 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    const supabase = createClient();

    const result =
      mode === "signup"
        ? await supabase.auth.signUp({
            email: email.trim().toLowerCase(),
            password,
            options: {
              data: { name: name.trim() },
              emailRedirectTo:
                typeof window !== "undefined"
                  ? `${window.location.origin}${redirectTo}`
                  : undefined,
            },
          })
        : await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
          });

    setIsSubmitting(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    if (mode === "signup" && !result.data.session) {
      setMessage("가입 확인 메일을 보냈습니다. 메일 인증 후 로그인해 주세요.");
      return;
    }

    router.push(redirectTo);
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
        <Link href="/">
          <CretaxLogo size="sm" />
        </Link>
        <Link href="/" className="text-sm font-medium text-gray-500 hover:text-gray-950">
          홈
        </Link>
      </header>

      <main className="flex flex-1 flex-col justify-center px-5 py-10">
        <LoginShell>
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-gray-950">
              {mode === "login" ? "로그인" : "회원가입"}
            </h1>
          </div>

          {!configured && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-800">
              실제 로그인을 사용하려면 `.env.local`에
              `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를
              설정해 주세요.
            </div>
          )}

          {/* 구글 OAuth */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="mb-5 w-full flex items-center justify-center gap-2.5 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Google 계정으로 계속하기
          </button>

          <div className="relative mb-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-gray-400">또는 이메일로</span>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-2 rounded-lg border border-gray-200 p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`rounded-md py-2 text-sm font-semibold ${
                mode === "login" ? "bg-gray-950 text-white" : "text-gray-500"
              }`}
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`rounded-md py-2 text-sm font-semibold ${
                mode === "signup" ? "bg-gray-950 text-white" : "text-gray-500"
              }`}
            >
              회원가입
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <label className="block">
                <span className="text-sm font-semibold text-gray-700">이름</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-gray-950"
                  placeholder="예: 김크리에이터"
                />
              </label>
            )}

            <label className="block">
              <span className="text-sm font-semibold text-gray-700">이메일</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-gray-950"
                placeholder="you@example.com"
                required
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-gray-700">비밀번호</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-gray-950"
                placeholder="6자 이상"
                required
              />
            </label>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
            {message && (
              <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-[#32E7A9] border border-[#00C57D] px-4 py-3 text-sm font-semibold text-[#1A202C] hover:bg-[#00C57D] disabled:bg-gray-200 disabled:text-gray-400 disabled:border-gray-200 transition-colors"
            >
              {isSubmitting
                ? "처리 중"
                : mode === "login"
                  ? "로그인하고 시작"
                  : "가입하고 시작"}
            </button>
          </form>
        </LoginShell>
      </main>

      <Disclaimer />
    </div>
  );
}

function LoginShell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-sm">
      {children ?? (
        <div>
          <h1 className="text-2xl font-bold text-gray-950">로그인</h1>
          <p className="mt-2 text-sm leading-6 text-gray-600">로그인 화면을 불러오는 중입니다.</p>
        </div>
      )}
    </div>
  );
}
