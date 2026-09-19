import { NextResponse } from "next/server";
import { createSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(req: Request) {
  if (!isSupabaseConfigured())
    return NextResponse.json({ error: "Supabase belum disetting." }, { status: 400 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "File wajib." }, { status: 400 });
  if (!file.type.startsWith("image/"))
    return NextResponse.json({ error: "Hanya file gambar." }, { status: 400 });
  if (file.size > 2 * 1024 * 1024)
    return NextResponse.json({ error: "Maksimal 2MB." }, { status: 400 });

  const ext = file.type.includes("png") ? "png" : file.type.includes("webp") ? "webp" : "jpg";
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buf = Buffer.from(await file.arrayBuffer());

  const admin = createSupabaseAdmin();
  const { error } = await admin.storage.from("payment-proofs").upload(name, buf, {
    contentType: file.type,
    upsert: false,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Bucket private → simpan PATH saja di orders.proof_image_url.
  // Dashboard generate signed URL fresh tiap dibuka (lihat getProofUrlAction),
  // jadi link tidak kedaluwarsa seperti kalau menyimpan signed URL.
  return NextResponse.json({ url: name, path: name });
}
