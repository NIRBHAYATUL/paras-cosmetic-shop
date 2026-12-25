/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from "react";
import {
  BookOpenText,
  ClipboardCheck,
  HelpCircle,
  Home,
  Package,
  ReceiptText,
  WifiOff,
} from "lucide-react";
import type {
  Bill,
  BillLine,
  Customer,
  PaymentMode,
  Product,
  ShopState,
  TabId,
} from "./types";
import { buildDemoShopState } from "./data/demoSeed";
import { ShopLogo } from "./components/ShopLogo";
import { AajScreen } from "./components/AajScreen";
import { BillScreen } from "./components/BillScreen";
import { GintiScreen } from "./components/GintiScreen";
import { UdhaarScreen } from "./components/UdhaarScreen";
import { StockScreen } from "./components/StockScreen";
import { KaiseChalegaScreen } from "./components/KaiseChalegaScreen";
import { getBilledQtyMap, makeId, todayKey } from "./utils/format";

const STORAGE_KEY = "dukaan_app_demo_v1";

function loadInitialState(): ShopState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ShopState;
      if (Array.isArray(parsed.products) && parsed.products.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return buildDemoShopState();
}

const CORE_TABS: Array<{ id: TabId; label: string; icon: typeof Home }> = [
  { id: "aaj", label: "Aaj", icon: Home },
  { id: "bill", label: "Bill", icon: ReceiptText },
  { id: "ginti", label: "Ginti", icon: ClipboardCheck },
  { id: "udhaar", label: "Udhaar", icon: BookOpenText },
  { id: "stock", label: "Stock", icon: Package },
];

