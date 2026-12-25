import { useMemo, useRef, useState } from "react";
import { Camera, Check, ImagePlus, Plus, Search, X } from "lucide-react";
import type { CategoryId, Product } from "../types";
import { CATEGORY_LIST } from "../data/categories";
import { ProductThumb } from "./ProductThumb";
import {
  compressImageFile,
  formatQty,
  formatRupees,
  formatRupeesExact,
  getExpiryStatus,
  suggestPurchasePrice,
} from "../utils/format";

interface StockScreenProps {
  products: Product[];
  onQuickRestock: (productId: string, qty: number) => void;
  onAddProduct: (product: Omit<Product, "id" | "openingStock" | "receivedToday">) => void;
}

type StockFilter = "all" | "low" | "expiry" | "fast";

export function StockScreen({ products, onQuickRestock, onAddProduct }: StockScreenProps) {
  const [filter, setFilter] = useState<StockFilter>("all");
  const [category, setCategory] = useState<"Sab" | CategoryId>("Sab");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Add new item modal
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [newCategory, setNewCategory] = useState<CategoryId>("Kirana");
  const [unit, setUnit] = useState("pack");
  const [salesPrice, setSalesPrice] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [purchaseEdited, setPurchaseEdited] = useState(false);
  const [quantity, setQuantity] = useState("10");
  const [expiryDate, setExpiryDate] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);

  const stats = useMemo(() => {
    const low = products.filter((p) => p.stock <= p.lowThreshold).length;
    const exp = products.filter((p) => {
      const s = getExpiryStatus(p.expiryDate).status;
      return s === "expired" || s === "soon";
    }).length;
    const stockValue = products.reduce((s, p) => s + p.stock * p.purchasePrice, 0);
    return { low, exp, stockValue };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== "Sab" && p.category !== category) return false;
      if (filter === "low" && p.stock > p.lowThreshold) return false;
      if (filter === "fast" && !p.fastMoving) return false;
      if (filter === "expiry") {
        const s = getExpiryStatus(p.expiryDate).status;
        if (s !== "expired" && s !== "soon") return false;
      }
      if (!q) return true;
      const hay = `${p.name} ${p.brand} ${p.category} ${(p.aliases ?? []).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [products, category, filter, search]);

  function flash(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  async function handlePickedPhoto(file: File | undefined) {
    if (!file) return;
    try {
      const res = await compressImageFile(file, 480, 0.72);
      setPhotoDataUrl(res.dataUrl);
    } catch {
      setFormError("Photo load karne me dikkat aayi.");
    } finally {
      if (cameraRef.current) cameraRef.current.value = "";
      if (galleryRef.current) galleryRef.current.value = "";
    }
  }

  function resetForm() {
    setName("");
    setBrand("");
    setNewCategory("Kirana");
    setUnit("pack");
    setSalesPrice("");
    setPurchasePrice("");
    setPurchaseEdited(false);
    setQuantity("10");
    setExpiryDate("");
    setPhotoDataUrl(undefined);
    setFormError(null);
  }

  function handleSubmitNewItem() {
    const trimmedName = name.trim();
    const sPrice = Number(salesPrice);
    const pPrice = Number(purchasePrice);
    const qty = Number(quantity);

    if (!trimmedName) {
      setFormError("Item ka naam likho.");
      return;
    }
    if (!Number.isFinite(sPrice) || sPrice <= 0) {
      setFormError("Sales ₹ price sahi daalo.");
      return;
    }
    if (!Number.isFinite(pPrice) || pPrice <= 0) {
      setFormError("Kharida ₹ price sahi daalo.");
      return;
    }
    if (!Number.isFinite(qty) || qty < 0) {
      setFormError("Matra (quantity) sahi daalo.");
      return;
    }

    onAddProduct({
      name: trimmedName,
      brand: brand.trim() || "Local",
      category: newCategory,
      unit: unit.trim() || "pcs",
      salesPrice: sPrice,
      purchasePrice: pPrice,
      stock: qty,
      lowThreshold: Math.max(2, Math.round(qty * 0.25)),
      expiryDate: expiryDate || undefined,
      photoUrl: photoDataUrl,
      isDemoPhoto: !photoDataUrl,
      allowHalf: unit === "kg" || unit === "litre",
      aliases: [trimmedName.toLowerCase()],
    });

    resetForm();
    setShowAdd(false);
    flash(`${trimmedName} stock list me jud gaya!`);
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md bg-[#1f6f5c] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-sm font-semibold">
          <Check className="w-5 h-5 text-[#fcd34d] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1c2420]">Stock</h1>
          <p className="text-sm text-[#5a655f] mt-0.5 tabular-nums">
            {products.length} item · Maal keemat {formatRupees(stats.stockValue)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="min-h-[48px] px-4 rounded-full bg-[#1f6f5c] text-white font-semibold text-sm flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Naya item jodo
        </button>
      </div>

      {/* Filter pills + summary */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ["all", `Sab (${products.length})`],
            ["low", `Low stock (${stats.low})`],
            ["expiry", `Expiry (${stats.exp})`],
            ["fast", "Fast 12"],
          ] as Array<[StockFilter, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 ${
              filter === id
                ? id === "expiry"
                  ? "bg-[#b91c1c] text-white"
                  : id === "low"
                  ? "bg-[#d97706] text-white"
                  : "bg-[#1f6f5c] text-white"
                : "bg-white text-[#1c2420] border border-[#e5decb]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Search + Category select */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#5a655f] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Stock me khojo..."
            className="w-full min-h-[48px] pl-12 pr-4 rounded-full bg-white text-[15px] shadow-sm border border-[#e5decb] focus:outline-none focus:ring-2 focus:ring-[#1f6f5c]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as "Sab" | CategoryId)}
          className="min-h-[48px] px-4 rounded-full bg-white text-sm font-semibold text-[#1c2420] border border-[#e5decb] shadow-sm"
        >
          <option value="Sab">Sab category</option>
          {CATEGORY_LIST.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Stock cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map((p) => {
          const isLow = p.stock <= p.lowThreshold;
          const exp = getExpiryStatus(p.expiryDate);

          return (
            <div key={p.id} className="soft-card rounded-2xl p-3 flex items-center gap-3">
              <ProductThumb product={p} size="md" showDemoTag />

              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[15px] text-[#1c2420] truncate">{p.name}</div>
                <div className="text-xs text-[#5a655f] truncate mt-0.5">
                  {p.brand} · {p.category}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs tabular-nums">
                  <span className="font-bold text-[#1c2420]">
                    Sales {formatRupeesExact(p.salesPrice)}
                  </span>
                  <span className="text-[#5a655f]">
                    Kharida {formatRupeesExact(p.purchasePrice)}
                  </span>
                </div>

                {/* Clear low-stock and expiry tags */}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                  <span className="font-bold text-[#1f6f5c] tabular-nums">
                    Stock: {formatQty(p.stock)} {p.unit}
                  </span>
                  {isLow && (
                    <span className="font-bold text-[#b45309]">Low stock</span>
                  )}
                  {(exp.status === "expired" || exp.status === "soon") && (
                    <span className="font-bold text-[#b91c1c]">Exp: {exp.label}</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onQuickRestock(p.id, 6);
                  flash(`${p.name} me +6 stock joda gaya!`);
                }}
                className="min-h-[48px] min-w-[54px] px-3 rounded-2xl bg-[#e7f2ef] text-[#1f6f5c] font-display font-bold text-sm flex flex-col items-center justify-center shrink-0 active:scale-95 transition-transform"
              >
                <span>+6</span>
                <span className="text-[10px] font-sans font-medium">Aaya</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Naya item jodo Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[90vh] bg-[#faf6ee] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5decb]">
              <h3 className="font-display text-lg font-bold text-[#1c2420]">Naya item jodo</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[44px] min-w-[44px] rounded-full bg-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {/* Photo upload from Camera or Gallery */}
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 rounded-2xl bg-[#f0e9da] overflow-hidden flex items-center justify-center shrink-0 border border-[#e5decb]">
                  {photoDataUrl ? (
                    <img src={photoDataUrl} alt="Naya item" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-[#5a655f] text-center px-1">Photo optional</span>
                  )}
                </div>
                <div className="flex flex-col gap-2 flex-1">
                  <button
                    type="button"
                    onClick={() => cameraRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-full bg-white border border-[#e5decb] text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4 text-[#1f6f5c]" />
                    Camera se photo
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-full bg-white border border-[#e5decb] text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <ImagePlus className="w-4 h-4 text-[#d97706]" />
                    Gallery se chuno
                  </button>
                  <input
                    ref={cameraRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => handlePickedPhoto(e.target.files?.[0])}
                    className="hidden"
                  />
                  <input
                    ref={galleryRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePickedPhoto(e.target.files?.[0])}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#5a655f] pl-1">Item ka naam *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jaise: Parle-G Gold 100g"
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-white border border-[#e5decb] text-[15px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#5a655f] pl-1">Brand</label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Jaise: Parle"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-white border border-[#e5decb] text-[15px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#5a655f] pl-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CategoryId)}
                    className="w-full min-h-[48px] px-3 rounded-2xl bg-white border border-[#e5decb] text-sm font-semibold"
                  >
                    {CATEGORY_LIST.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#5a655f] pl-1">Sales ₹ (bechne ka rate) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={salesPrice}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSalesPrice(val);
                      if (!purchaseEdited && Number(val) > 0) {
                        setPurchasePrice(String(suggestPurchasePrice(Number(val))));
                      }
                    }}
                    placeholder="₹"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-white border border-[#e5decb] text-[15px] tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#5a655f] pl-1">Kharida ₹ (thok rate) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={purchasePrice}
                    onChange={(e) => {
                      setPurchaseEdited(true);
                      setPurchasePrice(e.target.value);
                    }}
                    placeholder="₹ (~80%)"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-white border border-[#e5decb] text-[15px] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#5a655f] pl-1">Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full min-h-[48px] px-3 rounded-2xl bg-white border border-[#e5decb] text-[15px] tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#5a655f] pl-1">Unit</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full min-h-[48px] px-2.5 rounded-2xl bg-white border border-[#e5decb] text-sm font-semibold"
                  >
                    <option value="pack">pack</option>
                    <option value="pcs">pcs</option>
                    <option value="kg">kg</option>
                    <option value="bottle">bottle</option>
                    <option value="box">box</option>
                    <option value="tube">tube</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#5a655f] pl-1">Expiry</label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full min-h-[48px] px-2 rounded-2xl bg-white border border-[#e5decb] text-xs"
                  />
                </div>
              </div>

              {Number(salesPrice) > 0 && Number(purchasePrice) > 0 && (
                <div className="text-xs text-[#1f6f5c] bg-[#e7f2ef] rounded-2xl px-3.5 py-2 tabular-nums">
                  Har {unit} pe profit:{" "}
                  <strong>{formatRupeesExact(Number(salesPrice) - Number(purchasePrice))}</strong>
                </div>
              )}

              {formError && (
                <div className="text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] border border-[#fca5a5] rounded-xl px-3 py-2">
                  {formError}
                </div>
              )}
            </div>

            <div className="px-5 py-4 border-t border-[#e5decb] bg-white">
              <button
                type="button"
                onClick={handleSubmitNewItem}
                className="w-full min-h-[52px] rounded-full bg-[#1f6f5c] text-white font-display font-bold text-base shadow-md active:scale-[0.98]"
              >
                Item save karo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
