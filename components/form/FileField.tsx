"use client";
import { useRef, useState, type ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { useWizard } from "../wizard/context";
import type { AppValues, FileCat, UploadedFile } from "@/lib/app/types";

const MAX = 50 * 1024 * 1024;
interface Pending { key: string; name: string; progress: number; error?: string }

export function FileField({ category, label, required, multiple, pdfOnly, help, dropzone, photoLibrary }: {
  category: FileCat; label: string; required?: boolean; multiple?: boolean; pdfOnly?: boolean; help?: string; dropzone?: ReactNode; photoLibrary?: boolean;
}) {
  const { setValue, getValues, formState, control } = useFormContext<AppValues>();
  const { session } = useWizard();
  const files = (useWatch({ control, name: `files.${category}` as const }) as UploadedFile[] | undefined) ?? [];
  const [pending, setPending] = useState<Pending[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const id = `f-file-${category}`;
  const err = (formState.errors.files as Record<string, { message?: string }> | undefined)?.[category]?.message;
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  const setFiles = (next: UploadedFile[]) => setValue(`files.${category}` as const, next, { shouldDirty: true, shouldValidate: !!err });

  function upload(file: File, replacing: string | null) {
    const key = crypto.randomUUID();
    const fail = (m: string) => setPending((p) => p.map((x) => (x.key === key ? { ...x, error: m } : x)));
    setPending((p) => [...p, { key, name: file.name, progress: 0 }]);
    const ext = file.name.toLowerCase();
    const okType = pdfOnly ? /\.pdf$/.test(ext) : /\.(pdf|jpe?g|png|heic|heif)$/.test(ext);
    if (!okType) return fail(pdfOnly ? "This document must be a PDF." : "Only PDF, JPG, PNG or HEIC files are accepted.");
    if (file.size > MAX) return fail("That file is larger than 50 MB.");
    if (!session) return fail("Please complete your information first.");
    const fd = new FormData();
    fd.append("session", session); fd.append("category", category); fd.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/application/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && setPending((p) => p.map((x) => (x.key === key ? { ...x, progress: Math.round((e.loaded / e.total) * 100) } : x)));
    xhr.onerror = () => fail("Upload failed. Check your connection and try again.");
    xhr.onload = () => {
      let body: { file?: UploadedFile; error?: string } = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* ignore */ }
      if (xhr.status >= 200 && xhr.status < 300 && body.file) {
        setPending((p) => p.filter((x) => x.key !== key));
        if (/^image\/(jpeg|png)$/.test(file.type)) { const u = URL.createObjectURL(file); const fid = body.file.id; setPreviews((p) => ({ ...p, [fid]: u })); }
        const cur = (getValues(`files.${category}` as const) as UploadedFile[] | undefined) ?? [];
        setFiles(multiple && !replacing ? [...cur, body.file] : replacing ? cur.map((f) => (f.id === replacing ? body.file! : f)) : [body.file]);
      } else fail(body.error ?? "Upload failed. Please try again.");
    };
    xhr.send(fd);
  }

  function pick(list: FileList | null) {
    if (!list) return;
    const arr = Array.from(list);
    (multiple && !replaceId ? arr : arr.slice(0, 1)).forEach((f) => upload(f, replaceId));
    setReplaceId(null);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-2" data-field={id}>
      <label htmlFor={id} className="block font-semibold text-navy">{label}{required && <span className="text-red-600" aria-hidden="true"> *</span>}</label>
      {help && <p className="text-sm text-gray-600">{help}</p>}
      <ul className="space-y-2">
        {files.map((f) => (
          <li key={f.id} className="card flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="flex min-w-0 items-center gap-2 text-navy">
              {previews[f.id] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={previews[f.id]} alt="" className="h-10 w-10 rounded border object-cover" /> : <span aria-hidden="true" className="text-2xl">{/\.pdf$/i.test(f.fileName) ? "📄" : "🖼️"}</span>}
              <span className="truncate"><span className="text-green-700 font-bold" aria-label="Uploaded">✓</span> {f.fileName}</span>
            </span>
            <span className="flex gap-2">
              <button type="button" className="text-blue-700 underline" onClick={() => { setReplaceId(f.id); input.current?.click(); }}>Replace</button>
              <button type="button" className="text-red-700 underline" onClick={() => setFiles(files.filter((x) => x.id !== f.id))}>Remove</button>
            </span>
          </li>
        ))}
        {pending.map((p) => (
          <li key={p.key} className="card py-2">
            <div className="flex justify-between gap-2"><span className="truncate">{p.name}</span>
              {p.error ? <button type="button" className="text-red-700 underline" onClick={() => setPending((x) => x.filter((y) => y.key !== p.key))}>Dismiss</button> : <span>{p.progress}%</span>}</div>
            {p.error ? <p role="alert" className="text-sm text-red-700">{p.error}</p> : <div className="mt-1 h-2 rounded bg-gray-200" role="progressbar" aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${p.name}`}><div className="h-2 rounded bg-blue-700" style={{ width: `${p.progress}%` }} /></div>}
          </li>
        ))}
      </ul>
      {(multiple || files.length === 0) && (
        <div
          onDragOver={dropzone ? (e) => { e.preventDefault(); setOver(true); } : undefined}
          onDragLeave={dropzone ? () => setOver(false) : undefined}
          onDrop={dropzone ? (e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); } : undefined}
          className={dropzone ? `rounded-xl border-2 border-dashed p-6 text-center space-y-3 ${over ? "border-blue-700 bg-blue-50" : "border-gray-400"}` : ""}>
          {dropzone}
          <input ref={input} id={id} type="file" className="sr-only" accept={pdfOnly ? ".pdf,application/pdf" : ".pdf,.jpg,.jpeg,.png,.heic,.heif"} multiple={multiple} onChange={(e) => pick(e.target.files)} aria-describedby={`${id}-err`} />
          <button type="button" className="btn btn-blue" onClick={() => { setReplaceId(null); input.current?.click(); }}>{multiple ? (files.length ? "Add More Files" : "Choose Files") : "Choose File"}</button>
          {photoLibrary && <>
            <input ref={photoInput} type="file" className="sr-only" tabIndex={-1} accept="image/*,.heic,.heif" multiple onChange={(e) => pick(e.target.files)} aria-label="Select from photo library" />
            <button type="button" className="btn btn-blue ml-0 sm:ml-3" onClick={() => { setReplaceId(null); photoInput.current?.click(); }}>Select From Photo Library</button>
          </>}
        </div>
      )}
      {!multiple && files.length > 0 && <input ref={input} type="file" className="sr-only" tabIndex={-1} accept={pdfOnly ? ".pdf" : ".pdf,.jpg,.jpeg,.png,.heic,.heif"} onChange={(e) => pick(e.target.files)} aria-hidden="true" />}
      <p className="text-xs text-gray-600">{pdfOnly ? "PDF only, up to 50 MB." : "PDF, JPG, JPEG, PNG or HEIC, up to 50 MB each."}</p>
      <p id={`${id}-err`} role="alert" aria-live="polite" className="text-sm text-red-700">{err}</p>
    </div>
  );
}
