"use client";

import { useRef, useState, type DragEvent } from "react";
import { fmtSize } from "@/lib/api";
import { ALLOWED_EXTENSIONS, MAX_UPLOAD_MB } from "@/shared/grading";

type Props = {
  file: File | null;
  onChange: (file: File | null) => void;
};

// Drag & drop zona za upload sa validacijom formata i velicine na klijentu
export default function FileDropzone({ file, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function accept(f: File | undefined) {
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
      setError(`Dozvoljeni formati: ${ALLOWED_EXTENSIONS.join(", ")}`);
      return;
    }
    if (f.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setError(`Fajl je veci od ${MAX_UPLOAD_MB} MB`);
      return;
    }
    setError(null);
    onChange(f);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    accept(e.dataTransfer.files?.[0]);
  }

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors
          ${dragging ? "border-indigo-500 bg-indigo-50" : "border-slate-300 bg-white hover:bg-slate-50"}`}
      >
        <input ref={inputRef} type="file" hidden accept=".pdf,.docx,.txt"
          onChange={(e) => accept(e.target.files?.[0])} />
        {file ? (
          <>
            <p className="font-medium text-slate-800">{file.name}</p>
            <p className="text-sm text-slate-500">{fmtSize(file.size)}</p>
            <button type="button" className="mt-2 text-sm text-red-600 hover:underline"
              onClick={(e) => { e.stopPropagation(); onChange(null); }}>
              Ukloni fajl
            </button>
          </>
        ) : (
          <>
            <p className="font-medium text-slate-700">Prevucite fajl ovde ili kliknite za izbor</p>
            <p className="text-sm text-slate-500">PDF, DOCX ili TXT, najvise {MAX_UPLOAD_MB} MB</p>
          </>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
