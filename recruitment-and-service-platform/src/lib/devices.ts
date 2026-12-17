export type DeviceInfo = {
  label: string;
  browser: string;
  os: string;
  kind: "desktop" | "mobile" | "tablet";
};

function major(ua: string, re: RegExp): string {
  const m = ua.match(re);
  return m?.[1] ? m[1].split(".")[0] : "";
}

/** Turns a raw User-Agent into a short, readable device label for the admin. */
export function parseDevice(ua?: string | null): DeviceInfo {
  const s = ua ?? "";

  let browser = "Navigateur inconnu";
  if (/Edg\//.test(s)) browser = `Edge ${major(s, /Edg\/([\d.]+)/)}`.trim();
  else if (/OPR\/|Opera/.test(s)) browser = `Opera ${major(s, /OPR\/([\d.]+)/)}`.trim();
  else if (/Firefox\/|FxiOS/.test(s))
    browser = `Firefox ${major(s, /(?:Firefox|FxiOS)\/([\d.]+)/)}`.trim();
  else if (/CriOS/.test(s)) browser = `Chrome iOS ${major(s, /CriOS\/([\d.]+)/)}`.trim();
  else if (/Chrome\//.test(s) && !/Chromium\//.test(s))
    browser = `Chrome ${major(s, /Chrome\/([\d.]+)/)}`.trim();
  else if (/Safari\//.test(s)) browser = `Safari ${major(s, /Version\/([\d.]+)/)}`.trim();

  let os = "Système inconnu";
  if (/Windows NT 10/.test(s)) os = "Windows 10/11";
  else if (/Windows NT 6\.3/.test(s)) os = "Windows 8.1";
  else if (/Windows/.test(s)) os = "Windows";
  else if (/Android/.test(s)) os = `Android ${major(s, /Android ([\d.]+)/)}`.trim();
  else if (/iPhone|iPad|iPod/.test(s)) {
    const m = s.match(/OS ([\d_]+)/);
    os = m ? `iOS ${m[1].replace(/_/g, ".")}` : "iOS";
  } else if (/Mac OS X/.test(s)) os = "macOS";
  else if (/Linux/.test(s)) os = "Linux";

  const kind: DeviceInfo["kind"] = /iPad|Tablet|Kindle/.test(s)
    ? "tablet"
    : /Mobi|Android|iPhone|iPod/.test(s)
      ? "mobile"
      : "desktop";

  return { browser, os, kind, label: `${browser} · ${os}` };
}
