"use client";

import { useState, useRef } from "react";
import { Upload, FileVideo, CheckCircle, AlertCircle, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface Props {
  matchId: string;
}

type UploadState = "idle" | "uploading" | "success" | "error";

export function ReplayUpload({ matchId }: Props) {
  const [state, setState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setState("uploading");
    setProgress(0);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("matchId", matchId);

    // 진행도 시뮬레이션
    const interval = setInterval(() => {
      setProgress((p) => Math.min(p + 10, 90));
    }, 200);

    try {
      const res = await fetch("/api/replay", {
        method: "POST",
        body: formData,
      });

      clearInterval(interval);
      setProgress(100);

      const data = await res.json();
      if (res.ok) {
        setState("success");
        setMessage(data.message);
      } else {
        setState("error");
        setMessage(data.error ?? "업로드 실패");
      }
    } catch {
      clearInterval(interval);
      setState("error");
      setMessage("네트워크 오류가 발생했습니다.");
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function reset() {
    setState("idle");
    setProgress(0);
    setMessage("");
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="card border-t-0 rounded-t-none p-4 bg-[rgb(18_22_29)]">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-medium flex items-center gap-2">
          <FileVideo className="w-4 h-4 text-brand-400" />
          리플레이 업로드
        </p>
        <p className="text-xs text-[rgb(139_148_158)]">.rofl, .mp4, .webm 지원 · 최대 500MB</p>
      </div>

      {state === "idle" && (
        <div
          onDrop={onDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
            isDragging
              ? "border-brand-500 bg-brand-500/10"
              : "border-[rgb(48_54_61)] hover:border-brand-500/50 hover:bg-brand-500/5"
          )}
        >
          <Upload className="w-8 h-8 text-[rgb(139_148_158)] mx-auto mb-2" />
          <p className="text-sm text-[rgb(139_148_158)]">
            파일을 드래그하거나 <span className="text-brand-400">클릭해서 업로드</span>
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".rofl,.mp4,.webm,.mov"
            className="hidden"
            onChange={onInputChange}
          />
        </div>
      )}

      {state === "uploading" && (
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-[rgb(139_148_158)]">
            <span>업로드 중...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-[rgb(33_38_45)] rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-500 rounded-full transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {state === "success" && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
          <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-green-400 font-medium">업로드 완료</p>
            <p className="text-xs text-[rgb(139_148_158)] mt-0.5">{message}</p>
          </div>
          <button onClick={reset} className="text-[rgb(139_148_158)] hover:text-[rgb(230_237_243)]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {state === "error" && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
          <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-red-400 font-medium">업로드 실패</p>
            <p className="text-xs text-[rgb(139_148_158)] mt-0.5">{message}</p>
          </div>
          <button onClick={reset} className="text-[rgb(139_148_158)] hover:text-[rgb(230_237_243)]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
