import QRCode from "qrcode";

export async function generateBatchQrDataUrl(qrToken: string, baseUrl?: string): Promise<string> {
  const origin =
    baseUrl ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
  const verifyUrl = `${origin.replace(/\/$/, "")}/verify/${encodeURIComponent(qrToken)}`;
  return QRCode.toDataURL(verifyUrl, {
    width: 240,
    margin: 2,
    color: {
      dark: "#123C32",
      light: "#FFFFFF",
    },
  });
}
