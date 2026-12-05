"use client";

import { useState } from "react";

export type SafetyReport = {
  address: string;
  name: string;
  symbol: string;
  image: string | null;
  priceUsd: number | null;
  verdict: "blocked" | "high-risk";
  checks: { key: string; label: string; pass: boolean | null; detail: string }[];
};

export default function TokenCheck({ onResult, selected }: { onResult: (r: SafetyReport | null) => void; selected: boolean }) {
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<SafetyReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    setReport(null);
    onResult(null);
    try {
      const r = await fetch(`/api/token-check?address=${encodeURIComponent(address.trim())}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Check failed");
      setReport(j);
      onResult(j);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input className="field font-mono text-sm" placeholder="Paste a Solana token address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <button className="btn btn-ghost" disabled={busy || address.trim().length < 32} onClick={run}>
          {busy ? "Checking…" : "Check token"}
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-[var(--color-down)]">{error}</p>}
      {report && (
        <div className={`mt-4 rounded-2xl border p-4 ${report.verdict === "blocked" ? "border-[rgba(229,72,77,0.5)]" : selected ? "border-[rgba(233,185,73,0.75)] bg-[rgba(233,185,73,0.07)]" : "border-[var(--color-line)]"}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {report.image && <img src={report.image} alt="" className="h-7 w-7 rounded-full" />}
              <span className="font-semibold">{report.name}</span>
              <span className="chip">{report.symbol}</span>
            </div>
            <span
              className="chip"
              style={report.verdict === "blocked" ? { color: "#ffb3b5", borderColor: "rgba(229,72,77,0.5)" } : { color: "var(--color-gold-2)", borderColor: "rgba(233,185,73,0.5)" }}
            >
              {report.verdict === "blocked" ? "Blocked" : "High risk"}
            </span>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm">
            {report.checks.map((c) => (
              <li key={c.key} className="flex items-start gap-2">
                <span aria-hidden className="mt-0.5 w-4 text-center" style={{ color: c.pass === true ? "var(--color-up)" : c.pass === false ? "var(--color-down)" : "var(--color-mute)" }}>
                  {c.pass === true ? "✓" : c.pass === false ? "✕" : "?"}
                </span>
                <span>
                  {c.label} <span className="text-[var(--color-mute)]">{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[var(--color-dim)]">
            {report.verdict === "blocked"
              ? "This token cannot be wrapped. A gift should never be something that can be rugged or frozen."
              : "This token passed. It will be labelled high risk for you and the person who opens it."}{" "}
            Checks run on Coingecko onchain data; the verdict is Unwrap&apos;s.
          </p>
        </div>
      )}
    </div>
  );
}
