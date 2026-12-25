import { useEffect, useState } from "react";
import {
  BookOpenText,
  ClipboardCheck,
  Home,
  Package,
  ReceiptText,
  Settings,
} from "lucide-react";
import type { Bill, BillLine, Customer, PaymentMode, Product, ShopState } from "./types";
import type { Lang } from "./i18n";
import { makeT } from "./i18n";
import { buildEmptyShopState } from "./data/initialState";
import { ShopLogo } from "./components/ShopLogo";
import { LanguageGate } from "./components/LanguageGate";
import { Splash } from "./components/Splash";
import { Toast } from "./components/ui";
import { AajScreen } from "./screens/AajScreen";
import { BillScreen } from "./screens/BillScreen";
import { StockScreen } from "./screens/StockScreen";
import { UdhaarScreen } from "./screens/UdhaarScreen";
import { GintiScreen } from "./screens/GintiScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { getBilledQtyMap, makeId, todayKey } from "./utils/format";

type AppTab = "aaj" | "bill" | "ginti" | "udhaar" | "stock" | "settings";

const DATA_KEY = "paras_cosmetic_v1";
const LANG_KEY = "paras_cosmetic_lang";

function loadLang(): Lang | null {
  try {
    const raw = window.localStorage.getItem(LANG_KEY);
    if (raw === "hi" || raw === "en") return raw;
  } catch {
    // ignore
  }
  return null;
}

function loadState(): ShopState {
  try {
    const raw = window.localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ShopState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.bills)) {
        const merged = {
          ...buildEmptyShopState(),
          ...parsed,
          draftGinti: parsed.draftGinti ?? {},
        };
        // purane build me dukaan ka naam "Paras Cosmetic" save ho gaya tha — wahi
        // udhaar reminder message me jaata hai, isliye migrate kar rahe hain.
        if (!merged.shopName || merged.shopName.trim() === "" || merged.shopName === "Paras Cosmetic") {
          merged.shopName = "Bahu Beti Cosmetics";
        }
        return merged;
      }
    }
  } catch {
    // kharab data — khaali se shuru
  }
  return buildEmptyShopState();
}

