"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Ellipsis, type LucideIcon } from "lucide-react";

export type PanelMenuItem =
  | { label: string; icon?: LucideIcon; href: string; danger?: boolean }
  | { label: string; icon?: LucideIcon; onSelect: () => void; danger?: boolean };

export default function PanelMenu({ items, label = "More options", size = "md" }: { items: PanelMenuItem[]; label?: string; size?: "sm" | "md" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="menu-wrap" ref={ref}>
      <button
        type="button"
        className={`icon-btn${size === "sm" ? " icon-btn-sm" : ""} kebab`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Ellipsis size={18} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="menu"
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
          >
            {items.map((item) => {
              const Icon = item.icon;
              const content = (
                <>
                  {Icon && <Icon size={15} aria-hidden="true" />}
                  {item.label}
                </>
              );
              return "href" in item ? (
                <Link key={item.label} href={item.href} role="menuitem" className={item.danger ? "menu-danger" : ""} onClick={() => setOpen(false)}>
                  {content}
                </Link>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  className={item.danger ? "menu-danger" : ""}
                  onClick={() => {
                    setOpen(false);
                    item.onSelect();
                  }}
                >
                  {content}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