export default function App() {
  const [state, setState] = useState<ShopState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabId>("aaj");
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  // Persist to localStorage (demo stays on one phone)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // handle storage quota gracefully on low-end phones
    }
  }, [state]);

  // Listen to browser network changes for offline tolerance
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  function handleSaveBill(payload: {
    lines: BillLine[];
    paymentMode: PaymentMode;
    customerId?: string;
    customerName?: string;
  }): Bill {
    const totalSales =
      Math.round(payload.lines.reduce((s, l) => s + l.salesPrice * l.quantity, 0) * 100) / 100;
    const totalCost =
      Math.round(payload.lines.reduce((s, l) => s + l.purchasePrice * l.quantity, 0) * 100) / 100;
    const totalProfit = Math.round((totalSales - totalCost) * 100) / 100;

    const newBill: Bill = {
      id: makeId("bill"),
      billNo: state.nextBillNo,
      createdAt: new Date().toISOString(),
      paymentMode: payload.paymentMode,
      customerId: payload.customerId,
      customerName: payload.customerName,
      lines: payload.lines,
      totalSales,
      totalCost,
      totalProfit,
    };

    // Build quantity deduction map
    const deducted: Record<string, number> = {};
    for (const line of payload.lines) {
      deducted[line.productId] = (deducted[line.productId] ?? 0) + line.quantity;
    }

    setState((prev) => ({
      ...prev,
      nextBillNo: prev.nextBillNo + 1,
      bills: [newBill, ...prev.bills],
      products: prev.products.map((p) => {
        const sub = deducted[p.id];
        if (!sub) return p;
        return {
          ...p,
          stock: Math.max(0, Math.round((p.stock - sub) * 100) / 100),
        };
      }),
      customers:
        payload.paymentMode === "Udhaar" && payload.customerId
          ? prev.customers.map((c) => {
              if (c.id !== payload.customerId) return c;
              return {
                ...c,
                balance: Math.round((c.balance + totalSales) * 100) / 100,
                entries: [
                  {
                    id: makeId("kh"),
                    date: newBill.createdAt,
                    type: "udhaar",
                    amount: totalSales,
                    note: `Bill #${newBill.billNo} (${payload.lines.length} item)`,
                    billNo: newBill.billNo,
                  },
                  ...c.entries,
                ],
              };
            })
          : prev.customers,
    }));

    return newBill;
  }

  function handleQuickRestock(productId: string, qty: number) {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId
          ? {
              ...p,
              stock: Math.round((p.stock + qty) * 100) / 100,
              receivedToday: Math.round((p.receivedToday + qty) * 100) / 100,
            }
          : p
      ),
    }));
  }

  function handleAddProduct(item: Omit<Product, "id" | "openingStock" | "receivedToday">) {
    const newProduct: Product = {
      ...item,
      id: makeId("p"),
      openingStock: item.stock,
      receivedToday: 0,
    };
    setState((prev) => ({
      ...prev,
      products: [newProduct, ...prev.products],
    }));
  }

  function handleUpdateDraftGinti(productId: string, counted: number) {
    setState((prev) => ({
      ...prev,
      draftGinti: {
        ...prev.draftGinti,
        [productId]: Math.max(0, Math.round(counted * 100) / 100),
      },
    }));
  }

  function handleSaveGinti() {
    const billedMap = getBilledQtyMap(state.bills);
    const entriesToRecord = Object.entries(state.draftGinti);
    let extraUnits = 0;
    let extraSales = 0;
    let extraProfit = 0;

    const recordItems = entriesToRecord
      .map(([productId, counted]) => {
        const p = state.products.find((it) => it.id === productId);
        if (!p) return null;
        const billedToday = billedMap[p.id] ?? 0;
        const soldTotal = Math.round((p.openingStock + p.receivedToday - counted) * 100) / 100;
        const extraSold = Math.round((soldTotal - billedToday) * 100) / 100;
        const itemExtraProfit =
          extraSold > 0 ? Math.round(extraSold * (p.salesPrice - p.purchasePrice) * 100) / 100 : 0;

        if (extraSold > 0) {
          extraUnits += extraSold;
          extraSales += extraSold * p.salesPrice;
          extraProfit += itemExtraProfit;
        }

        return {
          productId: p.id,
          name: p.name,
          opening: p.openingStock,
          received: p.receivedToday,
          counted,
          soldTotal,
          billedToday,
          extraSold,
          extraProfit: itemExtraProfit,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (!Object.prototype.hasOwnProperty.call(prev.draftGinti, p.id)) return p;
        const counted = prev.draftGinti[p.id];
        return {
          ...p,
          stock: counted,
          openingStock: counted,
          receivedToday: 0,
        };
      }),
      draftGinti: {},
      gintiHistory: [
        {
          date: todayKey(),
          savedAt: new Date().toISOString(),
          items: recordItems,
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
      updatedCount: recordItems.length,
    };
  }

  function handleRecordPayment(customerId: string, amount: number, mode: "Cash" | "UPI") {
    const cleanAmount = Math.round(Math.max(0, amount) * 100) / 100;
    if (cleanAmount <= 0) return;

    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id !== customerId) return c;
        const nextBalance = Math.max(0, Math.round((c.balance - cleanAmount) * 100) / 100);
        return {
          ...c,
          balance: nextBalance,
          entries: [
            {
              id: makeId("kh"),
              date: new Date().toISOString(),
              type: "jama",
              amount: cleanAmount,
              mode,
              note: mode === "UPI" ? "UPI jama kiya" : "Cash jama kiya",
            },
            ...c.entries,
          ],
        };
      }),
    }));
  }

  function handleAddCustomer(name: string, phone: string, village: string): Customer {
    const newCust: Customer = {
      id: makeId("c"),
      name,
      phone,
      village,
      balance: 0,
      entries: [],
    };
    setState((prev) => ({
      ...prev,
      customers: [newCust, ...prev.customers],
    }));
    return newCust;
  }

  function handleResetDemo() {
    const fresh = buildDemoShopState();
    setState(fresh);
    setActiveTab("aaj");
  }

  return (
    <div className="min-h-screen bg-[#faf6ee] text-[#1c2420] flex flex-col">
      {/* Top sticky header (brand + desktop pill tabs + Kaise chalega pill) */}
      <header className="sticky top-0 z-40 bg-[#faf6ee]/95 backdrop-blur-md border-b border-[#e8e0cf]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Logo + Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("aaj")}
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6f5c] rounded-xl"
          >
            <ShopLogo size={40} className="w-10 h-10 sm:w-12 sm:h-12 shrink-0" />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1f6f5c] whitespace-nowrap">
              Dukaan app
            </span>
          </button>

          {/* Zone 2: Desktop pill navigation tabs */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-[#efe8d8]"
          >
            {CORE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-4 rounded-full text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#1f6f5c] text-white shadow-sm"
                      : "text-[#3f4a44] hover:text-[#1f6f5c]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Kaise chalega tab button */}
          <button
            type="button"
            onClick={() => setActiveTab("kaise")}
            className={`min-h-[44px] px-3.5 sm:px-4 rounded-full text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === "kaise"
                ? "bg-[#d97706] text-white"
                : "bg-white text-[#1c2420] border border-[#e5decb] hover:bg-[#fef3c7]"
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Kaise chalega</span>
            <span className="sm:hidden">Kaise?</span>
          </button>
        </div>
      </header>

      {/* Subtle offline alert banner */}
      {!isOnline && (
        <div className="bg-[#fef3c7] text-[#92400e] px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 border-b border-[#fcd34d]">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Net band hai — manual bill, udhaar, ginti, stock chalta rahega.</span>
        </div>
      )}

      {/* Main scrollable content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 pt-4 pb-28 lg:pb-10">
        {activeTab === "aaj" && (
          <AajScreen
            shopName={state.shopName}
            bills={state.bills}
            products={state.products}
            customers={state.customers}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === "bill" && (
          <BillScreen
            products={state.products}
            customers={state.customers}
            isOnline={isOnline}
            onSaveBill={handleSaveBill}
            onAddStockFromCamera={handleQuickRestock}
            onQuickAddCustomer={handleAddCustomer}
          />
        )}
        {activeTab === "ginti" && (
          <GintiScreen
            products={state.products}
            bills={state.bills}
            draftGinti={state.draftGinti}
            onUpdateDraft={handleUpdateDraftGinti}
            onSaveGinti={handleSaveGinti}
          />
        )}
        {activeTab === "udhaar" && (
          <UdhaarScreen
            shopName={state.shopName}
            customers={state.customers}
            onRecordPayment={handleRecordPayment}
            onAddCustomer={handleAddCustomer}
          />
        )}
        {activeTab === "stock" && (
          <StockScreen
            products={state.products}
            onQuickRestock={handleQuickRestock}
            onAddProduct={handleAddProduct}
          />
        )}
        {activeTab === "kaise" && (
          <KaiseChalegaScreen onResetDemo={handleResetDemo} isOnline={isOnline} />
        )}
      </main>

      {/* Fixed Bottom Tab Bar (mobile & tablet < lg) */}
      <nav
        aria-label="Bottom tabs"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#e5decb] pb-safe shadow-[0_-4px_20px_rgba(28,36,32,0.06)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {CORE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform"
              >
                <span
                  className={`px-3.5 py-1 rounded-full transition-colors ${
                    active ? "bg-[#1f6f5c] text-white" : "text-[#5a655f]"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span
                  className={`text-[11px] font-semibold leading-none ${
                    active ? "text-[#1f6f5c]" : "text-[#5a655f]"
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
