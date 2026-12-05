"use client";

import { useEffect, useState } from "react";
import { money } from "@/lib/format";
import type { Pack } from "@/lib/packs";

export type PricedPack = Pack & { priceUsd: number | null; priceLocal: number | null };
export type PacksResponse = { currency: string; currencies: { code: string; label: string; symbol: string }[]; packs: PricedPack[] };

export function usePacks(currency: string) {
  const [data, setData] = useState<PacksResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setError(null);
    fetch(`/api/packs?currency=${currency}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Could not load prices");
        if (live) setData(j);
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [currency]);
  return { data, error };
}

export default function LivePacks() {
  const [currency, setCurrency] = useState("ngn");
  const { data, error } = usePacks(currency);
  return (
    <div className="mt-5">
      <div className="mb-4 flex flex-wrap gap-2">
        {(data?.currencies ?? [{ code: "ngn", label: "Naira", symbol: "₦" }]).map((c) => (
          <button key={c.code} onClick={() => setCurrency(c.code)} className="chip select-card" data-on={currency === c.code}>
            {c.code.toUpperCase()}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-[var(--color-down)]">{error}</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.packs ?? Array.from({ length: 6 }, () => null)).map((p, i) => (
          <div key={p?.key ?? i} className="rounded-2xl border border-[var(--color-line)] bg-white p-4">
            {p ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{p.name}</span>
                  <span className="chip">{p.symbol}</span>
                </div>
                <div className="mt-2 text-xl font-bold tabular-nums">{p.priceLocal != null ? money(p.priceLocal, data!.currency) : "n/a"}</div>
                <div className="mt-1 text-xs text-[var(--color-mute)]">{p.line}</div>
              </>
            ) : (
              <div className="h-[86px] animate-pulse rounded-xl bg-[var(--color-grid)]" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
