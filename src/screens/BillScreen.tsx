import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Check, Keyboard, Mic, Plus, Search, Trash2, UserPlus, X } from "lucide-react";
import type { Bill, BillLine, CategoryId, Customer, PaymentMode, Product } from "../types";
import type { Lang, Translate } from "../i18n";
import { CATEGORY_KEYS, UNIT_KEYS } from "../i18n";
import { CATEGORY_LIST } from "../data/categories";
import { ProductThumb } from "../components/ProductThumb";
import { CameraSheet } from "../components/CameraSheet";
import { captureNativePhoto, dataUrlToFile, hasNativeCamera } from "../utils/nativeCamera";
import { Btn, Card, Chip, EmptyState, Field, inputClass, Sheet, Stepper } from "../components/ui";
import { formatQty, formatRupees, formatRupeesExact, makeId } from "../utils/format";
import { parseVoiceOrder } from "../utils/voiceMatch";
import { FUZZY_THRESHOLD, bestScore } from "../utils/fuzzy";
import { processProductPhoto } from "../utils/packshot";
import { detectProduct, fixVoice, matchItem } from "../utils/packshotAi";

function downscalePhoto(file: File, max: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve("");
    };
    img.src = url;
  });
}

interface BillScreenProps {
  t: Translate;
  lang: Lang;
  products: Product[];
  customers: Customer[];
  isOnline: boolean;
  onSaveBill: (payload: {
    lines: BillLine[];
    paymentMode: PaymentMode;
    customerId?: string;
    customerName?: string;
  }) => Bill;
  onAddCustomer: (name: string, phone: string, village: string) => Customer;
  onGoToStock: () => void;
  onSaved: (bill: Bill) => void;
}

interface UnmatchedLine {
  id: string;
  heardText: string;
  quantity: number;
}

