import { useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, ClipboardCheck, ReceiptText, TrendingUp } from "lucide-react";
import type { Bill, Customer, Product, TabId } from "../types";
import {
  formatQty,
  formatRupees,
  formatTimeShort,
  getExpiryStatus,
  isSameDay,
} from "../utils/format";

interface AajScreenProps {
  shopName: string;
  bills: Bill[];
  products: Product[];
  customers: Customer[];
  onNavigate: (tab: TabId) => void;
}

export function AajScreen({ shopName, bills, products, customers, onNavigate }: AajScreenProps) {
  const [openBillId, setOpenBillId] = useState<string | null>(null);

  const todayBills = bills.filter((b) => isSameDay(b.createdAt));
  const todaySales = todayBills.reduce((s, b) => s + b.totalSales, 0);
  const todayProfit = todayBills.reduce((s, b) => s + b.totalProfit, 0);

  const cashTotal = todayBills
    .filter((b) => b.paymentMode === "Cash")
    .reduce((s, b) => s + b.totalSales, 0);
  const upiTotal = todayBills
    .filter((b) => b.paymentMode === "UPI")
    .reduce((s, b) => s + b.totalSales, 0);
  const udhaarTotal = todayBills
    .filter((b) => b.paymentMode === "Udhaar")
    .reduce((s, b) => s + b.totalSales, 0);

  const pendingUdhaar = customers.reduce((s, c) => s + Math.max(0, c.balance), 0);
  const lowStockCount = products.filter((p) => p.stock <= p.lowThreshold).length;
  const expirySoonCount = products.filter((p) => {
    const st = getExpiryStatus(p.expiryDate).status;
    return st === "expired" || st === "soon";
  }).length;

  const profitPct = todaySales > 0 ? Math.round((todayProfit / todaySales) * 100) : 0;

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Top welcome + Demo note */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1c2420] leading-tight">
            {shopName}
          </h1>
          <p className="text-sm text-[#5a655f] mt-0.5">
            Aaj ka hisaab · Demo data is phone me
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("bill")}
          className="hidden sm:inline-flex min-h-[48px] px-5 rounded-full bg-[#1f6f5c] text-white font-semibold items-center gap-2 shadow-sm active:scale-95 transition-transform whitespace-nowrap"
        >
          <ReceiptText className="w-5 h-5" />
          Naya bill
        </button>
      </div>

      {/* Main layout: Hero Profit Card + Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Dominant focal anchor: Aaj ka profit */}
        <section className="lg:col-span-7 bg-[#1f6f5c] text-white rounded-3xl p-5 sm:p-6 shadow-lg shadow-[#1f6f5c]/15">
          <div className="flex items-center justify-between gap-2 text-[#d5ebe4] text-sm font-medium">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#f59e0b]" />
              Aaj ka profit
            </span>
            <span className="tabular-nums">
              {todayBills.length} bill · {profitPct}% margin
            </span>
          </div>

          <div className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight tabular-nums">
            {formatRupees(todayProfit)}
          </div>

          <div className="mt-1 text-sm text-[#d5ebe4] tabular-nums">
            Aaj ki kul bikri: <strong className="text-white">{formatRupees(todaySales)}</strong>
          </div>

          <div className="mt-5 pt-4 border-t border-white/15 grid grid-cols-3 gap-3 text-left">
            <div>
              <div className="text-xs text-[#c7e4dc]">Cash</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">{formatRupees(cashTotal)}</div>
            </div>
            <div>
              <div className="text-xs text-[#c7e4dc]">UPI</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">{formatRupees(upiTotal)}</div>
            </div>
            <div>
              <div className="text-xs text-[#fcd34d]">Udhaar</div>
              <div className="mt-0.5 text-lg font-bold text-[#fde68a] tabular-nums">
                {formatRupees(udhaarTotal)}
              </div>
            </div>
          </div>
        </section>

        {/* Quick actions + summary links */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate("bill")}
              className="min-h-[68px] soft-card rounded-2xl p-3.5 text-left flex flex-col justify-between bg-[#fef3c7] border border-[#f59e0b]/25 active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between text-[#92400e]">
                <ReceiptText className="w-5 h-5" />
                <ArrowRight className="w-4 h-4" />
              </div>
              <div className="font-display font-bold text-[15px] text-[#78350f] mt-2">
                Naya bill banao
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("ginti")}
              className="min-h-[68px] soft-card rounded-2xl p-3.5 text-left flex flex-col justify-between active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between text-[#1f6f5c]">
                <ClipboardCheck className="w-5 h-5" />
                <ArrowRight className="w-4 h-4" />
              </div>
              <div className="font-display font-bold text-[15px] text-[#1c2420] mt-2">
                Shaam ki ginti
              </div>
            </button>
          </div>

          <div className="soft-card rounded-3xl p-4 grid grid-cols-3 divide-x divide-[#ede6d7]">
            <button
              type="button"
              onClick={() => onNavigate("udhaar")}
              className="pr-2 text-left min-h-[56px] active:opacity-75"
            >
              <div className="text-xs text-[#5a655f]">Baki udhaar</div>
              <div className="mt-1 font-display text-lg font-bold text-[#b45309] tabular-nums">
                {formatRupees(pendingUdhaar)}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("stock")}
              className="px-3 text-left min-h-[56px] active:opacity-75"
            >
              <div className="text-xs text-[#5a655f]">Kam stock</div>
              <div className="mt-1 font-display text-lg font-bold text-[#1c2420] tabular-nums">
                {lowStockCount}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("stock")}
              className="pl-3 text-left min-h-[56px] active:opacity-75"
            >
              <div className="text-xs text-[#5a655f]">Jaldi expiry</div>
              <div className="mt-1 font-display text-lg font-bold text-[#b91c1c] tabular-nums">
                {expirySoonCount}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Today's bills */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-lg font-bold text-[#1c2420]">Aaj ke bills</h2>
          <span className="text-sm text-[#5a655f] tabular-nums">{todayBills.length} bills</span>
        </div>

        {todayBills.length === 0 ? (
          <div className="soft-card rounded-3xl p-8 text-center">
            <p className="font-semibold text-[#1c2420]">Abhi aaj ka koi bill nahi bana hai.</p>
            <p className="text-sm text-[#5a655f] mt-1">Pehla bill banane ke liye neeche tap karein.</p>
            <button
              type="button"
              onClick={() => onNavigate("bill")}
              className="mt-4 min-h-[48px] px-6 rounded-full bg-[#1f6f5c] text-white font-semibold"
            >
              Bill shuru karo
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {todayBills.map((bill) => {
              const isOpen = openBillId === bill.id;
              return (
                <div key={bill.id} className="soft-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenBillId(isOpen ? null : bill.id)}
                    className="w-full min-h-[68px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-[#faf6ee]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-semibold text-[15px] text-[#1c2420]">
                        <span className="tabular-nums">Bill #{bill.billNo}</span>
                        {bill.customerName && (
                          <span className="text-[#5a655f] font-medium truncate">
                            · {bill.customerName}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#5a655f] mt-0.5 tabular-nums">
                        {formatTimeShort(bill.createdAt)} · {bill.paymentMode} · {bill.lines.length} item
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <div className="font-display font-bold text-base text-[#1c2420] tabular-nums">
                          {formatRupees(bill.totalSales)}
                        </div>
                        <div className="text-xs font-semibold text-[#1f6f5c] tabular-nums">
                          Profit {formatRupees(bill.totalProfit)}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-[#5a655f]" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-[#5a655f]" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-3.5 pt-1 border-t border-[#f0e9da] bg-[#fcfaf5] space-y-1.5">
                      {bill.lines.map((line) => {
                        const lp = (line.salesPrice - line.purchasePrice) * line.quantity;
                        return (
                          <div
                            key={line.lineId}
                            className="flex items-center justify-between gap-2 text-sm py-1"
                          >
                            <div className="min-w-0 text-[#1c2420]">
                              <span className="font-medium">{line.name}</span>
                              <span className="text-[#5a655f] text-xs ml-1.5 tabular-nums">
                                {formatQty(line.quantity)} × {formatRupees(line.salesPrice)}
                              </span>
                            </div>
                            <div className="shrink-0 text-right tabular-nums">
                              <span className="font-semibold text-[#1c2420]">
                                {formatRupees(line.salesPrice * line.quantity)}
                              </span>
                              <span className="text-xs text-[#1f6f5c] ml-2">
                                (+{formatRupees(lp)})
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      <div className="pt-2 border-t border-[#e8e0cf] flex justify-between text-xs text-[#5a655f] tabular-nums">
                        <span>Kul kharida: {formatRupees(bill.totalCost)}</span>
                        <span className="font-semibold text-[#1f6f5c]">
                          Is bill me profit: {formatRupees(bill.totalProfit)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
