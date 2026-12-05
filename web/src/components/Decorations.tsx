"use client";

import Tree from "./Tree";

// Small trees in the page gutters on wide screens. Decoration only: no clicks,
// hidden from screen readers, and it never sits over content.
export default function Decorations() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-0 hidden h-0 2xl:block">
      <div className="absolute bottom-3 left-5 flex items-end gap-1 opacity-90">
        <Tree size={64} delay={0} />
        <Tree size={42} delay={1.2} />
        <Tree size={28} delay={2.1} />
      </div>
      <div className="absolute bottom-3 right-5 flex items-end gap-1 opacity-90">
        <Tree size={30} delay={0.6} />
        <Tree size={46} delay={1.8} />
        <Tree size={60} delay={0.3} />
      </div>
    </div>
  );
}
