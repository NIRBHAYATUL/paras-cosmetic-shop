import { useMemo, useRef, useState } from "react";
import { Camera, ImagePlus, Package, Plus, Search, X } from "lucide-react";
import type { CategoryId, Product } from "../types";
import type { Translate } from "../i18n";
import { CATEGORY_KEYS, UNIT_KEYS } from "../i18n";
import { CATEGORY_LIST } from "../data/categories";
import { processProductPhoto } from "../utils/packshot";
import { FUZZY_THRESHOLD, bestScore } from "../utils/fuzzy";
import { detectProduct } from "../utils/packshotAi";
import { ProductThumb } from "../components/ProductThumb";
import { CameraSheet } from "../components/CameraSheet";
import { captureNativePhoto, dataUrlToFile, hasNativeCamera } from "../utils/nativeCamera";
import { Btn, Card, Chip, EmptyState, Field, inputClass, Sheet, Stepper } from "../components/ui";
import {
  compressImageFile,
  formatQty,
  formatRupees,
  formatRupeesExact,
  getExpiryStatus,
  suggestPurchasePrice,
} from "../utils/format";

interface StockScreenProps {
  t: Translate;
  products: Product[];
  onAddProduct: (item: Omit<Product, "id" | "openingStock" | "receivedToday">) => void;
  onRestock: (productId: string, qty: number) => void;
  onToast: (message: string) => void;
}

type Filter = "all" | "low" | "expiry";

const UNITS = ["pack", "pcs", "kg", "bottle", "box", "tube"];

