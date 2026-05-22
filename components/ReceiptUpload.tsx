"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { UploadedFileInfo } from "./AiAnalysis";

interface LocalFile {
  name: string;
  path: string;
  size: number;
  mimeType: string;
}

interface ReceiptUploadProps {
  label: string;
  userId: string;
  category: string;
  onUpload: (info: UploadedFileInfo) => void;
  onDelete: (path: string) => void;
}

export default function ReceiptUpload({
  label,
  userId,
  category,
  onUpload,
  onDelete,
}: ReceiptUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const safeCategory = category
    .normalize("NFD")
    .replace(/[^\x00-\x7F]/g, "")
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_-]/g, "") || "etc";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setError("");
    setUploading(true);
    setProgress(20);

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
    const uuid = crypto.randomUUID();
    const path = `${userId}/${safeCategory}/${uuid}.${ext}`;

    try {
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from("receipts")
        .upload(path, file, { upsert: false });

      if (uploadError) throw uploadError;
      setProgress(90);

      const localFile: LocalFile = { name: file.name, path, size: file.size, mimeType: file.type };
      setFiles((prev) => [...prev, localFile]);
      onUpload({ label, category, name: file.name, path, mimeType: file.type });

      setProgress(100);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "업로드 실패");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 500);
    }
  };

  const handleDelete = async (target: LocalFile) => {
    const supabase = createClient();
    await supabase.storage.from("receipts").remove([target.path]);
    setFiles((prev) => prev.filter((f) => f.path !== target.path));
    onDelete(target.path);
  };

  const fmt = (b: number) =>
    b < 1024 * 1024 ? `${(b / 1024).toFixed(1)}KB` : `${(b / (1024 * 1024)).toFixed(1)}MB`;

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 transition-colors disabled:opacity-50"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-gray-100 flex items-center justify-center flex-shrink-0">
            {files.length > 0 ? (
              <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            )}
          </div>
          <span className="text-sm font-medium text-gray-800">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          {files.length > 0 && (
            <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
              {files.length}개
            </span>
          )}
          <span className="text-xs text-gray-400">{uploading ? "업로드 중..." : "파일 추가"}</span>
        </div>
      </button>

      {(uploading || progress > 0) && (
        <div className="h-1 bg-gray-100">
          <div className="h-full bg-[#32E7A9] transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      )}

      {files.length > 0 && (
        <div className="border-t border-gray-100 divide-y divide-gray-50">
          {files.map((f) => (
            <div key={f.path} className="flex items-center justify-between px-4 py-2.5 bg-gray-50">
              <div className="flex items-center gap-2 min-w-0">
                <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-700 truncate max-w-[180px]">{f.name}</p>
                  <p className="text-xs text-gray-400">{fmt(f.size)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(f)}
                className="ml-2 flex-shrink-0 text-gray-400 hover:text-red-500 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="px-4 py-2 text-xs text-red-600 bg-red-50 border-t border-red-100">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
