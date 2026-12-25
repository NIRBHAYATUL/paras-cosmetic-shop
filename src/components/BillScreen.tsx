import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Mic,
  Minus,
  PackagePlus,
  Plus,
  Search,
  ShoppingBag,
  Square,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import type {
  Bill,
  BillLine,
  CategoryId,
  Customer,
  PaymentMode,
  Product,
  UnmatchedVoiceLine,
} from "../types";
import { CATEGORY_LIST } from "../data/categories";
import { ProductThumb } from "./ProductThumb";
import { ItemPickerModal } from "./ItemPickerModal";
import {
  compressImageFile,
  formatQty,
  formatRupees,
  formatRupeesExact,
  makeId,
} from "../utils/format";

interface BillScreenProps {
  products: Product[];
  customers: Customer[];
  isOnline: boolean;
  onSaveBill: (bill: {
    lines: BillLine[];
    paymentMode: PaymentMode;
    customerId?: string;
    customerName?: string;
  }) => Bill;
  onAddStockFromCamera: (productId: string, qty: number) => void;
  onQuickAddCustomer: (name: string, phone: string, village: string) => Customer;
}

interface CameraResult {
  photoDataUrl: string;
  matchedItemId: string | null;
  matchedName: string | null;
  detectedLabel: string;
  confidence: string;
  reason: string;
}

function pickSupportedAudioMime(): string {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  for (const m of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) {
      return m;
    }
  }
  return "";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Audio padhne me dikkat aayi"));
    reader.onloadend = () => {
      const res = String(reader.result ?? "");
      resolve(res.split(",")[1] ?? "");
    };
    reader.readAsDataURL(blob);
  });
}

