"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

interface Props {
  name: string;
  email: string;
  isEmailUser: boolean;
  userId: string;
}

function SettingsRow({
  label,
  value,
  onClick,
  href,
  destructive,
  chevron = true,
}: {
  label: string;
  value?: string;
  onClick?: () => void;
  href?: string;
  destructive?: boolean;
  chevron?: boolean;
}) {
  const inner = (
    <div className="flex items-center justify-between px-4 py-3.5">
      <span className={`text-sm font-medium ${destructive ? "text-red-600" : "text-gray-800"}`}>
        {label}
      </span>
      <div className="flex items-center gap-2">
        {value && <span className="text-sm text-gray-400">{value}</span>}
        {chevron && (
          <svg className="w-4 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        )}
      </div>
    </div>
  );

  if (href) {
    return <Link href={href} className="block hover:bg-gray-50 transition-colors">{inner}</Link>;
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full text-left hover:bg-gray-50 transition-colors">
        {inner}
      </button>
    );
  }
  return <div>{inner}</div>;
}

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden divide-y divide-gray-100">
      {children}
    </div>
  );
}

function SectionLabel({ label }: { label: string }) {
  return <p className="text-xs font-semibold text-gray-400 px-1 pt-2 pb-1">{label}</p>;
}

export default function SettingsClient({ name, email, isEmailUser, userId }: Props) {
  const router = useRouter();
  const [editName, setEditName] = useState(false);
  const [nameValue, setNameValue] = useState(name);
  const [nameLoading, setNameLoading] = useState(false);

  const [editPw, setEditPw] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState("");

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const handleSaveName = async () => {
    if (!nameValue.trim()) return;
    setNameLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ data: { name: nameValue.trim() } });
    setNameLoading(false);
    if (error) {
      showToast("저장 실패: " + error.message);
    } else {
      setEditName(false);
      showToast("이름이 저장됐어요");
      router.refresh();
    }
  };

  const handleChangePw = async () => {
    if (newPw.length < 6) {
      setPwMsg("새 비밀번호는 6자 이상이어야 해요");
      return;
    }
    setPwLoading(true);
    setPwMsg("");
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setPwLoading(false);
    if (error) {
      setPwMsg(error.message);
    } else {
      setEditPw(false);
      setCurrentPw("");
      setNewPw("");
      showToast("비밀번호가 변경됐어요");
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    const supabase = createClient();
    await supabase.from("filing_sessions").delete().eq("user_id", userId);
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="space-y-1">
      {/* 계정 */}
      <SectionLabel label="계정" />
      <SectionCard>
        {/* 프로필 */}
        {!editName ? (
          <>
            <SettingsRow label="이름" value={nameValue} onClick={() => setEditName(true)} />
            <SettingsRow label="이메일" value={email} chevron={false} />
          </>
        ) : (
          <div className="px-4 py-4 space-y-3">
            <p className="text-sm font-semibold text-gray-700">이름 변경</p>
            <input
              value={nameValue}
              onChange={(e) => setNameValue(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-950"
              placeholder="이름을 입력하세요"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveName}
                disabled={nameLoading}
                className="flex-1 rounded-xl bg-[#32E7A9] border border-[#00C57D] py-2.5 text-sm font-bold text-[#171717] disabled:opacity-50"
              >
                {nameLoading ? "저장 중…" : "저장"}
              </button>
              <button
                type="button"
                onClick={() => { setEditName(false); setNameValue(name); }}
                className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600"
              >
                취소
              </button>
            </div>
          </div>
        )}

        {/* 비밀번호 변경 (이메일 가입자만) */}
        {isEmailUser && !editPw && (
          <SettingsRow label="비밀번호 변경" onClick={() => setEditPw(true)} />
        )}
        {isEmailUser && editPw && (
          <div className="px-4 py-4 space-y-3">
            <p className="text-sm font-semibold text-gray-700">비밀번호 변경</p>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-950"
              placeholder="새 비밀번호 (6자 이상)"
            />
            {pwMsg && <p className="text-xs text-red-600">{pwMsg}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleChangePw}
                disabled={pwLoading}
                className="flex-1 rounded-xl bg-[#1A202C] py-2.5 text-sm font-bold text-[#32E7A9] disabled:opacity-50"
              >
                {pwLoading ? "변경 중…" : "변경"}
              </button>
              <button
                type="button"
                onClick={() => { setEditPw(false); setNewPw(""); setPwMsg(""); }}
                className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600"
              >
                취소
              </button>
            </div>
          </div>
        )}
      </SectionCard>

      {/* 서비스 */}
      <SectionLabel label="서비스" />
      <SectionCard>
        <SettingsRow label="절세 가이드" href="/guide" />
        <SettingsRow label="세금 계산기" href="/calculator" />
      </SectionCard>

      {/* 지원 */}
      <SectionLabel label="고객 지원" />
      <SectionCard>
        <SettingsRow
          label="문의하기"
          href="mailto:help@cretax.co.kr"
        />
        <SettingsRow label="이용약관" href="#" />
        <SettingsRow label="개인정보처리방침" href="#" />
      </SectionCard>

      {/* 앱 정보 */}
      <SectionLabel label="앱 정보" />
      <SectionCard>
        <SettingsRow label="버전" value="v1.0.0" chevron={false} />
      </SectionCard>

      {/* 로그아웃 / 탈퇴 */}
      <div className="pt-1 space-y-1">
        <SectionCard>
          <SettingsRow label="로그아웃" destructive onClick={handleLogout} chevron={false} />
        </SectionCard>
        <SectionCard>
          <SettingsRow label="회원 탈퇴" destructive onClick={() => setShowDeleteConfirm(true)} chevron={false} />
        </SectionCard>
      </div>

      {/* 탈퇴 확인 모달 */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-5 pb-8">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4">
            <p className="text-base font-bold text-gray-950">정말 탈퇴하시겠어요?</p>
            <p className="text-sm text-gray-500 leading-6">
              신고 진행 내용과 모든 데이터가 영구적으로 삭제됩니다.
              이 작업은 되돌릴 수 없어요.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {deleteLoading ? "처리 중…" : "탈퇴하기"}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-bold text-gray-700"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 토스트 */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-gray-950 px-5 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* 면책 */}
      <p className="text-[10px] text-gray-400 text-center leading-5 pt-4 pb-6">
        본 서비스는 참고용이며 법적 효력이 없습니다.<br />
        정확한 신고를 위해 세무사 상담 또는 국세상담센터(126)를 권장합니다.
      </p>
    </div>
  );
}