export function StockScreen({ t, products, onAddProduct, onRestock, onToast }: StockScreenProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [mode, setMode] = useState<"stock" | "price">("stock");
  const [photoIssue, setPhotoIssue] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [rawPreview, setRawPreview] = useState<string | null>(null);
  const [priceCat, setPriceCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [restockFor, setRestockFor] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState(10);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<CategoryId>("Cosmetic");
  const [selling, setSelling] = useState("");
  const [cost, setCost] = useState("");
  const [costTouched, setCostTouched] = useState(false);
  const [qty, setQty] = useState("10");
  const [unit, setUnit] = useState("pcs");
  const [expiry, setExpiry] = useState("");
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

  const galleryRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);

  const stockValue = products.reduce((sum, product) => sum + product.stock * product.purchasePrice, 0);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      if (query) {
        const fields = [product.name, product.brand, ...(product.aliases ?? [])];
        const hit = `${product.name} ${product.brand}`.toLowerCase().includes(query) || bestScore(query, fields) >= FUZZY_THRESHOLD;
        if (!hit) return false;
      }
      if (filter === "low" && product.stock > product.lowThreshold) return false;
      if (filter === "expiry") {
        const status = getExpiryStatus(product.expiryDate).status;
        if (status !== "expired" && status !== "soon") return false;
      }
      return true;
    });
  }, [products, search, filter]);

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoIssue(false);
    setPhotoError(null);
    setRawPreview(URL.createObjectURL(file));
    try {
      const detection = await detectProduct(file);
      const result = await processProductPhoto(file, detection?.box);
      // Guard sirf note deta hai — photo hamesha item ke saath jaati hai.
      setPhoto(result.dataUrl);
      setPhotoIssue(!result.quality.ok);
    } catch {
      const fallback = await processProductPhoto(file).catch(() => null);
      setPhoto(fallback?.dataUrl);
      setPhotoIssue(true);
    }
  }

  function resetForm() {
    setName("");
    setBrand("");
    setCategory("Cosmetic");
    setSelling("");
    setCost("");
    setCostTouched(false);
    setQty("10");
    setUnit("pcs");
    setExpiry("");
    setPhoto(undefined);
    setFormError(null);
  }

  function submitItem() {
    const trimmed = name.trim();
    const sellingPrice = Number(selling);
    const costPrice = Number(cost);
    const quantity = Number(qty);

    if (!trimmed) return setFormError(t("errName"));
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) return setFormError(t("errSelling"));
    if (!Number.isFinite(costPrice) || costPrice <= 0) return setFormError(t("errCost"));
    if (!Number.isFinite(quantity) || quantity < 0) return setFormError(t("errQty"));

    onAddProduct({
      name: trimmed,
      brand: brand.trim() || "—",
      category,
      unit,
      salesPrice: sellingPrice,
      purchasePrice: costPrice,
      stock: quantity,
      lowThreshold: Math.max(2, Math.round(quantity * 0.25)),
      expiryDate: expiry || undefined,
      photoUrl: photo,
      isDemoPhoto: false,
      allowHalf: unit === "kg",
      aliases: [trimmed.toLowerCase(), brand.trim().toLowerCase()].filter(Boolean),
    });
    resetForm();
    setAddOpen(false);
    onToast(t("itemSaved", { name: trimmed }));
  }

  const priceRows = useMemo(
    () => products.filter((product) => priceCat === "all" || product.category === priceCat),
    [products, priceCat]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-[1.1] font-semibold text-ink">{t("stockTitle")}</h1>
          <p className="text-[13px] text-ink-2 mt-0.5 num">
            {products.length} {t("items")} · {t("stockValueCost")} {formatRupees(stockValue)}
          </p>
        </div>
        <Btn className="min-h-[44px] px-4" onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4" />
          {t("addItem")}
        </Btn>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
        {([
          { id: "stock" as const, label: t("segStock") },
          { id: "price" as const, label: t("segPrice") },
        ]).map((seg) => (
          <button
            key={seg.id}
            type="button"
            onClick={() => setMode(seg.id)}
            className={`tap min-h-[40px] rounded-xl text-[13.5px] font-semibold transition-colors ${
              mode === seg.id ? "bg-surface text-ink shadow-[0_1px_2px_rgba(27,18,20,0.06)]" : "text-ink-2"
            }`}
          >
            {seg.label}
          </button>
        ))}
      </div>

      {mode === "price" ? (
        <div className="space-y-3">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            <Chip active={priceCat === "all"} onClick={() => setPriceCat("all")}>
              {t("allCategories")}
            </Chip>
            {CATEGORY_LIST.map((id) => (
              <Chip key={id} active={priceCat === id} onClick={() => setPriceCat(id)}>
                {t(CATEGORY_KEYS[id] ?? id)}
              </Chip>
            ))}
          </div>
          {priceRows.length === 0 ? (
            <EmptyState mark={<Package className="w-6 h-6" />} title={t("priceTitle")} body={t("stockEmptyBody")} />
          ) : (
            <div className="space-y-2">
              {priceRows.map((product) => {
                const margin = product.salesPrice - product.purchasePrice;
                return (
                  <Card key={product.id} flat className="px-3.5 py-3">
                    <div className="flex items-center gap-3">
                      <ProductThumb product={product} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14.5px] font-semibold text-ink truncate">{product.name}</p>
                        <p className="text-[12px] text-ink-2 truncate">
                          {t(CATEGORY_KEYS[product.category] ?? product.category)}
                        </p>
                      </div>
                      <div className="text-right shrink-0 num">
                        <p className="text-[14px] font-bold text-ink">{formatRupeesExact(product.salesPrice)}</p>
                        <p className="text-[11.5px] text-ink-2">
                          {t("purchasePrice")} {formatRupeesExact(product.purchasePrice)}
                        </p>
                        <p className={`text-[11.5px] font-semibold ${margin >= 0 ? "text-green" : "text-danger"}`}>
                          {t("marginLabel")} {formatRupeesExact(margin)}
                        </p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          mark={<Package className="w-6 h-6" />}
          title={t("stockEmptyTitle")}
          body={t("stockEmptyBody")}
          action={<Btn onClick={() => setAddOpen(true)}>{t("addItem")}</Btn>}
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

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
            {(
              [
                ["all", t("filtersAll")],
                ["low", t("filtersLow")],
                ["expiry", t("filtersExpiry")],
              ] as Array<[Filter, string]>
            ).map(([id, label]) => (
              <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>
                {label}
              </Chip>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState mark={<Search className="w-6 h-6" />} title={t("noMatch")} body={t("search")} />
          ) : (
            <div className="space-y-2">
              {filtered.map((product) => {
                const low = product.stock <= product.lowThreshold;
                const expiryStatus = getExpiryStatus(product.expiryDate);
                return (
                  <Card key={product.id} flat className="px-3.5 py-3">
                    <div className="flex items-center gap-3">
                      <ProductThumb product={product} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-ink truncate">{product.name}</p>
                        <p className="text-[12px] text-ink-2 truncate">
                          {product.brand} · {t(CATEGORY_KEYS[product.category] ?? product.category)}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[12px] num">
                          <span className="font-bold text-ink">{formatRupeesExact(product.salesPrice)}</span>
                          <span className="text-ink-2">/ {formatRupeesExact(product.purchasePrice)} ·</span>
                          <span className={low ? "text-danger font-semibold" : "text-ink-2"}>
                            {formatQty(product.stock)} {t(UNIT_KEYS[product.unit] ?? product.unit)}
                          </span>
                          {expiryStatus.status === "expired" || expiryStatus.status === "soon" ? (
                            <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-semibold text-danger">
                              {t("expiryTag")}
                            </span>
                          ) : null}
                          {low ? (
                            <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold">
                              {t("lowTag")}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setRestockFor(product);
                          setRestockQty(10);
                        }}
                        className="tap min-h-[44px] px-3 rounded-full bg-berry-soft text-berry text-[13px] font-semibold shrink-0"
                      >
                        {t("restock")}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <CameraSheet
        open={cameraOpen}
        t={t}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => pickPhoto(file)}
        onFallback={() => galleryRef.current?.click()}
      />

      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title={t("addItem")}>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="relative w-[88px] h-[88px] rounded-2xl bg-white border border-line overflow-hidden flex items-center justify-center shrink-0">
              {photo ? (
                <img src={photo} alt="" className="w-full h-full object-contain" />
              ) : rawPreview ? (
                <img src={rawPreview} alt="" className="w-full h-full object-cover opacity-45" />
              ) : (
                <div className="w-[64px] h-[64px] rounded-lg border-2 border-dashed border-line flex items-center justify-center">
                  <ImagePlus className="w-5 h-5 text-ink-2" />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <button
                type="button"
                onClick={async () => {
                  if (hasNativeCamera()) {
                    const shot = await captureNativePhoto();
                    if (shot.dataUrl) {
                      const file = await dataUrlToFile(shot.dataUrl);
                      if (file) {
                        await pickPhoto(file);
                        return;
                      }
                    }
                    if (shot.unavailable) {
                      if (navigator.mediaDevices && "getUserMedia" in navigator.mediaDevices) setCameraOpen(true);
                      else cameraRef.current?.click();
                      return;
                    }
                    setPhotoIssue(true);
                    setPhotoError(t("cameraUnavailable"));
                    setRawPreview(null);
                    return;
                  }
                  if (navigator.mediaDevices && "getUserMedia" in navigator.mediaDevices) setCameraOpen(true);
                  else cameraRef.current?.click();
                }}
                className="tap min-h-[44px] rounded-full bg-surface-2 text-[13px] font-semibold text-ink flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                {photo ? t("changePhoto") : t("camera")}
              </button>
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                className="tap min-h-[44px] rounded-full bg-surface-2 text-[13px] font-semibold text-ink flex items-center justify-center gap-2"
              >
                <ImagePlus className="w-4 h-4" />
                {t("gallery")}
              </button>
            </div>
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(event) => pickPhoto(event.target.files?.[0])}
              className="hidden"
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              onChange={(event) => pickPhoto(event.target.files?.[0])}
              className="hidden"
            />
          </div>
          <p className={`text-[12px] font-medium leading-snug ${photoError ? "text-danger" : "text-ink-2"}`}>
            {photoError ?? (photoIssue ? t("photoSoftNote") : t("photoGuide"))}
          </p>

          <Field label={t("itemName")}>
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
          </Field>

          <div className="grid grid-cols-2 gap-2.5">
            <Field label={t("brand")}>
              <input value={brand} onChange={(event) => setBrand(event.target.value)} className={inputClass} />
            </Field>
            <Field label={t("category")}>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as CategoryId)}
                className={inputClass}
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(CATEGORY_KEYS[cat] ?? cat)}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Field label={t("sellingPrice")}>
              <input
                type="number"
                inputMode="decimal"
                value={selling}
                min={0}
                onChange={(event) => {
                  setSelling(event.target.value.replace(/[^0-9.]/g, ""));
                  if (!costTouched && Number(event.target.value) > 0) {
                    setCost(String(suggestPurchasePrice(Number(event.target.value))));
                  }
                }}
                className={inputClass}
              />
            </Field>
            <Field label={t("costPrice")}>
              <input
                type="number"
                inputMode="decimal"
                value={cost}
                min={0}
                onChange={(event) => {
                  setCostTouched(true);
                  setCost(event.target.value.replace(/[^0-9.]/g, ""));
                }}
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <Field label={t("quantity")}>
              <input
                type="number"
                inputMode="decimal"
                value={qty}
                onChange={(event) => setQty(event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label={t("unit")}>
              <select value={unit} onChange={(event) => setUnit(event.target.value)} className={inputClass}>
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {t(UNIT_KEYS[u] ?? u)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("expiry")}>
              <input
                type="date"
                value={expiry}
                onChange={(event) => setExpiry(event.target.value)}
                className={`${inputClass} px-2 text-[13px]`}
              />
            </Field>
          </div>

          {Number(selling) > 0 && Number(cost) > 0 ? (
            <p className="text-[13px] text-green bg-green-soft rounded-2xl px-3.5 py-2 num">
              {t("perUnitProfit", { unit: t(UNIT_KEYS[unit] ?? unit) })}:{" "}
              <strong>{formatRupeesExact(Number(selling) - Number(cost))}</strong>
            </p>
          ) : null}

          {formError ? <p className="text-[13px] font-semibold text-danger">{formError}</p> : null}

          <Btn full size="lg" onClick={submitItem}>
            {t("saveItem")}
          </Btn>
        </div>
      </Sheet>

      <Sheet
        open={Boolean(restockFor)}
        onClose={() => setRestockFor(null)}
        title={t("restockTitle")}
        footer={
          <Btn
            full
            size="lg"
            onClick={() => {
              if (!restockFor) return;
              onRestock(restockFor.id, restockQty);
              onToast(
                t("stockAdded", {
                  qty: restockQty,
                  unit: t(UNIT_KEYS[restockFor.unit] ?? restockFor.unit),
                })
              );
              setRestockFor(null);
            }}
          >
            {t("addStock")}
          </Btn>
        }
      >
        {restockFor ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <ProductThumb product={restockFor} size="md" />
              <div>
                <p className="text-[15px] font-semibold text-ink">{restockFor.name}</p>
                <p className="text-[12px] text-ink-2 num">
                  {t("inStock")}: {formatQty(restockFor.stock)}{" "}
                  {t(UNIT_KEYS[restockFor.unit] ?? restockFor.unit)}
                </p>
              </div>
            </div>
            <p className="text-[14px] text-ink-2">{t("restockBody")}</p>
            <div className="flex justify-center">
              <Stepper value={restockQty} onChange={setRestockQty} step={1} min={1} />
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
