import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Phone,
  Plus,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import type { Customer } from "../types";
import {
  copyToClipboard,
  formatDateShort,
  formatRupees,
  makeUdhaarMessage,
} from "../utils/format";

interface UdhaarScreenProps {
  shopName: string;
  customers: Customer[];
  onRecordPayment: (customerId: string, amount: number, mode: "Cash" | "UPI") => void;
  onAddCustomer: (name: string, phone: string, village: string) => Customer;
}

export function UdhaarScreen({
  shopName,
  customers,
  onRecordPayment,
  onAddCustomer,
}: UdhaarScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [payMode, setPayMode] = useState<"Cash" | "UPI">("Cash");
  const [customAmount, setCustomAmount] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add customer modal state
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newVillage, setNewVillage] = useState("");

  const totalPending = useMemo(
    () => customers.reduce((s, c) => s + Math.max(0, c.balance), 0),
    [customers]
  );
  const pendingCount = useMemo(
    () => customers.filter((c) => c.balance > 0).length,
    [customers]
  );

  const sortedFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...customers]
      .filter((c) => {
        if (!q) return true;
        return `${c.name} ${c.phone} ${c.village}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.balance - a.balance);
  }, [customers, search]);

  const activeCustomer = selectedId
    ? customers.find((c) => c.id === selectedId) ?? null
    : null;

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  function handlePay(amount: number) {
    if (!activeCustomer || amount <= 0) return;
    onRecordPayment(activeCustomer.id, amount, payMode);
    setCustomAmount("");
    showToast(`${activeCustomer.name} se ${formatRupees(amount)} jama ho gaye!`);
  }

  async function handleCopyReminder(c: Customer) {
    const msg = makeUdhaarMessage(c.name, c.balance, shopName);
    const ok = await copyToClipboard(msg);
    if (ok) {
      setCopiedId(c.id);
      showToast("Reminder message copy ho gaya!");
      window.setTimeout(() => setCopiedId(null), 2500);
    }
  }

  function handleCreateCustomer() {
    if (!newName.trim()) return;
    const c = onAddCustomer(newName.trim(), newPhone.trim() || "—", newVillage.trim() || "Gaon");
    setNewName("");
    setNewPhone("");
    setNewVillage("");
    setShowAdd(false);
    setSelectedId(c.id);
    showToast(`${c.name} ka khata ban gaya!`);
  }

  const khataDetail = activeCustomer ? (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="lg:hidden min-h-[44px] min-w-[44px] rounded-full bg-white shadow-sm flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-bold text-[#1c2420] truncate">
            {activeCustomer.name}
          </h2>
          <p className="text-xs text-[#5a655f] flex items-center gap-1.5 mt-0.5">
            <span>{activeCustomer.village}</span>
            <span>·</span>
            <Phone className="w-3 h-3" />
            <span>{activeCustomer.phone}</span>
          </p>
        </div>
      </div>

      {/* Balance card */}
      <div className="bg-[#1f6f5c] text-white rounded-3xl p-5 shadow-md">
        <div className="text-xs text-[#c7e4dc]">Kul baki udhaar</div>
        <div className="font-display text-4xl font-bold mt-1 tabular-nums">
          {formatRupees(activeCustomer.balance)}
        </div>
        {activeCustomer.balance === 0 && (
          <div className="text-xs text-[#fde68a] mt-1 font-medium">
            Sab hisaab barabar hai!
          </div>
        )}
      </div>

      {/* Quick payment section */}
      {activeCustomer.balance > 0 && (
        <section className="soft-card rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#1c2420]">Paise jama karo</h3>
            <div className="flex bg-[#f0e9da] rounded-full p-0.5">
              {(["Cash", "UPI"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayMode(m)}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold ${
                    payMode === m ? "bg-[#1f6f5c] text-white" : "text-[#5a655f]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handlePay(Math.min(100, activeCustomer.balance))}
              className="min-h-[48px] rounded-full bg-[#e7f2ef] text-[#1f6f5c] font-bold text-sm tabular-nums active:scale-95 transition-transform"
            >
              ₹100
            </button>
            <button
              type="button"
              onClick={() => handlePay(Math.min(500, activeCustomer.balance))}
              className="min-h-[48px] rounded-full bg-[#e7f2ef] text-[#1f6f5c] font-bold text-sm tabular-nums active:scale-95 transition-transform"
            >
              ₹500
            </button>
            <button
              type="button"
              onClick={() => handlePay(activeCustomer.balance)}
              className="min-h-[48px] rounded-full bg-[#1f6f5c] text-white font-bold text-sm active:scale-95 transition-transform"
            >
              Pura jama
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              placeholder="Dusri rakam ₹"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              className="flex-1 min-h-[48px] px-4 rounded-full bg-[#faf6ee] border border-[#e5decb] text-[15px] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1f6f5c]"
            />
            <button
              type="button"
              onClick={() => handlePay(Number(customAmount))}
              className="min-h-[48px] px-5 rounded-full bg-[#f59e0b] text-[#1c2420] font-bold text-sm whitespace-nowrap active:scale-95 transition-transform"
            >
              Jama karo
            </button>
          </div>
        </section>
      )}

      {/* Hinglish reminder message copy */}
      {activeCustomer.balance > 0 && (
        <section className="soft-card rounded-3xl p-4 space-y-2.5 bg-[#fffbeb] border border-[#fcd34d]/50">
          <div className="text-xs font-bold text-[#92400e]">Reminder message (WhatsApp/SMS ke liye)</div>
          <p className="text-sm text-[#1c2420] leading-relaxed">
            {makeUdhaarMessage(activeCustomer.name, activeCustomer.balance, shopName)}
          </p>
          <button
            type="button"
            onClick={() => handleCopyReminder(activeCustomer)}
            className="w-full min-h-[48px] rounded-full bg-[#d97706] text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            {copiedId === activeCustomer.id ? (
              <>
                <Check className="w-4 h-4" />
                Copy ho gaya!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Message copy karo
              </>
            )}
          </button>
        </section>
      )}

      {/* Entries timeline */}
      <section className="soft-card rounded-3xl p-4 space-y-2">
        <h3 className="font-display font-bold text-base text-[#1c2420] mb-1">Khata entries</h3>
        {activeCustomer.entries.length === 0 ? (
          <p className="text-sm text-[#5a655f] py-4 text-center">Abhi koi entry nahi hai.</p>
        ) : (
          <div className="divide-y divide-[#f0e9da]">
            {[...activeCustomer.entries]
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((entry) => (
                <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1c2420] truncate">
                      {entry.note}
                    </div>
                    <div className="text-xs text-[#5a655f] mt-0.5">
                      {formatDateShort(entry.date)} ·{" "}
                      {entry.type === "udhaar" ? "Udhaar diya" : `Jama (${entry.mode ?? "Cash"})`}
                    </div>
                  </div>
                  <div
                    className={`font-display font-bold text-base tabular-nums shrink-0 ${
                      entry.type === "udhaar" ? "text-[#b91c1c]" : "text-[#1f6f5c]"
                    }`}
                  >
                    {entry.type === "udhaar" ? "+" : "−"}
                    {formatRupees(entry.amount)}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  ) : null;

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md bg-[#1f6f5c] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-sm font-semibold">
          <Check className="w-5 h-5 text-[#fcd34d] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Mobile detail takeover when a customer is selected */}
      {activeCustomer && <div className="lg:hidden">{khataDetail}</div>}

      <div className={`${activeCustomer ? "hidden lg:grid" : "grid"} grid-cols-1 lg:grid-cols-12 gap-5 items-start`}>
        {/* Customer List Column */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1c2420]">Udhaar khata</h1>
              <p className="text-sm text-[#5a655f] mt-0.5 tabular-nums">
                Kul baki: <strong className="text-[#b45309]">{formatRupees(totalPending)}</strong> ·{" "}
                {pendingCount} grahak
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="min-h-[48px] px-4 rounded-full bg-[#1f6f5c] text-white font-semibold text-sm flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              Naya grahak
            </button>
          </div>

          <div className="relative">
            <Search className="w-5 h-5 text-[#5a655f] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Grahak ka naam ya phone khojo..."
              className="w-full min-h-[48px] pl-12 pr-4 rounded-full bg-white text-[15px] shadow-sm border border-[#e5decb] focus:outline-none focus:ring-2 focus:ring-[#1f6f5c]"
            />
          </div>

          <div className="space-y-2.5">
            {sortedFiltered.map((c) => {
              const selected = activeCustomer?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full min-h-[72px] soft-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform ${
                    selected ? "ring-2 ring-[#1f6f5c] bg-[#f4fbf8]" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-display font-bold text-base text-[#1c2420] truncate">
                      {c.name}
                    </div>
                    <div className="text-xs text-[#5a655f] mt-0.5 truncate">
                      {c.village} · {c.phone} · {c.entries.length} entries
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div
                      className={`font-display font-bold text-lg ${
                        c.balance > 0 ? "text-[#b45309]" : "text-[#1f6f5c]"
                      }`}
                    >
                      {formatRupees(c.balance)}
                    </div>
                    <div className="text-[11px] font-medium text-[#5a655f]">
                      {c.balance > 0 ? "Baki" : "Saaf"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Khata Detail Column */}
        <div className="hidden lg:block lg:col-span-6 sticky top-[76px]">
          {khataDetail ?? (
            <div className="soft-card rounded-3xl p-10 text-center text-[#5a655f]">
              <p className="font-display text-lg font-bold text-[#1c2420]">Kisi grahak ko chuno</p>
              <p className="text-sm mt-1">
                Baayein taraf se naam tap karke udhaar entries, jama aur reminder message dekhein.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add new customer modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="w-full sm:max-w-md bg-[#faf6ee] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#1c2420]">Naya grahak jodo</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[44px] min-w-[44px] rounded-full bg-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                placeholder="Naam (jaise Suresh Yadav)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-white border border-[#e5decb] text-[15px]"
              />
              <input
                type="text"
                placeholder="Phone number"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-white border border-[#e5decb] text-[15px]"
              />
              <input
                type="text"
                placeholder="Tola / Ward"
                value={newVillage}
                onChange={(e) => setNewVillage(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-white border border-[#e5decb] text-[15px]"
              />
            </div>

            <button
              type="button"
              onClick={handleCreateCustomer}
              className="w-full min-h-[52px] rounded-full bg-[#1f6f5c] text-white font-display font-bold flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Khata banao
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
