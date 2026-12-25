import { useMemo, useState } from "react";
import { Check, Minus, Plus, Search, X } from "lucide-react";
import type { Bill, Product } from "../types";
import { ProductThumb } from "./ProductThumb";
import { formatQty, formatRupees, getBilledQtyMap } from "../utils/format";

interface GintiScreenProps {
  products: Product[];
  bills: Bill[];
  draftGinti: Record<string, number>;
  onUpdateDraft: (productId: string, counted: number) => void;
  onSaveGinti: () => { extraUnits: number; extraSales: number; extraProfit: number; updatedCount: number };
}

type GintiFilter = "changed" | "billed" | "low" | "all";

export function GintiScreen({
  products,
  bills,
  draftGinti,
  onUpdateDraft,
  onSaveGinti,
}: GintiScreenProps) {
  const [filter, setFilter] = useState<GintiFilter>("changed");
  const [search, setSearch] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const billedMap = useMemo(() => getBilledQtyMap(bills), [bills]);

  const rows = useMemo(() => {
    return products.map((p) => {
      const hasDraft = Object.prototype.hasOwnProperty.call(draftGinti, p.id);
      const counted = hasDraft ? draftGinti[p.id] : p.stock;
      const billedToday = billedMap[p.id] ?? 0;
      const soldTotal = Math.round((p.openingStock + p.receivedToday - counted) * 100) / 100;
      const extraSold = Math.round((soldTotal - billedToday) * 100) / 100;
      const extraSales = extraSold > 0 ? extraSold * p.salesPrice : 0;
      const extraProfit = extraSold > 0 ? extraSold * (p.salesPrice - p.purchasePrice) : 0;
      return {
        product: p,
        hasDraft,
        counted,
        billedToday,
        soldTotal,
        extraSold,
        extraSales,
        extraProfit,
      };
    });
  }, [products, draftGinti, billedMap]);

  const summary = useMemo(() => {
    const countedItems = rows.filter((r) => r.hasDraft).length;
    const extraUnits = rows.reduce((s, r) => s + (r.extraSold > 0 ? r.extraSold : 0), 0);
    const extraSales = rows.reduce((s, r) => s + r.extraSales, 0);
    const extraProfit = rows.reduce((s, r) => s + r.extraProfit, 0);
    return { countedItems, extraUnits, extraSales, extraProfit };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "changed" && !(r.hasDraft || r.extraSold !== 0 || r.billedToday > 0)) {
        return false;
      }
      if (filter === "billed" && r.billedToday <= 0) return false;
      if (filter === "low" && r.counted > r.product.lowThreshold) return false;
      if (!q) return true;
      const hay = `${r.product.name} ${r.product.brand} ${r.product.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rows, filter, search]);

  function handleSave() {
    const res = onSaveGinti();
    setSavedMsg(
      `Ginti save ho gayi! ${res.updatedCount} item ka stock update hua · Extra bika ${formatQty(res.extraUnits)} (Profit ${formatRupees(res.extraProfit)})`
    );
    window.setTimeout(() => setSavedMsg(null), 4000);
  }

  return (
    <div className="space-y-4">
      {savedMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md bg-[#1f6f5c] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-sm font-semibold">
          <Check className="w-5 h-5 text-[#fcd34d] shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <div>
        <h1 className="font-display text-2xl font-bold text-[#1c2420]">Shaam ki ginti</h1>
        <p className="text-sm text-[#5a655f] mt-0.5">
          Bika = Shuru + Aaya − Ginti. Jo bill me nahi chadha wo yahan dikh jayega.
        </p>
      </div>

      {/* Summary card */}
      <section className="bg-[#1f6f5c] text-white rounded-3xl p-5 shadow-lg shadow-[#1f6f5c]/15 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <div className="text-xs text-[#c7e4dc]">Extra bika (bina bill)</div>
          <div className="font-display text-3xl font-bold mt-1 tabular-nums">
            {formatQty(summary.extraUnits)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#c7e4dc]">Extra bikri ₹</div>
          <div className="font-display text-3xl font-bold mt-1 tabular-nums">
            {formatRupees(summary.extraSales)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#fde68a]">Extra profit ₹</div>
          <div className="font-display text-3xl font-bold mt-1 text-[#fde68a] tabular-nums">
            {formatRupees(summary.extraProfit)}
          </div>
        </div>
        <div className="flex flex-col justify-between items-start lg:items-end">
          <div className="text-xs text-[#c7e4dc] tabular-nums">
            {summary.countedItems} item gina gaya
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="mt-2 min-h-[46px] px-5 rounded-full bg-[#f59e0b] text-[#1c2420] font-display font-bold text-sm shadow active:scale-95 transition-transform whitespace-nowrap"
          >
            Ginti save karo
          </button>
        </div>
      </section>

      {/* Search + filter pills */}
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#5a655f] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ginti ke liye item khojo..."
            className="w-full min-h-[48px] pl-12 pr-10 rounded-full bg-white text-[15px] shadow-sm border border-[#e5decb] focus:outline-none focus:ring-2 focus:ring-[#1f6f5c]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              ["changed", "Badle / Bill hue"],
              ["billed", "Bill hue aaj"],
              ["low", "Kam stock"],
              ["all", `Sab (${products.length})`],
            ] as Array<[GintiFilter, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 ${
                filter === id
                  ? "bg-[#1f6f5c] text-white"
                  : "bg-white text-[#1c2420] border border-[#e5decb]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Item count rows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {filtered.map(({ product: p, counted, billedToday, soldTotal, extraSold, extraProfit }) => {
          const step = p.allowHalf ? 0.5 : 1;
          return (
            <div key={p.id} className="soft-card rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <ProductThumb product={p} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[15px] text-[#1c2420] truncate">{p.name}</div>
                  <div className="text-xs text-[#5a655f] tabular-nums mt-0.5">
                    Shuru {formatQty(p.openingStock)} · Aaya {formatQty(p.receivedToday)} · Bill me{" "}
                    <strong className="text-[#1c2420]">{formatQty(billedToday)}</strong>
                  </div>
                </div>
                <div
                  className={`text-right shrink-0 text-xs font-bold tabular-nums ${
                    extraSold > 0
                      ? "text-[#b45309]"
                      : extraSold < 0
                      ? "text-[#b91c1c]"
                      : "text-[#1f6f5c]"
                  }`}
                >
                  {extraSold > 0
                    ? `+${formatQty(extraSold)} extra`
                    : extraSold < 0
                    ? `${formatQty(extraSold)} kam`
                    : "Match hai"}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#f0e9da]">
                <div className="text-xs text-[#5a655f] tabular-nums">
                  Kul bika: <strong className="text-[#1c2420]">{formatQty(soldTotal)} {p.unit}</strong>
                  {extraSold > 0 && (
                    <span className="ml-2 text-[#1f6f5c] font-semibold">
                      (+{formatRupees(extraProfit)} profit)
                    </span>
                  )}
                </div>

                {/* Big 44px counted stepper */}
                <div className="flex items-center gap-1.5 bg-[#faf6ee] rounded-full border border-[#e5decb] p-0.5">
                  <span className="text-xs font-medium text-[#5a655f] pl-2.5">Ginti:</span>
                  <button
                    type="button"
                    onClick={() => onUpdateDraft(p.id, Math.max(0, counted - step))}
                    aria-label="Ginti kam karo"
                    className="min-h-[44px] min-w-[44px] rounded-full bg-white flex items-center justify-center shadow-sm active:scale-95"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min="0"
                    step={step}
                    value={counted}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val) && val >= 0) {
                        onUpdateDraft(p.id, val);
                      }
                    }}
                    className="w-14 min-h-[40px] text-center font-display font-bold text-base bg-transparent tabular-nums text-[#1c2420] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateDraft(p.id, counted + step)}
                    aria-label="Ginti badhao"
                    className="min-h-[44px] min-w-[44px] rounded-full bg-[#1f6f5c] text-white flex items-center justify-center active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