export function BillScreen({
  t,
  lang,
  products,
  customers,
  isOnline,
  onSaveBill,
  onAddCustomer,
  onGoToStock,
  onSaved,
}: BillScreenProps) {
  const [lines, setLines] = useState<BillLine[]>([]);
  const [search, setSearch] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ product: Product; heard: string } | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<"all" | CategoryId>("all");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("Cash");
  const [customerId, setCustomerId] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custVillage, setCustVillage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [unmatched, setUnmatched] = useState<UnmatchedLine[]>([]);
  const [pickerFor, setPickerFor] = useState<UnmatchedLine | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const recognitionRef = useRef<any>(null);

  const qtyByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const line of lines) map[line.productId] = (map[line.productId] ?? 0) + line.quantity;
    return map;
  }, [lines]);

  const totalSales = Math.round(lines.reduce((sum, l) => sum + l.salesPrice * l.quantity, 0) * 100) / 100;
  const totalProfit = Math.round(lines.reduce((sum, l) => sum + (l.salesPrice - l.purchasePrice) * l.quantity, 0) * 100) / 100;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      if (category !== "all" && product.category !== category) return false;
      if (!query) return true;
      const fields = [product.name, product.brand, ...(product.aliases ?? [])];
      if (bestScore(query, fields) >= FUZZY_THRESHOLD) return true;
      return `${product.name} ${product.brand} ${(product.aliases ?? []).join(" ")}`.toLowerCase().includes(query);
    });
  }, [products, search, category]);

  // Local match na mile to AI se poochho — sirf suggestion, apne aap kuch nahi badalta.
  useEffect(() => {
    const query = search.trim();
    setSuggestion(null);
    if (query.length < 4 || filtered.length > 0 || products.length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const result = await matchItem(
        query,
        products.slice(0, 40).map((p) => ({ id: p.id, brand: p.brand, name: p.name, size: p.size }))
      );
      if (cancelled || !result) return;
      const product = products.find((p) => p.id === result.itemId);
      if (product) setSuggestion({ product, heard: result.heard });
    }, 700);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search, filtered, products]);

  function addProduct(product: Product, quantity = 1) {
    setError(null);
    setLines((prev) => {
      const index = prev.findIndex((line) => line.productId === product.id);
      if (index >= 0) {
        const next = [...prev];
        next[index] = { ...next[index], quantity: Math.round((next[index].quantity + quantity) * 100) / 100 };
        return next;
      }
      return [
        ...prev,
        {
          lineId: makeId("line"),
          productId: product.id,
          name: product.name,
          brand: product.brand,
          unit: product.unit,
          quantity,
          salesPrice: product.salesPrice,
          purchasePrice: product.purchasePrice,
          source: "manual",
        },
      ];
    });
  }

  function setQuantity(lineId: string, quantity: number) {
    setLines((prev) =>
      prev.map((line) => (line.lineId === lineId ? { ...line, quantity } : line))
    );
  }

  function setPrice(lineId: string, value: string) {
    const price = Number(value);
    setLines((prev) =>
      prev.map((line) =>
        line.lineId === lineId
          ? { ...line, salesPrice: Number.isFinite(price) ? Math.max(0, price) : line.salesPrice }
          : line
      )
    );
  }

  function removeLine(lineId: string) {
    setLines((prev) => prev.filter((line) => line.lineId !== lineId));
  }

  function stopListening() {
    try {
      recognitionRef.current?.stop();
    } catch {
      // already stopped
    }
    setListening(false);
  }

  async function applyHeard(text: string) {
    const cleaned = await fixVoice(text);
    const spoken = cleaned ?? text;
    if (cleaned && cleaned !== text) setTranscript(cleaned);
    const { matches, unknown } = parseVoiceOrder(spoken, products);
    for (const match of matches) addProduct(match.product, match.quantity);
    if (unknown.length > 0) {
      setUnmatched((prev) => [
        ...prev,
        ...unknown.map((row) => ({ id: makeId("uv"), heardText: row.heardText, quantity: row.quantity })),
      ]);
    }
    if (matches.length > 0) setVoiceNote(t("voiceMatched", { n: matches.length }));
    else if (unknown.length > 0) setVoiceNote(t("voiceUnmatched"));
  }

  function startListening() {
    setVoiceNote(null);
    const speechWindow = window as unknown as {
      SpeechRecognition?: any;
      webkitSpeechRecognition?: any;
    };
    const Ctor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceNote(t("voiceUnsupported"));
      return;
    }
    if (!isOnline) {
      setVoiceNote(t("voiceNoNet"));
      return;
    }
    try {
      const recognition = new Ctor();
      recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      let heard = "";

      recognition.onresult = (event: any) => {
        let text = "";
        for (let i = 0; i < event.results.length; i += 1) text += `${event.results[i][0].transcript} `;
        heard = text.replace(/\s+/g, " ").trim();
        setTranscript(heard);
      };
      recognition.onerror = (event: any) => {
        const code = String(event?.error ?? "");
        setListening(false);
        if (code === "not-allowed" || code === "service-not-allowed") setVoiceNote(t("voiceNotAllowed"));
        else if (code === "no-speech") setVoiceNote(t("voiceNoSpeech"));
        else if (code === "network") setVoiceNote(t("voiceNoNet"));
        else if (code !== "aborted") setVoiceNote(t("voiceError"));
      };
      recognition.onend = () => {
        setListening(false);
        if (heard) void applyHeard(heard);
      };
      recognitionRef.current = recognition;
      setTranscript("");
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setVoiceNote(t("voiceError"));
    }
  }

  const savingRef = useRef(false);

  async function handlePhotoFile(file: File) {
    const detection = await detectProduct(file);
    const result = await processProductPhoto(file, detection?.box);
    setPhoto(result.dataUrl);
    setVoiceNote(result.quality.ok ? t("photoNote") : t("photoSoftNote"));
    searchRef.current?.focus();
  }

  function submitBill() {
    if (savingRef.current) return;
    savingRef.current = true;
    window.setTimeout(() => {
      savingRef.current = false;
    }, 900);
    if (lines.length === 0) {
      setError(t("errNoItems"));
      return;
    }
    if (paymentMode === "Udhaar" && !customerId) {
      setError(t("errNoCustomer"));
      return;
    }
    const customer = customers.find((c) => c.id === customerId);
    const bill = onSaveBill({
      lines,
      paymentMode,
      customerId: paymentMode === "Udhaar" ? customerId : undefined,
      customerName: paymentMode === "Udhaar" ? customer?.name : undefined,
    });
    setLines([]);
    setCustomerId("");
    setPaymentMode("Cash");
    setSheetOpen(false);
    setError(null);
    onSaved(bill);
  }

  function addCustomerNow() {
    const name = custName.trim();
    if (!name) return;
    const customer = onAddCustomer(name, custPhone.trim(), custVillage.trim());
    setCustomerId(customer.id);
    setCustName("");
    setCustPhone("");
    setCustVillage("");
    setNewCustomerOpen(false);
  }

  const pickerProducts = useMemo(() => {
    const query = pickerSearch.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      `${product.name} ${product.brand}`.toLowerCase().includes(query)
    );
  }, [products, pickerSearch]);

  if (products.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-[22px] leading-[1.1] font-semibold text-ink">{t("billTitle")}</h1>
        <EmptyState
          mark={<Plus className="w-6 h-6" />}
          title={t("stockEmptyTitle")}
          body={t("stockEmptyBody")}
          action={<Btn onClick={onGoToStock}>{t("addItems")}</Btn>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      <h1 className="text-[22px] leading-[1.1] font-extrabold text-ink">{t("billTitle")}</h1>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={async () => {
            if (hasNativeCamera()) {
              const shot = await captureNativePhoto();
              if (shot.dataUrl) {
                const file = await dataUrlToFile(shot.dataUrl);
                if (file) {
                  await handlePhotoFile(file);
                  return;
                }
              }
              if (shot.unavailable) {
                if (navigator.mediaDevices && "getUserMedia" in navigator.mediaDevices) setCameraOpen(true);
                else fileRef.current?.click();
                return;
              }
              setPhoto(null);
              setVoiceNote(t("photoRetry"));
              return;
            }
            if (navigator.mediaDevices && "getUserMedia" in navigator.mediaDevices) setCameraOpen(true);
            else fileRef.current?.click();
          }}
          className="tap min-h-[64px] rounded-2xl bg-surface border border-line flex flex-col items-center justify-center gap-1 text-[13px] font-semibold text-ink"
        >
          <Camera className="w-[19px] h-[19px] text-berry" strokeWidth={2} />
          {t("billPhoto")}
        </button>
        <button
          type="button"
          onClick={listening ? stopListening : startListening}
          className={`tap min-h-[64px] rounded-2xl border flex flex-col items-center justify-center gap-1 text-[13px] font-semibold ${
            listening ? "bg-danger text-white border-danger" : "bg-surface text-ink border-line"
          }`}
        >
          <Mic className={`w-[19px] h-[19px] ${listening ? "text-white" : "text-berry"}`} strokeWidth={2} />
          {listening ? t("stopListening") : t("billVoice")}
        </button>
        <button
          type="button"
          onClick={() => searchRef.current?.focus()}
          className="tap min-h-[64px] rounded-2xl bg-surface border border-line flex flex-col items-center justify-center gap-1 text-[13px] font-semibold text-ink"
        >
          <Keyboard className="w-[19px] h-[19px] text-berry" strokeWidth={2} />
          {t("billType")}
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          await handlePhotoFile(file);
          event.target.value = "";
        }}
      />

      {photo ? (
        <div className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2.5 anim-fade">
          <img src={photo} alt="" className="w-12 h-12 rounded-xl object-cover" />
          <p className="text-[12.5px] font-medium text-ink-2">{t("photoNote")}</p>
          <button
            type="button"
            onClick={() => setPhoto(null)}
            aria-label={t("close")}
            className="ml-auto w-8 h-8 rounded-full bg-surface text-ink-2 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      <div className="relative">
        <Search className="w-5 h-5 text-ink-2 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={searchRef}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("searchItems")}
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

      {transcript || voiceNote ? (
        <div className="rounded-2xl bg-surface-2 px-4 py-3 text-[13px] text-ink-2 anim-fade">
          {transcript ? (
            <p>
              <span className="font-semibold text-ink">{t("heard")}:</span> “{transcript}”
            </p>
          ) : null}
          {voiceNote ? <p className="mt-1 text-berry font-medium">{voiceNote}</p> : null}
        </div>
      ) : null}

      {unmatched.length > 0 ? (
        <Card className="px-4 py-3 space-y-2">
          <p className="text-[13px] font-semibold text-ink">{t("voiceUnmatched")}</p>
          {unmatched.map((row) => (
            <div key={row.id} className="flex items-center justify-between gap-3">
              <span className="text-[14px] text-ink-2 truncate">
                “{row.heardText}” · {row.quantity}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <Btn
                  variant="secondary"
                  className="min-h-[40px] px-3 text-[13px]"
                  onClick={() => {
                    setPickerFor(row);
                    setPickerSearch(row.heardText);
                  }}
                >
                  {t("pickItem")}
                </Btn>
                <button
                  type="button"
                  onClick={() => setUnmatched((prev) => prev.filter((item) => item.id !== row.id))}
                  aria-label={t("remove")}
                  className="w-9 h-9 rounded-full bg-surface-2 text-ink-2 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </Card>
      ) : null}

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
        <Chip active={category === "all"} onClick={() => setCategory("all")}>
          {t("allCats")}
        </Chip>
        {CATEGORY_LIST.filter((cat) => products.some((p) => p.category === cat)).map((cat) => (
          <Chip key={cat} active={category === cat} onClick={() => setCategory(cat)}>
            {t(CATEGORY_KEYS[cat] ?? cat)}
          </Chip>
        ))}
      </div>

      <div className="flex items-baseline justify-between px-1 -mb-1">
        <h2 className="text-[15px] font-semibold text-ink">{t("itemsTitle")}</h2>
        <span className="text-[12px] font-semibold text-ink-2 num">{filtered.length}</span>
      </div>

      {suggestion ? (
        <Card className="px-4 py-3 flex items-center gap-3 anim-fade">
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-ink-2">{t("aiSuggestion")}</p>
            <p className="text-[14.5px] font-semibold text-ink truncate">
              {suggestion.product.name}
              {suggestion.product.brand && suggestion.product.brand !== "—" ? ` · ${suggestion.product.brand}` : ""}
            </p>
          </div>
          <Btn
            className="shrink-0 min-h-[40px] px-3 text-[13px]"
            onClick={() => {
              addProduct(suggestion.product, 1);
              setSuggestion(null);
              setSearch("");
            }}
          >
            {t("yes")}
          </Btn>
          <button
            type="button"
            onClick={() => setSuggestion(null)}
            aria-label={t("close")}
            className="shrink-0 w-8 h-8 rounded-full bg-surface-2 text-ink-2 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          mark={<Search className="w-6 h-6" />}
          title={t("noMatch")}
          body={t("searchItems")}
        />
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {filtered.map((product) => {
            const inBill = qtyByProduct[product.id] ?? 0;
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => addProduct(product)}
                className={`tap card p-2.5 text-left flex flex-col ${
                  inBill > 0 ? "border-berry/50 ring-2 ring-berry/10" : ""
                }`}
              >
                <div className="relative">
                  <ProductThumb product={product} size="lg" />
                  {inBill > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[26px] h-[26px] px-1.5 rounded-full bg-berry text-white text-[12px] font-bold flex items-center justify-center num">
                      {formatQty(inBill)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-2.5 text-[15px] font-medium text-ink leading-snug line-clamp-2 min-h-[40px]">
                  {product.name}
                </p>
                <div className="mt-1.5 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[16px] font-bold text-ink num tracking-[-0.01em]">
                      {formatRupeesExact(product.salesPrice)}
                    </p>
                    <p className="text-[12px] text-ink-2 num">
                      {formatQty(product.stock)} {t(UNIT_KEYS[product.unit] ?? product.unit)}
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-berry text-white flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {lines.length > 0 ? (
        <div className="fixed left-0 right-0 bottom-[76px] z-30 px-4 anim-rise">
          <div className="max-w-[720px] mx-auto card px-4 py-2.5 flex items-center justify-between gap-3 shadow-[0_10px_30px_rgba(26,21,24,0.14)]">
            <div>
              <p className="text-[11.5px] font-semibold text-ink-2 num">
                {t("itemsInBill", { n: lines.length })}
              </p>
              <p className="text-[18px] font-extrabold text-ink num">{formatRupeesExact(totalSales)}</p>
            </div>
            <Btn variant="primary" className="min-h-[44px] px-4" onClick={() => setSheetOpen(true)}>
              {t("viewBill")}
            </Btn>
          </div>
        </div>
      ) : null}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t("sheetBillTitle")}
        footer={
          <div className="space-y-2">
            {error ? <p className="text-[13px] font-semibold text-danger">{error}</p> : null}
            <Btn full size="lg" onClick={submitBill}>
              {t("saveBill")} · {formatRupeesExact(totalSales)}
            </Btn>
          </div>
        }
      >
        {lines.length === 0 ? (
          <EmptyState title={t("cartEmpty")} body={t("cartEmptyBody")} />
        ) : (
          <div className="space-y-3">
            {lines.map((line) => (
              <div key={line.lineId} className="rounded-2xl bg-surface-2 px-3 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-ink truncate">{line.name}</p>
                    <p className="text-[12px] text-ink-2">
                      {formatRupeesExact(line.salesPrice)} / {line.unit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(line.lineId)}
                    aria-label={t("remove")}
                    className="w-9 h-9 rounded-full bg-surface text-ink-2 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <Stepper
                    compact
                    value={line.quantity}
                    step={line.unit === "kg" ? 0.5 : 1}
                    min={0}
                    onChange={(next) => setQuantity(line.lineId, next)}
                    label={line.name}
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="decimal"
                      value={line.salesPrice}
                      onChange={(event) => setPrice(line.lineId, event.target.value)}
                      className="w-[92px] min-h-[44px] px-3 rounded-xl bg-surface border border-line text-[14px] text-right font-semibold text-ink num"
                    />
                    <span className="text-[14px] font-bold text-ink num min-w-[62px] text-right">
                      {formatRupeesExact(line.salesPrice * line.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            <div className="rounded-2xl bg-green-soft px-4 py-3 flex items-center justify-between">
              <span className="text-[13px] font-semibold text-green">{t("profitLabel")}</span>
              <span className="text-[15px] font-bold text-green num">{formatRupeesExact(totalProfit)}</span>
            </div>

            <div>
              <p className="text-[12px] font-semibold text-ink-2 mb-1.5 pl-1">{t("payment")}</p>
              <div className="grid grid-cols-3 gap-2">
                {(["Cash", "UPI", "Udhaar"] as PaymentMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setPaymentMode(mode);
                      setError(null);
                    }}
                    className={`tap min-h-[48px] rounded-2xl text-[14px] font-semibold border ${
                      paymentMode === mode
                        ? "bg-berry text-white border-berry"
                        : "bg-surface text-ink border-line"
                    }`}
                  >
                    {mode === "Cash" ? t("payCash") : mode === "UPI" ? t("payUpi") : t("payCredit")}
                  </button>
                ))}
              </div>
            </div>

            {paymentMode === "Udhaar" ? (
              <div className="rounded-2xl bg-gold-soft px-3 py-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-ink-2">{t("customerLabel")}</span>
                  <button
                    type="button"
                    onClick={() => setNewCustomerOpen(true)}
                    className="text-[13px] font-semibold text-berry flex items-center gap-1 min-h-[36px]"
                  >
                    <UserPlus className="w-4 h-4" />
                    {t("addCustomer")}
                  </button>
                </div>
                <select
                  value={customerId}
                  onChange={(event) => {
                    setCustomerId(event.target.value);
                    setError(null);
                  }}
                  className={inputClass}
                >
                  <option value="">{customers.length ? t("chooseCustomer") : t("noCustomersAdd")}</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} · {formatRupees(customer.balance)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        )}
      </Sheet>

      <CameraSheet
        open={cameraOpen}
        t={t}
        onClose={() => setCameraOpen(false)}
        onFallback={() => fileRef.current?.click()}
        onCapture={async (file) => {
          const detection = await detectProduct(file);
          const result = await processProductPhoto(file, detection?.box);
          setPhoto(result.dataUrl);
          setVoiceNote(result.quality.ok ? t("photoNote") : t("photoSoftNote"));
        }}
      />

      <Sheet open={newCustomerOpen} onClose={() => setNewCustomerOpen(false)} title={t("newCustomerTitle")}>
        <div className="space-y-3">
          <Field label={t("custName")}>
            <input value={custName} onChange={(event) => setCustName(event.target.value)} className={inputClass} />
          </Field>
          <Field label={t("custPhone")}>
            <input
              value={custPhone}
              onChange={(event) => setCustPhone(event.target.value)}
              inputMode="tel"
              className={inputClass}
            />
          </Field>
          <Field label={t("custVillage")}>
            <input value={custVillage} onChange={(event) => setCustVillage(event.target.value)} className={inputClass} />
          </Field>
          <Btn full onClick={addCustomerNow} disabled={!custName.trim()}>
            <Check className="w-4 h-4" />
            {t("saveCustomer")}
          </Btn>
        </div>
      </Sheet>

      <Sheet
        open={Boolean(pickerFor)}
        onClose={() => setPickerFor(null)}
        title={t("pickItem")}
      >
        <div className="space-y-3">
          <input
            value={pickerSearch}
            onChange={(event) => setPickerSearch(event.target.value)}
            placeholder={t("searchItems")}
            className={inputClass}
          />
          <div className="space-y-2">
            {pickerProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => {
                  if (pickerFor) {
                    addProduct(product, pickerFor.quantity);
                    setUnmatched((prev) => prev.filter((item) => item.id !== pickerFor.id));
                  }
                  setPickerFor(null);
                }}
                className="tap w-full min-h-[56px] px-3 rounded-2xl bg-surface-2 flex items-center gap-3 text-left"
              >
                <ProductThumb product={product} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-ink truncate">{product.name}</span>
                  <span className="block text-[15px] font-semibold text-ink num mt-0.5">{formatRupeesExact(product.salesPrice)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