export default function App() {
  const [lang, setLang] = useState<Lang | null>(loadLang);
  const [state, setState] = useState<ShopState>(loadState);
  const [tab, setTab] = useState<AppTab>("aaj");
  const [toast, setToast] = useState<string | null>(null);
  const [splashStage, setSplashStage] = useState<"show" | "fading" | "done">(() => {
    try {
      return sessionStorage.getItem("bb_warm") ? "done" : "show";
    } catch {
      return "show";
    }
  });

  const t = makeT(lang ?? "hi");

  useEffect(() => {
    try {
      window.localStorage.setItem(DATA_KEY, JSON.stringify(state));
    } catch {
      // storage full — chalta rahe
    }
  }, [state]);

  useEffect(() => {
    try {
      sessionStorage.setItem("bb_warm", "1");
    } catch {
      /* ignore */
    }
    const fade = window.setTimeout(() => setSplashStage("fading"), 2600);
    const done = window.setTimeout(() => setSplashStage("done"), 3100);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(done);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 1900);
    return () => window.clearTimeout(id);
  }, [toast]);

  function chooseLang(next: Lang) {
    setLang(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  }

  function saveBill(payload: {
    lines: BillLine[];
    paymentMode: PaymentMode;
    customerId?: string;
    customerName?: string;
  }): Bill {
    const totalSales =
      Math.round(payload.lines.reduce((sum, line) => sum + line.salesPrice * line.quantity, 0) * 100) / 100;
    const totalCost =
      Math.round(payload.lines.reduce((sum, line) => sum + line.purchasePrice * line.quantity, 0) * 100) / 100;

    const bill: Bill = {
      id: makeId("bill"),
      billNo: state.nextBillNo,
      createdAt: new Date().toISOString(),
      paymentMode: payload.paymentMode,
      customerId: payload.customerId,
      customerName: payload.customerName,
      lines: payload.lines,
      totalSales,
      totalCost,
      totalProfit: Math.round((totalSales - totalCost) * 100) / 100,
    };

    const deducted: Record<string, number> = {};
    for (const line of payload.lines) {
      deducted[line.productId] = (deducted[line.productId] ?? 0) + line.quantity;
    }

    setState((prev) => ({
      ...prev,
      nextBillNo: prev.nextBillNo + 1,
      bills: [bill, ...prev.bills],
      products: prev.products.map((product) => {
        const used = deducted[product.id];
        if (!used) return product;
        return { ...product, stock: Math.max(0, Math.round((product.stock - used) * 100) / 100) };
      }),
      customers:
        payload.paymentMode === "Udhaar" && payload.customerId
          ? prev.customers.map((customer) => {
              if (customer.id !== payload.customerId) return customer;
              return {
                ...customer,
                balance: Math.round((customer.balance + totalSales) * 100) / 100,
                entries: [
                  {
                    id: makeId("kh"),
                    date: bill.createdAt,
                    type: "udhaar",
                    amount: totalSales,
                    note: `#${bill.billNo}`,
                    billNo: bill.billNo,
                  },
                  ...customer.entries,
                ],
              };
            })
          : prev.customers,
    }));

    return bill;
  }

  function addProduct(item: Omit<Product, "id" | "openingStock" | "receivedToday">) {
    const product: Product = {
      ...item,
      id: makeId("p"),
      openingStock: item.stock,
      receivedToday: 0,
    };
    setState((prev) => ({ ...prev, products: [product, ...prev.products] }));
  }

  function restock(productId: string, qty: number) {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((product) =>
        product.id === productId
          ? {
              ...product,
              stock: Math.round((product.stock + qty) * 100) / 100,
              receivedToday: Math.round((product.receivedToday + qty) * 100) / 100,
            }
          : product
      ),
    }));
  }

  function updateDraft(productId: string, counted: number) {
    setState((prev) => ({
      ...prev,
      draftGinti: { ...prev.draftGinti, [productId]: Math.max(0, Math.round(counted * 100) / 100) },
    }));
  }

  function saveGinti() {
    const billedMap = getBilledQtyMap(state.bills);
    let extraUnits = 0;
    let extraSales = 0;
    let extraProfit = 0;

    const items = Object.entries(state.draftGinti)
      .map(([productId, counted]) => {
        const product = state.products.find((item) => item.id === productId);
        if (!product) return null;
        const billedToday = billedMap[product.id] ?? 0;
        const soldTotal = Math.round((product.openingStock + product.receivedToday - counted) * 100) / 100;
        const extraSold = Math.round((soldTotal - billedToday) * 100) / 100;
        if (extraSold > 0) {
          extraUnits += extraSold;
          extraSales += extraSold * product.salesPrice;
          extraProfit += extraSold * (product.salesPrice - product.purchasePrice);
        }
        return {
          productId: product.id,
          name: product.name,
          opening: product.openingStock,
          received: product.receivedToday,
          counted,
          soldTotal,
          billedToday,
          extraSold,
          extraProfit: extraSold > 0 ? extraSold * (product.salesPrice - product.purchasePrice) : 0,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));

    setState((prev) => ({
      ...prev,
      products: prev.products.map((product) => {
        if (!Object.prototype.hasOwnProperty.call(prev.draftGinti, product.id)) return product;
        const counted = prev.draftGinti[product.id];
        return { ...product, stock: counted, openingStock: counted, receivedToday: 0 };
      }),
      draftGinti: {},
      gintiHistory: [
        {
          date: todayKey(),
          savedAt: new Date().toISOString(),
          items,
          totalExtraUnits: Math.round(extraUnits * 100) / 100,
          totalExtraSales: Math.round(extraSales),
          totalExtraProfit: Math.round(extraProfit),
        },
        ...prev.gintiHistory,
      ],
    }));

    return {
      extraUnits: Math.round(extraUnits * 100) / 100,
      extraSales: Math.round(extraSales),
      extraProfit: Math.round(extraProfit),
      updatedCount: items.length,
    };
  }

  function recordPayment(customerId: string, amount: number, mode: "Cash" | "UPI") {
    const clean = Math.round(Math.max(0, amount) * 100) / 100;
    if (clean <= 0) return;
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((customer) => {
        if (customer.id !== customerId) return customer;
        return {
          ...customer,
          balance: Math.max(0, Math.round((customer.balance - clean) * 100) / 100),
          entries: [
            {
              id: makeId("kh"),
              date: new Date().toISOString(),
              type: "jama",
              amount: clean,
              mode,
              note: mode === "UPI" ? "UPI" : "Cash",
            },
            ...customer.entries,
          ],
        };
      }),
    }));
  }

  function addCustomer(name: string, phone: string, village: string): Customer {
    const customer: Customer = {
      id: makeId("c"),
      name,
      phone,
      village,
      balance: 0,
      entries: [],
    };
    setState((prev) => ({ ...prev, customers: [customer, ...prev.customers] }));
    return customer;
  }

  useEffect(() => {
    window.history.pushState({ bb: "app" }, "");
    const onPop = () => {
      setTab((current) => {
        if (current !== "aaj") {
          window.history.pushState({ bb: "app" }, "");
          return "aaj";
        }
        return current;
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function clearAll() {
    setState(buildEmptyShopState());
    setTab("aaj");
  }

  if (!lang) {
    return (
      <>
        {splashStage !== "done" ? <Splash t={t} fading={splashStage === "fading"} /> : null}
        <LanguageGate t={t} onChoose={chooseLang} />
      </>
    );
  }

  const tabs: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
    { id: "aaj", label: t("navToday"), icon: Home },
    { id: "bill", label: t("navBill"), icon: ReceiptText },
    { id: "ginti", label: t("navCount"), icon: ClipboardCheck },
    { id: "udhaar", label: t("navCredit"), icon: BookOpenText },
    { id: "stock", label: t("navStock"), icon: Package },
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {splashStage !== "done" ? <Splash t={t} fading={splashStage === "fading"} /> : null}
      <Toast message={toast} />

      <header className="pt-safe sticky top-0 z-40 bg-canvas/85 backdrop-blur-xl border-b border-line">
        <div className="max-w-[560px] mx-auto px-4 h-[64px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShopLogo size={48} />
            <div className="min-w-0">
              <p className="brand-font text-[16px] font-bold text-ink leading-tight truncate">
                {t("appName")}
              </p>
              <p className="text-[11px] font-medium text-ink-2 leading-tight truncate mt-0.5">{t("tagline")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab("settings")}
            aria-label={t("settingsTitle")}
            className={`tap w-10 h-10 rounded-full flex items-center justify-center border ${
              tab === "settings" ? "bg-berry text-white border-berry" : "bg-surface text-ink-2 border-line"
            }`}
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[560px] mx-auto px-4 pt-4 pb-36">
        <div key={tab} className="anim-fade">
          {tab === "aaj" ? (
            <AajScreen
              t={t}
              lang={lang}
              bills={state.bills}
              products={state.products}
              customers={state.customers}
              onNavigate={(next) => setTab(next)}
            />
          ) : null}
          {tab === "bill" ? (
            <BillScreen
              t={t}
              lang={lang}
              products={state.products}
              customers={state.customers}
              isOnline={typeof navigator !== "undefined" ? navigator.onLine : true}
              onSaveBill={saveBill}
              onAddCustomer={addCustomer}
              onGoToStock={() => setTab("stock")}
              onSaved={(bill) => setToast(t("billSaved", { n: bill.billNo }))}
            />
          ) : null}
          {tab === "ginti" ? (
            <GintiScreen
              t={t}
              products={state.products}
              bills={state.bills}
              draft={state.draftGinti}
              onDraftChange={updateDraft}
              onSave={saveGinti}
              onToast={setToast}
            />
          ) : null}
          {tab === "udhaar" ? (
            <UdhaarScreen
              t={t}
              customers={state.customers}
              onAddCustomer={addCustomer}
              onRecordPayment={recordPayment}
              onToast={setToast}
            />
          ) : null}
          {tab === "stock" ? (
            <StockScreen
              t={t}
              products={state.products}
              onAddProduct={addProduct}
              onRestock={restock}
              onToast={setToast}
            />
          ) : null}
          {tab === "settings" ? (
            <SettingsScreen
              t={t}
              lang={lang}
              onChangeLang={chooseLang}
              onClearAll={clearAll}
              onToast={setToast}
            />
          ) : null}
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line pb-safe">
        <div className="max-w-[560px] mx-auto grid grid-cols-5 items-end h-[68px] px-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? "page" : undefined}
                className="tap min-h-[56px] flex flex-col items-center justify-center gap-1"
              >
                <span
                  className={`flex items-center justify-center w-11 h-7 rounded-full transition-colors ${
                    active ? "bg-berry-soft text-berry" : "text-ink-2"
                  }`}
                >
                  <Icon className="w-[19px] h-[19px]" />
                </span>
                <span
                  className={`text-[10.5px] font-semibold leading-none ${
                    active ? "text-berry" : "text-ink-2"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