export function BillScreen({
  products,
  customers,
  isOnline,
  onSaveBill,
  onAddStockFromCamera,
  onQuickAddCustomer,
}: BillScreenProps) {
  const [lines, setLines] = useState<BillLine[]>([]);
  const [unmatched, setUnmatched] = useState<UnmatchedVoiceLine[]>([]);
  const [lastTranscript, setLastTranscript] = useState<string>("");

  const [paymentMode, setPaymentMode] = useState<PaymentMode>("Cash");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustVillage, setNewCustVillage] = useState("");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<"Sab" | CategoryId>("Sab");
  const [mobileBillOpen, setMobileBillOpen] = useState(false);
  const [billError, setBillError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Camera identification state
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraResult, setCameraResult] = useState<CameraResult | null>(null);
  const [cameraQty, setCameraQty] = useState(1);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Picker modal state (for resolving unmatched voice lines or changing camera guess)
  const [pickerState, setPickerState] = useState<
    | { mode: "unmatched"; unmatchedId: string; heardText: string; qty: number }
    | { mode: "camera" }
    | null
  >(null);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const fast12 = useMemo(
    () => products.filter((p) => p.fastMoving).slice(0, 12),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== "Sab" && p.category !== activeCategory) return false;
      if (!q) return true;
      const hay = `${p.name} ${p.brand} ${p.category} ${(p.aliases ?? []).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [products, activeCategory, search]);

  const qtyByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of lines) {
      map[l.productId] = (map[l.productId] ?? 0) + l.quantity;
    }
    return map;
  }, [lines]);

  const totalSales = useMemo(
    () => Math.round(lines.reduce((s, l) => s + l.salesPrice * l.quantity, 0) * 100) / 100,
    [lines]
  );
  const totalCost = useMemo(
    () => Math.round(lines.reduce((s, l) => s + l.purchasePrice * l.quantity, 0) * 100) / 100,
    [lines]
  );
  const totalProfit = Math.round((totalSales - totalCost) * 100) / 100;

  const totalItemCount = lines.length;

  function flashSaved(msg: string) {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(null), 3200);
  }

  function addProductToBill(
    product: Product,
    qty = 1,
    source: "manual" | "voice" | "camera" = "manual",
    heardText?: string
  ) {
    setBillError(null);
    setLines((prev) => {
      const idx = prev.findIndex(
        (l) => l.productId === product.id && l.salesPrice === product.salesPrice && source === "manual" && l.source === "manual"
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.round((next[idx].quantity + qty) * 100) / 100,
        };
        return next;
      }
      return [
        ...prev,
        {
          lineId: makeId("bl"),
          productId: product.id,
          name: product.name,
          brand: product.brand,
          unit: product.unit,
          quantity: Math.round(qty * 100) / 100,
          salesPrice: product.salesPrice,
          purchasePrice: product.purchasePrice,
          source,
          heardText,
        },
      ];
    });
  }

  function decrementProduct(product: Product) {
    setLines((prev) => {
      const idx = [...prev].reverse().findIndex((l) => l.productId === product.id);
      if (idx < 0) return prev;
      const realIdx = prev.length - 1 - idx;
      const step = product.allowHalf ? 0.5 : 1;
      const target = prev[realIdx];
      const newQty = Math.round((target.quantity - step) * 100) / 100;
      if (newQty <= 0) {
        return prev.filter((_, i) => i !== realIdx);
      }
      const next = [...prev];
      next[realIdx] = { ...target, quantity: newQty };
      return next;
    });
  }

  function updateLineQty(lineId: string, newQty: number) {
    if (newQty <= 0) {
      setLines((prev) => prev.filter((l) => l.lineId !== lineId));
      return;
    }
    setLines((prev) =>
      prev.map((l) =>
        l.lineId === lineId ? { ...l, quantity: Math.round(newQty * 100) / 100 } : l
      )
    );
  }

  function updateLinePrice(lineId: string, priceStr: string) {
    const val = priceStr === "" ? 0 : Math.max(0, Number(priceStr));
    if (Number.isNaN(val)) return;
    setLines((prev) =>
      prev.map((l) => (l.lineId === lineId ? { ...l, salesPrice: val } : l))
    );
  }

  function buildCompactCataloguePayload() {
    return products.map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      unit: p.unit,
      salesPrice: p.salesPrice,
      aliases: p.aliases ?? [],
    }));
  }

  async function startVoiceRecording() {
    setVoiceError(null);
    if (!isOnline) {
      setVoiceError("Net band hai — voice ke liye internet chahiye. Abhi tap karke bill banayein.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceError("Is phone/browser me mic recording support nahi mila.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const blobType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        if (blob.size < 400) {
          setVoiceError("Bahut chhoti recording thi. Dobara bolein.");
          return;
        }
        await sendAudioToGemini(blob, blobType);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setVoiceError("Mic ki permission nahi mili. Browser settings me mic allow karein.");
    }
  }

  function stopVoiceRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
  }

  async function sendAudioToGemini(blob: Blob, mimeType: string) {
    setVoiceLoading(true);
    setVoiceError(null);
    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch("/api/voice-extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          mimeType,
          catalogue: buildCompactCataloguePayload(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVoiceError(data?.error || "Voice samajh nahi aaya. Dobara bolein.");
        return;
      }

      setLastTranscript(String(data.transcript ?? "").trim());
      const extracted = Array.isArray(data.items) ? data.items : [];
      if (extracted.length === 0) {
        setVoiceError("Koi item saaf sunai nahi diya. Thoda dheere aur saaf bolein.");
        return;
      }

      let matchedCount = 0;
      const newUnmatched: UnmatchedVoiceLine[] = [];

      for (const row of extracted) {
        const heardText = String(row.heardText ?? "").trim() || "Item";
        const qty = Number(row.quantity) > 0 ? Number(row.quantity) : 1;
        const matchedProduct = row.matchedItemId ? productMap.get(row.matchedItemId) : undefined;

        if (matchedProduct) {
          addProductToBill(matchedProduct, qty, "voice", heardText);
          matchedCount += 1;
        } else {
          newUnmatched.push({
            id: makeId("uv"),
            heardText,
            quantity: qty,
          });
        }
      }

      if (newUnmatched.length > 0) {
        setUnmatched((prev) => [...prev, ...newUnmatched]);
      }

      if (matchedCount > 0 && newUnmatched.length === 0) {
        flashSaved(`${matchedCount} item voice se bill me jud gaye!`);
      } else if (newUnmatched.length > 0) {
        setMobileBillOpen(true);
      }
    } catch {
      setVoiceError("Network error — internet check karke dobara bolein.");
    } finally {
      setVoiceLoading(false);
    }
  }

  async function handlePhotoSelected(file: File | undefined) {
    if (!file) return;
    setCameraError(null);
    setCameraResult(null);
    setCameraQty(1);

    if (!isOnline) {
      setCameraError("Net band hai — camera pehchan ke liye internet chahiye.");
      return;
    }

    setCameraLoading(true);
    try {
      const compressed = await compressImageFile(file, 768, 0.72);
      const res = await fetch("/api/identify-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: compressed.base64,
          mimeType: compressed.mimeType,
          catalogue: buildCompactCataloguePayload(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCameraError(data?.error || "Photo pehchan nahi paaye. Dobara koshish karein.");
        return;
      }

      setCameraResult({
        photoDataUrl: compressed.dataUrl,
        matchedItemId: data.matchedItemId ?? null,
        matchedName: data.matchedName ?? null,
        detectedLabel: String(data.detectedLabel ?? ""),
        confidence: String(data.confidence ?? "low"),
        reason: String(data.reason ?? ""),
      });
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : "Photo bhejne me dikkat aayi.");
    } finally {
      setCameraLoading(false);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  }

  function handleSaveCurrentBill() {
    setBillError(null);
    if (lines.length === 0) {
      setBillError("Pehle bill me kam se kam ek item jodein.");
      return;
    }
    if (unmatched.length > 0) {
      setBillError("Laal line wale item pehle chun lo ya hata do.");
      return;
    }

    let customerId: string | undefined;
    let customerName: string | undefined;
    if (paymentMode === "Udhaar") {
      const cust = customers.find((c) => c.id === selectedCustomerId);
      if (!cust) {
        setBillError("Udhaar bill ke liye grahak chunna zaroori hai.");
        return;
      }
      customerId = cust.id;
      customerName = cust.name;
    }

    const saved = onSaveBill({
      lines,
      paymentMode,
      customerId,
      customerName,
    });

    setLines([]);
    setUnmatched([]);
    setLastTranscript("");
    setPaymentMode("Cash");
    setSelectedCustomerId("");
    setMobileBillOpen(false);
    flashSaved(
      `Bill #${saved.billNo} save ho gaya! (${saved.paymentMode} · Profit ${formatRupees(saved.totalProfit)})`
    );
  }

  function handleQuickAddCustomerSubmit() {
    const trimmed = newCustName.trim();
    if (!trimmed) return;
    const created = onQuickAddCustomer(
      trimmed,
      newCustPhone.trim() || "—",
      newCustVillage.trim() || "Gaon"
    );
    setSelectedCustomerId(created.id);
    setNewCustName("");
    setNewCustPhone("");
    setNewCustVillage("");
    setShowNewCustomer(false);
    setBillError(null);
  }

  const matchedCameraProduct = cameraResult?.matchedItemId
    ? productMap.get(cameraResult.matchedItemId) ?? null
    : null;

  const billPanelContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[#ece5d5] flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1c2420]">Abhi ka bill</h2>
          <p className="text-xs text-[#5a655f]">
            Save hone tak stock nahi ghatta
          </p>
        </div>
        {lines.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setLines([]);
              setUnmatched([]);
              setLastTranscript("");
              setBillError(null);
            }}
            className="min-h-[40px] px-3 rounded-full bg-[#f0e9da] text-xs font-semibold text-[#5a655f] hover:text-[#1c2420]"
          >
            Saaf karo
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 max-h-[52vh] lg:max-h-[48vh]">
        {lastTranscript && (
          <div className="text-xs bg-[#e7f2ef] text-[#1f6f5c] rounded-2xl px-3.5 py-2.5">
            <strong>Humne suna:</strong> “{lastTranscript}”
          </div>
        )}

        {/* Unmatched voice items: NEVER guess, always red line with pick button */}
        {unmatched.map((u) => (
          <div
            key={u.id}
            className="rounded-2xl bg-[#fef2f2] border border-[#fca5a5] p-3 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#b91c1c]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  Ye item list me nahi mila
                </div>
                <div className="text-sm font-semibold text-[#7f1d1d] mt-1">
                  Suna: “{u.heardText}” · Matra: {formatQty(u.quantity)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUnmatched((prev) => prev.filter((x) => x.id !== u.id))}
                aria-label="Hatao"
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#b91c1c] hover:bg-[#fee2e2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                setPickerState({
                  mode: "unmatched",
                  unmatchedId: u.id,
                  heardText: u.heardText,
                  qty: u.quantity,
                })
              }
              className="w-full min-h-[44px] rounded-full bg-[#b91c1c] text-white text-sm font-semibold active:scale-[0.98] transition-transform"
            >
              Item chuno
            </button>
          </div>
        ))}

        {lines.length === 0 && unmatched.length === 0 ? (
          <div className="py-10 text-center text-[#5a655f]">
            <ShoppingBag className="w-8 h-8 mx-auto text-[#b8b09e] mb-2" />
            <p className="text-sm font-medium text-[#1c2420]">Bill abhi khali hai</p>
            <p className="text-xs mt-1">
              Upar item tap karo, ya <strong>Mic se bolo</strong>, ya <strong>Camera se photo</strong> lo.
            </p>
          </div>
        ) : (
          lines.map((line) => {
            const p = productMap.get(line.productId);
            const step = p?.allowHalf ? 0.5 : 1;
            const lineTotal = Math.round(line.salesPrice * line.quantity * 100) / 100;
            const lineProfit = Math.round((line.salesPrice - line.purchasePrice) * line.quantity * 100) / 100;

            return (
              <div
                key={line.lineId}
                className="rounded-2xl bg-[#fcfaf5] border border-[#ece5d5] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[14px] text-[#1c2420] leading-snug">
                      {line.name}
                    </div>
                    <div className="text-xs text-[#5a655f] mt-0.5 tabular-nums">
                      Kharida {formatRupeesExact(line.purchasePrice)} · {line.source === "voice" ? "Voice se" : line.source === "camera" ? "Photo se" : line.unit}
                      {line.heardText ? ` (“${line.heardText}”)` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((x) => x.lineId !== line.lineId))}
                    aria-label="Line hatao"
                    className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#7c8781] hover:text-[#b91c1c]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Qty stepper */}
                  <div className="flex items-center gap-1 bg-white rounded-full border border-[#e5decb] p-0.5">
                    <button
                      type="button"
                      onClick={() => updateLineQty(line.lineId, line.quantity - step)}
                      aria-label="Kam karo"
                      className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#1c2420] hover:bg-[#f0e9da] active:scale-95"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="min-w-[36px] text-center font-bold text-sm tabular-nums text-[#1c2420]">
                      {formatQty(line.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateLineQty(line.lineId, line.quantity + step)}
                      aria-label="Badhao"
                      className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#1f6f5c] hover:bg-[#e7f2ef] active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Editable sales price */}
                  <label className="flex items-center gap-1.5 text-xs text-[#5a655f]">
                    <span>Sales ₹</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={line.salesPrice}
                      onChange={(e) => updateLinePrice(line.lineId, e.target.value)}
                      className="w-20 min-h-[40px] px-2.5 rounded-xl bg-white border border-[#dfd6c3] text-sm font-bold text-[#1c2420] text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1f6f5c]"
                    />
                  </label>

                  <div className="text-right tabular-nums ml-auto">
                    <div className="font-display font-bold text-[15px] text-[#1c2420]">
                      {formatRupeesExact(lineTotal)}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        lineProfit >= 0 ? "text-[#1f6f5c]" : "text-[#b91c1c]"
                      }`}
                    >
                      Profit {formatRupeesExact(lineProfit)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Profit & totals + payment mode + save */}
      <div className="border-t border-[#ece5d5] bg-white px-4 py-3.5 space-y-3 rounded-b-3xl">
        <div className="flex items-center justify-between bg-[#e7f2ef] rounded-2xl px-3.5 py-2.5">
          <div>
            <div className="text-xs font-medium text-[#165445]">Is bill me profit</div>
            <div className="font-display text-xl font-bold text-[#1f6f5c] tabular-nums">
              {formatRupeesExact(totalProfit)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-medium text-[#5a655f]">Kul bill</div>
            <div className="font-display text-2xl font-bold text-[#1c2420] tabular-nums">
              {formatRupeesExact(totalSales)}
            </div>
          </div>
        </div>

        {/* Payment mode pills */}
        <div className="grid grid-cols-3 gap-2">
          {(["Cash", "UPI", "Udhaar"] as PaymentMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setPaymentMode(mode);
                setBillError(null);
              }}
              className={`min-h-[44px] rounded-full text-sm font-bold transition-colors ${
                paymentMode === mode
                  ? mode === "Udhaar"
                    ? "bg-[#d97706] text-white"
                    : "bg-[#1f6f5c] text-white"
                  : "bg-[#f0e9da] text-[#1c2420]"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* Customer picker for Udhaar */}
        {paymentMode === "Udhaar" && (
          <div className="space-y-2 rounded-2xl bg-[#fffbeb] border border-[#fcd34d] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#92400e]">Grahak chuno (Udhaar)</span>
              <button
                type="button"
                onClick={() => setShowNewCustomer((v) => !v)}
                className="text-xs font-bold text-[#1f6f5c] flex items-center gap-1 min-h-[36px]"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Naya grahak
              </button>
            </div>

            {showNewCustomer ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Grahak ka naam"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-[#e5decb] text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="min-h-[44px] px-3 rounded-xl bg-white border border-[#e5decb] text-sm"
                  />
                  <input
                    type="text"
                    value={newCustVillage}
                    onChange={(e) => setNewCustVillage(e.target.value)}
                    placeholder="Tola / Ward"
                    className="min-h-[44px] px-3 rounded-xl bg-white border border-[#e5decb] text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleQuickAddCustomerSubmit}
                  className="w-full min-h-[44px] rounded-full bg-[#1f6f5c] text-white text-sm font-bold"
                >
                  Grahak jodo
                </button>
              </div>
            ) : (
              <select
                value={selectedCustomerId}
                onChange={(e) => {
                  setSelectedCustomerId(e.target.value);
                  setBillError(null);
                }}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border border-[#e5decb] text-sm font-semibold text-[#1c2420]"
              >
                <option value="">-- Grahak chuno --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Baki {formatRupees(c.balance)})
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {billError && (
          <div className="text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-xl px-3 py-2">
            {billError}
          </div>
        )}

        <button
          type="button"
          onClick={handleSaveCurrentBill}
          className="w-full min-h-[52px] rounded-full bg-[#1f6f5c] hover:bg-[#165445] text-white font-display font-bold text-base shadow-md active:scale-[0.98] transition-transform"
        >
          Bill save karo · {formatRupeesExact(totalSales)}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {savedToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md bg-[#1f6f5c] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-sm font-semibold">
          <Check className="w-5 h-5 text-[#fcd34d] shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Main 2-col desktop split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          {/* Voice + Camera Action Bar */}
          <section className="grid grid-cols-2 gap-3">
            {!recording ? (
              <button
                type="button"
                onClick={startVoiceRecording}
                disabled={voiceLoading}
                className={`min-h-[56px] px-4 rounded-full font-display font-bold text-[15px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform ${
                  isOnline
                    ? "bg-[#1f6f5c] text-white"
                    : "bg-[#e5decb] text-[#5a655f]"
                }`}
              >
                {voiceLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Sun raha...
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5 shrink-0" />
                    <span className="truncate">Mic se bolo</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopVoiceRecording}
                className="min-h-[56px] px-4 rounded-full bg-[#b91c1c] text-white font-display font-bold text-[15px] flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-transform"
              >
                <Square className="w-4 h-4 fill-current shrink-0" />
                <span className="tabular-nums">Roko ({recordSeconds}s)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (!isOnline) {
                  setCameraError("Net band hai — camera pehchan ke liye internet chahiye.");
                  return;
                }
                cameraInputRef.current?.click();
              }}
              disabled={cameraLoading}
              className={`min-h-[56px] px-4 rounded-full font-display font-bold text-[15px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform ${
                isOnline
                  ? "bg-[#f59e0b] text-[#1c2420]"
                  : "bg-[#e5decb] text-[#5a655f]"
              }`}
            >
              {cameraLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Dekh raha...
                </>
              ) : (
                <>
                  <Camera className="w-5 h-5 shrink-0" />
                  <span className="truncate">Camera se photo</span>
                </>
              )}
            </button>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
              className="hidden"
            />
          </section>

          {/* Voice / Camera helper & error feedback */}
          {!isOnline && (
            <div className="text-xs text-[#92400e] bg-[#fef3c7] rounded-2xl px-3.5 py-2">
              Net band hai: Mic aur Camera ke liye net chahiye. Neeche item tap karke bill banate rahein.
            </div>
          )}

          {voiceError && (
            <div className="rounded-2xl bg-[#fef2f2] border border-[#fca5a5] px-4 py-3 text-sm text-[#991b1b] flex items-start justify-between gap-2">
              <span>{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                className="text-[#b91c1c] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {cameraError && (
            <div className="rounded-2xl bg-[#fef2f2] border border-[#fca5a5] px-4 py-3 text-sm text-[#991b1b] flex items-start justify-between gap-3">
              <span>{cameraError}</span>
              <button
                type="button"
                onClick={() => setCameraError(null)}
                className="text-[#b91c1c] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Camera Identification Card */}
          {cameraResult && (
            <section className="soft-card-lg rounded-3xl p-4 border border-[#f59e0b]/40 space-y-3">
              <div className="flex items-start gap-3">
                <img
                  src={cameraResult.photoDataUrl}
                  alt="Li gayi photo"
                  className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-[#f0e9da]"
                />
                <div className="flex-1 min-w-0">
                  {matchedCameraProduct ? (
                    <>
                      <div className="text-xs font-bold text-[#1f6f5c]">Photo pehchani gayi</div>
                      <div className="font-display text-lg font-bold text-[#1c2420] mt-0.5 leading-tight">
                        Lagta hai: {matchedCameraProduct.name}
                      </div>
                      <div className="text-xs text-[#5a655f] mt-1 tabular-nums">
                        Sales {formatRupees(matchedCameraProduct.salesPrice)} · Kharida {formatRupees(matchedCameraProduct.purchasePrice)} · Stock {matchedCameraProduct.stock}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-xs font-bold text-[#b91c1c]">Ye item list me pakka nahi mila</div>
                      <div className="font-semibold text-sm text-[#1c2420] mt-0.5">
                        {cameraResult.detectedLabel || "Photo saaf nahi thi"}
                      </div>
                    </>
                  )}
                  {cameraResult.reason && (
                    <div className="text-xs text-[#5a655f] mt-1">{cameraResult.reason}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCameraResult(null)}
                  className="min-h-[40px] min-w-[40px] rounded-full bg-[#f0e9da] flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {matchedCameraProduct && (
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center bg-[#faf6ee] rounded-full border border-[#e5decb] p-0.5">
                    <button
                      type="button"
                      onClick={() => setCameraQty((q) => Math.max(1, q - 1))}
                      className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="min-w-[28px] text-center font-bold tabular-nums">{cameraQty}</span>
                    <button
                      type="button"
                      onClick={() => setCameraQty((q) => q + 1)}
                      className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addProductToBill(matchedCameraProduct, cameraQty, "camera");
                      flashSaved(`${matchedCameraProduct.name} bill me jud gaya!`);
                      setCameraResult(null);
                    }}
                    className="flex-1 min-h-[44px] px-4 rounded-full bg-[#1f6f5c] text-white text-sm font-bold flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Bill me jodo
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onAddStockFromCamera(matchedCameraProduct.id, cameraQty);
                      flashSaved(`${matchedCameraProduct.name} ka stock +${cameraQty} badh gaya!`);
                      setCameraResult(null);
                    }}
                    className="flex-1 min-h-[44px] px-4 rounded-full bg-[#fef3c7] text-[#92400e] text-sm font-bold flex items-center justify-center gap-1.5"
                  >
                    <PackagePlus className="w-4 h-4" />
                    Stock me jodo
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPickerState({ mode: "camera" })}
                  className="text-xs font-bold text-[#1f6f5c] min-h-[36px] underline underline-offset-2"
                >
                  Dusra item chuno
                </button>
                <span className="text-[#d5cdbc]">·</span>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="text-xs font-semibold text-[#5a655f] flex items-center gap-1 min-h-[36px]"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Gallery se photo
                </button>
              </div>
            </section>
          )}

          {/* 12 Fastest-Moving Items as large buttons */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display text-lg font-bold text-[#1c2420]">
                Roz bikne wale 12 item
              </h2>
              <span className="text-xs text-[#5a655f]">Tap karo, bill me jodo</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {fast12.map((p) => {
                const inBill = qtyByProduct[p.id] ?? 0;
                return (
                  <div
                    key={p.id}
                    className={`soft-card rounded-2xl p-2.5 flex flex-col justify-between transition-colors ${
                      inBill > 0 ? "ring-2 ring-[#1f6f5c] bg-[#f4fbf8]" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => addProductToBill(p, 1, "manual")}
                      className="text-left w-full active:scale-[0.98] transition-transform"
                    >
                      <div className="flex items-start gap-2">
                        <ProductThumb product={p} size="sm" showDemoTag />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-[13px] text-[#1c2420] leading-snug line-clamp-2">
                            {p.name}
                          </div>
                          {inBill > 0 && (
                            <div className="text-[11px] font-bold text-[#1f6f5c] mt-0.5 tabular-nums">
                              Bill me: {formatQty(inBill)}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="mt-2 pt-2 border-t border-[#f0e9da] flex items-end justify-between gap-1">
                      <div className="leading-tight tabular-nums">
                        <div className="text-xs font-bold text-[#1c2420]">
                          Sales {formatRupeesExact(p.salesPrice)}
                        </div>
                        <div className="text-[11px] text-[#5a655f]">
                          Kharida {formatRupeesExact(p.purchasePrice)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {inBill > 0 && (
                          <button
                            type="button"
                            onClick={() => decrementProduct(p)}
                            aria-label={`${p.name} kam karo`}
                            className="min-h-[36px] min-w-[36px] rounded-full bg-[#e5decb] flex items-center justify-center text-[#1c2420] active:scale-95"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => addProductToBill(p, 1, "manual")}
                          aria-label={`${p.name} jodo`}
                          className="min-h-[36px] min-w-[36px] rounded-full bg-[#1f6f5c] text-white flex items-center justify-center active:scale-95"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Search & Category filter pills */}
          <section className="space-y-2.5 pt-2">
            <div className="relative">
              <Search className="w-5 h-5 text-[#5a655f] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`${products.length} item me khojo (atta, chai, sabun, oil...)`}
                className="w-full min-h-[48px] pl-12 pr-10 rounded-full bg-white text-[15px] text-[#1c2420] placeholder:text-[#7c8781] shadow-sm border border-[#e5decb] focus:outline-none focus:ring-2 focus:ring-[#1f6f5c]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Search saaf karo"
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#5a655f]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {(["Sab", ...CATEGORY_LIST] as Array<"Sab" | CategoryId>).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    activeCategory === cat
                      ? "bg-[#1f6f5c] text-white"
                      : "bg-white text-[#1c2420] border border-[#e5decb]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {/* Full Catalogue Grid */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-1 text-xs text-[#5a655f] tabular-nums">
              <span>{filteredProducts.length} item dikh rahe hain</span>
              <span>Demo photos</span>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="soft-card rounded-3xl p-8 text-center text-[#5a655f]">
                Ye item abhi nahi mila. Dusra naam khojein ya Stock tab me naya item jodein.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredProducts.map((p) => {
                  const inBill = qtyByProduct[p.id] ?? 0;
                  return (
                    <div
                      key={p.id}
                      className={`soft-card rounded-2xl p-2.5 flex items-center gap-3 ${
                        inBill > 0 ? "ring-2 ring-[#1f6f5c] bg-[#f4fbf8]" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => addProductToBill(p, 1, "manual")}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left"
                      >
                        <ProductThumb product={p} size="md" showDemoTag />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-[15px] text-[#1c2420] truncate">
                            {p.name}
                          </div>
                          <div className="text-xs text-[#5a655f] truncate">
                            {p.brand} · Stock {formatQty(p.stock)} {p.unit}
                          </div>
                          <div className="mt-1 flex items-center gap-2.5 text-xs tabular-nums">
                            <span className="font-bold text-[#1c2420]">
                              Sales {formatRupeesExact(p.salesPrice)}
                            </span>
                            <span className="text-[#5a655f]">
                              Kharida {formatRupeesExact(p.purchasePrice)}
                            </span>
                          </div>
                        </div>
                      </button>

                      {/* Plus / Minus buttons (min 44px touch targets) */}
                      <div className="flex items-center gap-1 shrink-0">
                        {inBill > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => decrementProduct(p)}
                              aria-label={`${p.name} ghatao`}
                              className="min-h-[44px] min-w-[44px] rounded-full bg-[#e5decb] text-[#1c2420] flex items-center justify-center active:scale-95"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="min-w-[24px] text-center font-bold text-sm tabular-nums text-[#1f6f5c]">
                              {formatQty(inBill)}
                            </span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => addProductToBill(p, 1, "manual")}
                          aria-label={`${p.name} jodo`}
                          className="min-h-[44px] min-w-[44px] rounded-full bg-[#1f6f5c] text-white flex items-center justify-center active:scale-95"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Desktop pinned Bill panel */}
        <aside className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-[76px]">
          <div className="soft-card-lg rounded-3xl overflow-hidden">{billPanelContent}</div>
        </aside>
      </div>

      {/* Mobile floating mini-bar to open full Bill sheet */}
      {(totalItemCount > 0 || unmatched.length > 0) && !mobileBillOpen && (
        <div className="lg:hidden fixed bottom-[76px] left-3 right-3 z-30">
          <button
            type="button"
            onClick={() => setMobileBillOpen(true)}
            className={`w-full min-h-[54px] px-4 rounded-full shadow-xl flex items-center justify-between gap-3 active:scale-[0.98] transition-transform ${
              unmatched.length > 0
                ? "bg-[#b91c1c] text-white"
                : "bg-[#1f6f5c] text-white"
            }`}
          >
            <div className="text-left leading-tight">
              <div className="text-sm font-bold tabular-nums">
                {unmatched.length > 0
                  ? `${unmatched.length} item chunna baki`
                  : `${totalItemCount} item · ${formatRupeesExact(totalSales)}`}
              </div>
              <div className="text-[11px] opacity-90 tabular-nums">
                Is bill me profit: {formatRupeesExact(totalProfit)}
              </div>
            </div>
            <span className="px-3.5 py-2 rounded-full bg-white/20 text-xs font-bold whitespace-nowrap">
              Bill dekho
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bill Drawer Sheet */}
      {mobileBillOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end"
          onClick={() => setMobileBillOpen(false)}
        >
          <div
            className="w-full max-h-[90vh] bg-white rounded-t-3xl flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 pt-2">
              <div className="w-10 h-1.5 bg-[#d5cdbc] rounded-full mx-auto" />
              <button
                type="button"
                onClick={() => setMobileBillOpen(false)}
                aria-label="Bill band karo"
                className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#1c2420]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{billPanelContent}</div>
          </div>
        </div>
      )}

      {/* Searchable Picker Modal for Unmatched Voice / Camera */}
      <ItemPickerModal
        open={Boolean(pickerState)}
        title={
          pickerState?.mode === "unmatched"
            ? `Sahi item chuno (“${pickerState.heardText}”)`
            : "Dusra item chuno"
        }
        subtitle={
          pickerState?.mode === "unmatched"
            ? `Matra: ${formatQty(pickerState.qty)}`
            : "Photo ke liye sahi item select karein"
        }
        products={products}
        onClose={() => setPickerState(null)}
        onSelect={(product) => {
          if (pickerState?.mode === "unmatched") {
            addProductToBill(product, pickerState.qty, "voice", pickerState.heardText);
            setUnmatched((prev) => prev.filter((u) => u.id !== pickerState.unmatchedId));
            flashSaved(`${product.name} bill me jud gaya!`);
          } else if (pickerState?.mode === "camera" && cameraResult) {
            setCameraResult({
              ...cameraResult,
              matchedItemId: product.id,
              matchedName: product.name,
              confidence: "high",
              reason: "Aapne manually chuna",
            });
          }
          setPickerState(null);
        }}
      />
    </div>
  );
}
