import { currencySymbol } from "./packs";

export function money(value: number, currency: string, opts: { compact?: boolean } = {}) {
  const sym = currencySymbol(currency);
  const abs = Math.abs(value);
  const digits = abs >= 100 ? 0 : abs >= 1 ? 2 : 4;
  const n = opts.compact && abs >= 1_000_000
    ? (value / 1_000_000).toFixed(2) + "M"
    : value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${sym}${n}`;
}

export function tokenAmount(value: number) {
  if (value === 0) return "0";
  const abs = Math.abs(value);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : abs >= 0.0001 ? 6 : 9;
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function pct(value: number) {
  if (Math.abs(value) < 0.00005) value = 0; // no "-0.00%"
  const s = (value * 100).toFixed(Math.abs(value) < 0.1 ? 2 : 1);
  return `${value >= 0 ? "+" : ""}${s}%`;
}

export function shortAddr(a: string) {
  return a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a;
}

export function dateLabel(unix: number) {
  return new Date(unix * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function countdownParts(secs: number) {
  const s = Math.max(0, Math.floor(secs));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
