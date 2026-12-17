export type FormState = { ok?: string; error?: string };

export type FormAction = (prev: FormState, formData: FormData) => Promise<FormState>;

export function field(fd: FormData, name: string, max = 300): string {
  const value = fd.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function intField(fd: FormData, name: string): number {
  const n = Number.parseInt(field(fd, name, 12), 10);
  return Number.isFinite(n) ? n : 0;
}

export function checked(fd: FormData, name: string): boolean {
  return fd.get(name) === "on";
}
