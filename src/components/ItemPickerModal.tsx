import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { Product } from "../types";
import { ProductThumb } from "./ProductThumb";
import { formatRupees } from "../utils/format";

interface ItemPickerModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  products: Product[];
  onClose: () => void;
  onSelect: (product: Product) => void;
}

export function ItemPickerModal({
  open,
  title,
  subtitle,
  products,
  onClose,
  onSelect,
}: ItemPickerModalProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 50);
    return products
      .filter((p) => {
        const hay = `${p.name} ${p.brand} ${p.category} ${(p.aliases ?? []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 60);
  }, [products, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[85vh] bg-[#faf6ee] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#d5cdbc] rounded-full mx-auto mt-3 sm:hidden" />

        <div className="flex items-start justify-between gap-3 px-4 pt-3 pb-3 border-b border-[#e8e0cf]">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-[#1c2420] truncate">{title}</h3>
            {subtitle && (
              <p className="text-sm text-[#5a655f] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Band karo"
            className="min-h-[44px] min-w-[44px] rounded-full bg-white flex items-center justify-center text-[#1c2420] shadow-sm active:scale-95 transition-transform"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 bg-[#faf6ee]">
          <div className="relative">
            <Search className="w-5 h-5 text-[#5a655f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Item ka naam ya brand khojo..."
              autoFocus
              className="w-full min-h-[48px] pl-11 pr-4 rounded-full bg-white text-[15px] text-[#1c2420] placeholder:text-[#7c8781] shadow-sm border border-[#e5decb] focus:outline-none focus:ring-2 focus:ring-[#1f6f5c]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-2">
          {filtered.length === 0 ? (
            <div className="soft-card rounded-2xl p-6 text-center text-[#5a655f]">
              Koi item nahi mila. Dusra naam type karein.
            </div>
          ) : (
            filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelect(p);
                  setQuery("");
                }}
                className="w-full min-h-[64px] soft-card rounded-2xl p-2.5 flex items-center gap-3 text-left active:scale-[0.99] transition-transform hover:bg-[#fcfaf5]"
              >
                <ProductThumb product={p} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[15px] text-[#1c2420] truncate">{p.name}</div>
                  <div className="text-xs text-[#5a655f] mt-0.5 tabular-nums">
                    Sales {formatRupees(p.salesPrice)} · Kharida {formatRupees(p.purchasePrice)} · Stock {p.stock}
                  </div>
                </div>
                <span className="shrink-0 px-3 py-2 rounded-full bg-[#e7f2ef] text-[#1f6f5c] text-xs font-bold whitespace-nowrap">
                  Chuno
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
