"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { appUrl } from "@/lib/supabase-client";

export function qrLink(code: string) {
  const base =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  void appUrl;
  return `${base}/o/${encodeURIComponent(code)}`;
}

export function QrImage({ code, size = 160 }: { code: string; size?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    QRCode.toDataURL(qrLink(code), { width: size, margin: 1 }).then(setSrc).catch(() => {});
  }, [code, size]);
  if (!src) return <div style={{ width: size, height: size }} className="bg-mist-100" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={code} width={size} height={size} className="rounded-xl bg-white" />;
}

export async function downloadQr(code: string) {
  const url = await QRCode.toDataURL(qrLink(code), { width: 800, margin: 2 });
  const a = document.createElement("a");
  a.href = url;
  a.download = `QR-${code}.png`;
  a.click();
}
