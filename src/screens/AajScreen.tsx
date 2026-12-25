import { ArrowRight, BookOpenText, ClipboardCheck, Plus, ReceiptText } from "lucide-react";
import type { Bill, Customer, Product } from "../types";
import type { Lang, Translate } from "../i18n";
import { UNIT_KEYS } from "../i18n";
import { formatRupees, formatTimeShort, getExpiryStatus, isSameDay } from "../utils/format";
import { Btn, Card, EmptyState, SectionTitle } from "../components/ui";

interface AajScreenProps {
  t: Translate;
  lang: Lang;
  bills: Bill[];
  products: Product[];
  customers: Customer[];
  onNavigate: (tab: "aaj" | "bill" | "ginti" | "udhaar" | "stock" | "settings") => void;
}

export function AajScreen({ t, lang, bills, products, customers, onNavigate }: AajScreenProps) {
  const todayBills = bills.filter((bill) => isSameDay(bill.createdAt));
  const sales = todayBills.reduce((sum, bill) => sum + bill.totalSales, 0);
  const profit = todayBills.reduce((sum, bill) => sum + bill.totalProfit, 0);
  const pendingUdhaar = customers.reduce((sum, customer) => sum + Math.max(0, customer.balance), 0);
  const lowStock = products.filter((product) => product.stock <= product.lowThreshold).length;
  const expiring = products.filter((product) => {
    const status = getExpiryStatus(product.expiryDate).status;
    return status === "expired" || status === "soon";
  }).length;

  const dateLabel = new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "long",
  });
  const billsLabel = (n: number) => `${n} ${n === 1 ? t("billOne") : t("billMany")}`;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-[1.1] font-extrabold text-ink">{t("today")}</h1>
          <p className="text-[13px] font-medium text-ink-2 mt-1">{dateLabel}</p>
        </div>
        <Btn className="mt-1 min-h-[44px] px-4" onClick={() => onNavigate("bill")}>
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          {t("newBill")}
        </Btn>
      </div>

      <Card className="px-5 py-5 anim-rise">
        <p className="text-[12.5px] font-semibold text-ink-2">{t("todaySales")}</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <p className="text-[40px] leading-[1.05] font-extrabold text-ink num tracking-[-0.03em]">
            {formatRupees(sales)}
          </p>
          <div className="pb-1 text-right">
            <span className="inline-flex items-center rounded-full bg-green-soft px-2.5 py-1 text-[12px] font-bold text-green">
              {t("todayProfit")} {formatRupees(profit)}
            </span>
            <p className="mt-1.5 text-[12px] font-medium text-ink-2 num">{billsLabel(todayBills.length)}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 divide-x divide-line border-t border-line pt-3.5">
          {[
            { key: "creditDue", value: formatRupees(pendingUdhaar), tab: "udhaar" as const },
            { key: "lowStock", value: String(lowStock), tab: "stock" as const },
            { key: "expiringSoon", value: String(expiring), tab: "stock" as const },
          ].map((stat, index) => (
            <button
              key={stat.key}
              type="button"
              onClick={() => onNavigate(stat.tab)}
              className={`tap min-h-[52px] text-left ${index === 0 ? "pr-3" : "px-3"}`}
            >
              <span className="block text-[11.5px] font-semibold text-ink-2 leading-tight">
                {t(stat.key)}
              </span>
              <span className="mt-1 block text-[17px] font-bold text-ink num">{stat.value}</span>
            </button>
          ))}
        </div>
      </Card>

      {products.length === 0 ? (
        <Card className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-ink">{t("startSetupTitle")}</h2>
          <p className="mt-1.5 text-[13.5px] font-medium text-ink-2 leading-relaxed">
            {t("startSetupBody")}
          </p>
          <Btn className="mt-4" onClick={() => onNavigate("stock")}>
            {t("addItems")}
            <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
          </Btn>
        </Card>
      ) : null}

      <div className="space-y-2.5">
        <SectionTitle right={billsLabel(todayBills.length)}>{t("todayBills")}</SectionTitle>

        {todayBills.length === 0 ? (
          <EmptyState
            mark={<ReceiptText className="w-5 h-5" strokeWidth={2} />}
            title={t("emptyBillsTitle")}
            body={t("emptyBillsBody")}
            action={
              products.length === 0 ? (
                <Btn variant="secondary" onClick={() => onNavigate("stock")}>
                  {t("addItems")}
                </Btn>
              ) : (
                <Btn onClick={() => onNavigate("bill")}>{t("firstBill")}</Btn>
              )
            }
          />
        ) : (
          <div className="space-y-2">
            {todayBills.map((bill) => (
              <Card key={bill.id} flat className="px-4 py-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-bold text-ink num">#{bill.billNo}</span>
                      <span className="text-[12px] font-medium text-ink-2 num">
                        {formatTimeShort(bill.createdAt)}
                      </span>
                      <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-ink-2">
                        {bill.paymentMode === "Cash"
                          ? t("payCash")
                          : bill.paymentMode === "UPI"
                          ? t("payUpi")
                          : t("payCredit")}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] font-medium text-ink-2 truncate num">
                      {bill.customerName
                        ? bill.customerName
                        : `${bill.lines.length} ${t("items")} · ${t(
                            UNIT_KEYS[bill.lines[0]?.unit ?? "pcs"] ?? "pcs"
                          )}`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[16px] font-bold text-ink num">
                      {formatRupees(bill.totalSales)}
                    </div>
                    <div className="text-[11.5px] font-semibold text-green num">
                      {t("profitLabel")} {formatRupees(bill.totalProfit)}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 pb-2">
        {[
          { tab: "udhaar" as const, label: t("navCredit"), icon: BookOpenText },
          { tab: "ginti" as const, label: t("navCount"), icon: ClipboardCheck },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="tap card px-4 py-3 flex items-center gap-2.5 text-[13px] font-semibold text-ink"
            >
              <span className="w-8 h-8 rounded-full bg-berry-soft text-berry flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" strokeWidth={2} />
              </span>
              {item.label}
              <ArrowRight className="w-3.5 h-3.5 text-ink-2 ml-auto" strokeWidth={2} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
