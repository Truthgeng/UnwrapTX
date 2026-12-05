// Shared artwork for link previews: a wrapped present on the Long Tail grid.
export const OG_SIZE = { width: 1200, height: 630 };

export function GiftCard({ title, line, chip }: { title: string; line: string; chip: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#FBF9F7",
        backgroundImage: "linear-gradient(#F0EDEA 2px, transparent 2px), linear-gradient(90deg, #F0EDEA 2px, transparent 2px)",
        backgroundSize: "60px 60px",
        padding: 64,
        fontFamily: "Inter",
        color: "#020817",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 34, fontWeight: 700 }}>
          <svg width="52" height="52" viewBox="0 0 32 32" fill="none">
            <rect x="1" y="1" width="30" height="30" rx="9" fill="#020817" />
            <path d="M16 15c-3.5-5-8-5-8-2s4.5 3 8 2Zm0 0c3.5-5 8-5 8-2s-4.5 3-8 2Z" stroke="#4bcc00" strokeWidth="2" strokeLinejoin="round" />
            <path d="M16 15l-4 9M16 15l4 9" stroke="#4bcc00" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Unwrap
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 640 }}>
          <div style={{ fontSize: 78, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>{title}</div>
          <div style={{ fontSize: 32, color: "#475569", lineHeight: 1.3 }}>{line}</div>
        </div>
        <div style={{ display: "flex" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#0D0C11", color: "#fff", borderRadius: 999, padding: "12px 22px", fontSize: 24 }}>
            <div style={{ width: 12, height: 12, borderRadius: 99, background: "linear-gradient(135deg, #CA9FF5, #55E9AB)" }} />
            {chip}
          </div>
        </div>
      </div>
      <div style={{ width: 400, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <div style={{ position: "absolute", width: 380, height: 380, borderRadius: 999, background: "#FAD84B", opacity: 0.55 }} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
          <div style={{ display: "flex", gap: 0, marginBottom: -6 }}>
            <div style={{ width: 70, height: 46, border: "14px solid #FF3A33", borderRadius: "50px 50px 8px 50px", transform: "rotate(-18deg)" }} />
            <div style={{ width: 70, height: 46, border: "14px solid #FF3A33", borderRadius: "50px 50px 50px 8px", transform: "rotate(18deg)" }} />
          </div>
          <div style={{ width: 300, height: 64, background: "#19412D", borderRadius: 14, display: "flex", justifyContent: "center" }}>
            <div style={{ width: 44, height: 64, background: "#FF3A33" }} />
          </div>
          <div style={{ width: 268, height: 190, background: "#4BCC00", borderRadius: "0 0 18px 18px", display: "flex", justifyContent: "center" }}>
            <div style={{ width: 44, height: 190, background: "#FF3A33" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Inter (OFL), bundled so previews match the site's type.
export async function ogFonts() {
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const dir = join(process.cwd(), "src/lib/og/fonts");
  const load = (w: number) => readFile(join(dir, `inter-latin-${w}-normal.woff`));
  const [r, b, x] = await Promise.all([load(400), load(700), load(800)]);
  return [
    { name: "Inter", data: r, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: b, weight: 700 as const, style: "normal" as const },
    { name: "Inter", data: x, weight: 800 as const, style: "normal" as const },
  ];
}
