import { randomUUID } from "node:crypto";
import { getGhl } from "@/lib/ghl/api";
import { fieldIds } from "@/lib/ghl/service";
import { FILE_FIELD } from "@/lib/app/mapper";
import { AppError, loadDraft } from "@/lib/app/service";
import { fail, json, limited, sessionFrom } from "@/lib/app/http";
import type { FileCat, UploadedFile } from "@/lib/app/types";

const MAX = 50 * 1024 * 1024;
const PDF_ONLY: FileCat[] = ["bizBankStatements"];

function sniff(b: Uint8Array): "pdf" | "jpg" | "png" | "heic" | null {
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "pdf";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  // HEIC/HEIF: ISO base media file, "ftyp" box at byte 4 with a heic-family brand
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
    const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
    if (["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"].includes(brand)) return "heic";
  }
  return null;
}

export async function POST(req: Request) {
  const rl = limited("upload", req, 10); if (rl) return rl;
  let appId: string | undefined;
  try {
    const form = await req.formData();
    const s = sessionFrom(form.get("session")); appId = s.applicationId;
    const cat = String(form.get("category")) as FileCat;
    const file = form.get("file");
    if (!(cat in FILE_FIELD)) throw new AppError(422, "Unknown document type.");
    if (!(file instanceof File)) throw new AppError(422, "Please choose a file.");
    if (file.size > MAX) throw new AppError(422, "That file is larger than 50 MB.");
    if (file.size === 0) throw new AppError(422, "That file is empty.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniff(bytes);
    if (!kind) throw new AppError(422, "Only PDF, JPG, PNG or HEIC files are accepted.");
    if (PDF_ONLY.includes(cat) && kind !== "pdf") throw new AppError(422, "This document must be a PDF.");
    if ((await loadDraft(s.contactId)).submitted) throw new AppError(409, "This application has already been submitted.", { submitted: true });

    const fieldId = (await fieldIds()).get(FILE_FIELD[cat]);
    if (!fieldId) throw new AppError(500, "Upload field is not set up yet.");
    const type = kind === "pdf" ? "application/pdf" : kind === "png" ? "image/png" : kind === "heic" ? "image/heic" : "image/jpeg";
    const { url } = await getGhl().uploadFile(s.contactId, fieldId, { name: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120), type, bytes });
    const out: UploadedFile = { id: randomUUID(), fileName: file.name.slice(0, 120), size: file.size, url, uploadedAt: new Date().toISOString() };
    return json({ file: out });
  } catch (e) { return fail(e, appId); }
}
