export interface VCardPayload {
  fullName: string;
  jobTitle?: string;
  companyName?: string;
  email?: string;
  phone?: string;
  url?: string;
  note?: string;
}

function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function buildVCardString(payload: VCardPayload): string {
  const parts = payload.fullName.trim().split(/\s+/).filter(Boolean);
  const lastName = parts.length > 1 ? parts[parts.length - 1] : "";
  const firstName = parts.length > 1 ? parts.slice(0, -1).join(" ") : (parts[0] ?? "");

  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCardValue(payload.fullName.trim())}`,
    `N:${escapeVCardValue(lastName)};${escapeVCardValue(firstName)};;;`,
  ];

  if (payload.companyName?.trim()) {
    lines.push(`ORG:${escapeVCardValue(payload.companyName.trim())}`);
  }
  if (payload.jobTitle?.trim()) {
    lines.push(`TITLE:${escapeVCardValue(payload.jobTitle.trim())}`);
  }
  if (payload.phone?.trim()) {
    lines.push(`TEL;TYPE=CELL:${payload.phone.trim()}`);
  }
  if (payload.email?.trim()) {
    lines.push(`EMAIL;TYPE=INTERNET:${payload.email.trim()}`);
  }
  if (payload.url?.trim()) {
    lines.push(`URL:${payload.url.trim()}`);
  }
  if (payload.note?.trim()) {
    lines.push(`NOTE:${escapeVCardValue(payload.note.trim())}`);
  }

  lines.push("END:VCARD");
  return `${lines.join("\r\n")}\r\n`;
}

export function downloadVCard(payload: VCardPayload): void {
  const content = buildVCardString(payload);
  const blob = new Blob([content], { type: "text/vcard;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const safeName =
    payload.fullName
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "business-card";

  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = `${safeName}.vcf`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
