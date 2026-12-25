import { useMemo, useState } from "react";
import { BookOpenText, Search, UserPlus, X } from "lucide-react";
import type { Customer } from "../types";
import type { Translate } from "../i18n";
import { Btn, Card, EmptyState, Field, inputClass, Sheet } from "../components/ui";
import { formatDateShort, formatRupees } from "../utils/format";

interface UdhaarScreenProps {
  t: Translate;
  customers: Customer[];
  onAddCustomer: (name: string, phone: string, village: string) => Customer;
  onRecordPayment: (customerId: string, amount: number, mode: "Cash" | "UPI") => void;
  onToast: (message: string) => void;
}

export function UdhaarScreen({ t, customers, onAddCustomer, onRecordPayment, onToast }: UdhaarScreenProps) {
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [village, setVillage] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState<"Cash" | "UPI">("Cash");

  const totalDue = customers.reduce((sum, customer) => sum + Math.max(0, customer.balance), 0);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return customers
      .filter((customer) =>
        query ? `${customer.name} ${customer.phone} ${customer.village}`.toLowerCase().includes(query) : true
      )
      .sort((a, b) => b.balance - a.balance);
  }, [customers, search]);

  const openCustomer = customers.find((customer) => customer.id === openId) ?? null;

  function submitCustomer() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const customer = onAddCustomer(trimmed, phone.trim(), village.trim());
    setName("");
    setPhone("");
    setVillage("");
    setAddOpen(false);
    onToast(t("customerSaved"));
    setOpenId(customer.id);
  }

  function submitPayment() {
    if (!openCustomer) return;
    const amount = Number(payAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    onRecordPayment(openCustomer.id, amount, payMode);
    onToast(t("paymentSaved", { amt: formatRupees(amount) }));
    setPayAmount("");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] leading-[1.1] font-extrabold text-ink">{t("creditTitle")}</h1>
          <p className="text-[13px] text-ink-2 mt-0.5 num">
            {t("totalDue")}: <strong className="text-ink">{formatRupees(totalDue)}</strong>
          </p>
        </div>
        <Btn className="min-h-[44px] px-4" onClick={() => setAddOpen(true)}>
          <UserPlus className="w-4 h-4" />
          {t("addCustomer")}
        </Btn>
      </div>

      {customers.length === 0 ? (
        <EmptyState
          mark={<BookOpenText className="w-6 h-6" />}
          title={t("emptyCreditTitle")}
          body={t("emptyCreditBody")}
          action={<Btn onClick={() => setAddOpen(true)}>{t("addCustomer")}</Btn>}
        />
      ) : (
        <>
          <div className="relative">
            <Search className="w-5 h-5 text-ink-2 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("search")}
              className={`${inputClass} pl-12`}
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={t("close")}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface-2 text-ink-2 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>

          <div className="space-y-2">
            {filtered.map((customer) => (
              <button
                key={customer.id}
                type="button"
                onClick={() => {
                  setOpenId(customer.id);
                  setPayAmount("");
                  setPayMode("Cash");
                }}
                className="tap w-full card px-4 py-3 flex items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-ink truncate">{customer.name}</p>
                  <p className="text-[12px] text-ink-2 truncate">
                    {[customer.village, customer.phone].filter(Boolean).join(" · ") ||
                      t("entriesCount", { n: customer.entries.length })}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-[15px] font-bold num ${customer.balance > 0 ? "text-berry" : "text-green"}`}>
                    {formatRupees(customer.balance)}
                  </p>
                  <p className="text-[11px] text-ink-2">
                    {customer.balance > 0 ? t("due") : t("settled")}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title={t("newCustomerTitle")}>
        <div className="space-y-3">
          <Field label={t("custName")}>
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
          </Field>
          <Field label={t("custPhone")}>
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              inputMode="tel"
              className={inputClass}
            />
          </Field>
          <Field label={t("custVillage")}>
            <input value={village} onChange={(event) => setVillage(event.target.value)} className={inputClass} />
          </Field>
          <Btn full size="lg" onClick={submitCustomer} disabled={!name.trim()}>
            {t("saveCustomer")}
          </Btn>
        </div>
      </Sheet>

      <Sheet open={Boolean(openCustomer)} onClose={() => setOpenId(null)} title={openCustomer?.name ?? ""}>
        {openCustomer ? (
          <div className="space-y-4">
            <Card flat className="px-4 py-3 bg-surface-2">
              <p className="text-[12px] text-ink-2">{t("totalDue")}</p>
              <p className="text-[24px] font-bold text-ink num">{formatRupees(openCustomer.balance)}</p>
            </Card>

            <div className="rounded-2xl border border-line px-3 py-3 space-y-2">
              <p className="text-[13px] font-semibold text-ink">{t("recordPayment")}</p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  value={payAmount}
                  onChange={(event) => setPayAmount(event.target.value)}
                  placeholder={t("amount")}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(["Cash", "UPI"] as Array<"Cash" | "UPI">).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPayMode(mode)}
                    className={`tap min-h-[44px] rounded-2xl text-[14px] font-semibold border ${
                      payMode === mode ? "bg-berry text-white border-berry" : "bg-surface text-ink border-line"
                    }`}
                  >
                    {mode === "Cash" ? t("cash") : t("upi")}
                  </button>
                ))}
              </div>
              <Btn full onClick={submitPayment} disabled={!Number(payAmount)}>
                {t("recordPayment")}
              </Btn>
            </div>

            <div>
              <p className="text-[13px] font-semibold text-ink mb-2">{t("history")}</p>
              {openCustomer.entries.length === 0 ? (
                <p className="text-[13px] text-ink-2">{t("noEntries")}</p>
              ) : (
                <div className="space-y-2">
                  {openCustomer.entries.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between gap-3 px-1">
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-ink truncate">
                          {entry.note || (entry.type === "udhaar" ? t("udhaarEntry") : t("jama"))}
                        </p>
                        <p className="text-[11px] text-ink-2 num">{formatDateShort(entry.date)}</p>
                      </div>
                      <p
                        className={`text-[14px] font-bold num ${
                          entry.type === "udhaar" ? "text-berry" : "text-green"
                        }`}
                      >
                        {entry.type === "udhaar" ? "+" : "−"}
                        {formatRupees(entry.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
