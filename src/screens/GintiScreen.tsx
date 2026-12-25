import { useMemo } from "react";
import { ClipboardCheck } from "lucide-react";
import type { Bill, Product } from "../types";
import type { Translate } from "../i18n";
import { UNIT_KEYS } from "../i18n";
import { ProductThumb } from "../components/ProductThumb";
import { Btn, Card, EmptyState, Stepper } from "../components/ui";
import { formatQty, formatRupees, getBilledQtyMap } from "../utils/format";

interface GintiScreenProps {
  t: Translate;
  products: Product[];
  bills: Bill[];
  draft: Record<string, number>;
  onDraftChange: (productId: string, counted: number) => void;
  onSave: () => { extraUnits: number; extraSales: number; extraProfit: number; updatedCount: number };
  onToast: (message: string) => void;
}

export function GintiScreen({ t, products, bills, draft, onDraftChange, onSave, onToast }: GintiScreenProps) {
  const billedMap = useMemo(() => getBilledQtyMap(bills), [bills]);

  const rows = products.map((product) => {
    const counted = Object.prototype.hasOwnProperty.call(draft, product.id) ? draft[product.id] : product.stock;
    const sold = Math.round((product.openingStock + product.receivedToday - counted) * 100) / 100;
    const billedToday = billedMap[product.id] ?? 0;
    const unbilled = Math.round((sold - billedToday) * 100) / 100;
    const extraSales = unbilled > 0 ? unbilled * product.salesPrice : 0;
    const extraProfit = unbilled > 0 ? unbilled * (product.salesPrice - product.purchasePrice) : 0;
    return { product, counted, sold, billedToday, unbilled, extraSales, extraProfit };
  });

  const totals = rows.reduce(
    (acc, row) => ({
      extraUnits: acc.extraUnits + (row.unbilled > 0 ? row.unbilled : 0),
      extraSales: acc.extraSales + row.extraSales,
      extraProfit: acc.extraProfit + row.extraProfit,
    }),
    { extraUnits: 0, extraSales: 0, extraProfit: 0 }
  );

  return (
    <div className="space-y-4 pb-44">
      <div>
        <h1 className="text-[22px] leading-[1.1] font-semibold text-ink">{t("countTitle")}</h1>
        <p className="text-[13px] text-ink-2 mt-0.5">{t("countIntro")}</p>
      </div>

      {products.length === 0 ? (
        <EmptyState
          mark={<ClipboardCheck className="w-6 h-6" />}
          title={t("emptyCountTitle")}
          body={t("emptyCountBody")}
        />
      ) : (
        <>
          <Card className="px-4 py-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[11px] text-ink-2">{t("extraSold")}</p>
                <p className="text-[16px] font-bold text-ink num">{formatQty(totals.extraUnits)}</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-2">{t("extraSales")}</p>
                <p className="text-[16px] font-bold text-ink num">{formatRupees(totals.extraSales)}</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-2">{t("extraProfit")}</p>
                <p className="text-[16px] font-bold text-green num">{formatRupees(totals.extraProfit)}</p>
              </div>
            </div>
          </Card>

          <div className="space-y-2">
            {rows.map((row) => (
              <Card key={row.product.id} flat className="px-3.5 py-3">
                <div className="flex items-start gap-3">
                  <ProductThumb product={row.product} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-ink leading-snug">
                      {row.product.name}
                    </p>
                    <p className="text-[11px] text-ink-2 num mt-0.5">
                      {t("opening")} {formatQty(row.product.openingStock)} · {t("received")}{" "}
                      {formatQty(row.product.receivedToday)} · {t("sold")} {formatQty(row.sold)}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-ink-2">{t("counted")}</span>
                  <Stepper
                    compact
                    value={row.counted}
                    step={row.product.unit === "kg" ? 0.5 : 1}
                    min={0}
                    onChange={(next) => onDraftChange(row.product.id, next)}
                    label={row.product.name}
                  />
                </div>
                {row.unbilled > 0 ? (
                  <p className="mt-2 text-[11px] font-semibold text-gold num">
                    {t("extraSold")}: {formatQty(row.unbilled)}{" "}
                    {t(UNIT_KEYS[row.product.unit] ?? row.product.unit)} ·{" "}
                    {formatRupees(row.extraSales)}
                  </p>
                ) : null}
              </Card>
            ))}
          </div>

          <div className="fixed left-0 right-0 bottom-[calc(88px+env(safe-area-inset-bottom))] z-30 px-4">
            <div className="max-w-[720px] mx-auto">
              <Btn
                full
                size="lg"
                onClick={() => {
                  const result = onSave();
                  onToast(
                    `${t("countSaved")} · ${result.updatedCount} ${t("items")} · ${formatRupees(
                      result.extraSales
                    )}`
                  );
                }}
              >
                {t("saveCount")}
              </Btn>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
