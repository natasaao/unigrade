import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import mammoth from "mammoth";
import { ApiError } from "@/lib/http";
import { ALLOWED_EXTENSIONS } from "@/shared/grading";

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR ?? "./uploads");
export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB ?? 10) * 1024 * 1024;

const MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
};

export function extensionOf(fileName: string) {
  return fileName.split(".").pop()?.toLowerCase() ?? "";
}

export function mimeFor(ext: string) {
  return MIME[ext] ?? "application/octet-stream";
}

export function validateFile(file: File) {
  const ext = extensionOf(file.name);
  if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new ApiError(400, `Dozvoljeni formati: ${ALLOWED_EXTENSIONS.join(", ")}`);
  }
  if (file.size === 0) throw new ApiError(400, "Fajl je prazan");
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, `Fajl je veci od ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`);
  }
  return ext;
}

export async function extractText(buffer: Buffer, ext: string): Promise<string> {
  try {
    if (ext === "txt") return buffer.toString("utf8");
    if (ext === "docx") {
      const { value } = await mammoth.extractRawText({ buffer });
      return value;
    }
    if (ext === "pdf") {
      const pdf = (await import("pdf-parse/lib/pdf-parse.js")).default;
      const data = await pdf(buffer);
      return data.text;
    }
  } catch (e) {
    console.error("Greska pri izvlacenju teksta", e);
  }
  return "";
}

export async function saveFile(buffer: Buffer, ext: string) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const storedName = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, storedName), buffer);
  return storedName;
}

export async function readStoredFile(storedName: string) {
  return fs.readFile(path.join(UPLOAD_DIR, path.basename(storedName)));
}

export async function removeFiles(storedNames: string[]) {
  await Promise.all(
    storedNames.map((n) => fs.rm(path.join(UPLOAD_DIR, path.basename(n)), { force: true })),
  );
}
