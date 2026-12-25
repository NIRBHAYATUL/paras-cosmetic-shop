import { useEffect, useState } from "react";
import { Check, Globe, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import type { Lang, Translate } from "../i18n";
import { Btn, Card, Sheet } from "../components/ui";
import { ShopLogo } from "../components/ShopLogo";
import { nativeAppVersion, nativeCheckForUpdate } from "../utils/nativeCamera";

interface SettingsScreenProps {
  t: Translate;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onClearAll: () => void;
  onToast: (message: string) => void;
}

export function SettingsScreen({ t, lang, onChangeLang, onClearAll, onToast }: SettingsScreenProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [appVersion, setAppVersion] = useState<string | null>(null);

  useEffect(() => {
    setAppVersion(nativeAppVersion());
  }, []);

  const options: Array<{ id: Lang; label: string }> = [
    { id: "hi", label: t("hindi") },
    { id: "en", label: t("english") },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-[22px] leading-[1.1] font-semibold text-ink">{t("settingsTitle")}</h1>

      <Card className="px-4 py-4">
        <div className="flex items-center gap-2 text-berry">
          <Globe className="w-4 h-4" />
          <span className="text-[13px] font-semibold">{t("languageLabel")}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onChangeLang(option.id)}
              className={`tap min-h-[52px] rounded-2xl border text-[15px] font-semibold flex items-center justify-center gap-2 ${
                lang === option.id
                  ? "bg-berry text-white border-berry"
                  : "bg-surface text-ink border-line"
              }`}
            >
              {lang === option.id ? <Check className="w-4 h-4" /> : null}
              {option.label}
            </button>
          ))}
        </div>
      </Card>

      {appVersion ? (
        <Card className="px-4 py-4 space-y-3">
          <div className="flex items-center gap-2 text-berry">
            <RefreshCw className="w-4 h-4" />
            <span className="text-[13px] font-semibold">{t("updateTitle")}</span>
            <span className="ml-auto text-[12px] text-ink-2 num">
              {t("versionLabel")} {appVersion}
            </span>
          </div>
          <p className="text-[13px] text-ink-2 leading-relaxed">{t("updateBody")}</p>
          <Btn variant="secondary" full onClick={() => nativeCheckForUpdate()}>
            <RefreshCw className="w-4 h-4" />
            {t("updateCheck")}
          </Btn>
        </Card>
      ) : null}

      <Card className="px-4 py-4 space-y-3">
        <div className="flex items-center gap-2 text-green">
          <ShieldCheck className="w-4 h-4" />
          <span className="text-[13px] font-semibold">{t("dataTitle")}</span>
        </div>
        <p className="text-[13px] text-ink-2 leading-relaxed">{t("dataBody")}</p>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="tap w-full min-h-[48px] rounded-[12px] border border-danger/30 bg-danger-soft text-danger text-[14.5px] font-bold flex items-center justify-center gap-2"
        >
          <Trash2 className="w-4 h-4" />
          {t("clearData")}
        </button>
      </Card>

      <Card className="px-5 py-6 text-center anim-rise">
        <div className="flex justify-center">
          <ShopLogo size={64} />
        </div>
        <p className="mt-4 text-[20px] leading-tight font-extrabold name-shimmer">{t("builtBy")}</p>
        <div className="mx-auto mt-3 h-px w-16 gold-line" />
        <p className="mt-3 text-[13px] font-semibold text-ink-2">{t("appName")}</p>
        <p className="mt-0.5 text-[11.5px] text-ink-2">{t("aboutShort")}</p>
      </Card>

      <Sheet open={confirmOpen} onClose={() => setConfirmOpen(false)} title={t("clearTitle")}>
        <div className="space-y-4">
          <p className="text-[14px] text-ink-2 leading-relaxed">{t("clearBody")}</p>
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="secondary" onClick={() => setConfirmOpen(false)}>
              {t("keep")}
            </Btn>
            <Btn
              variant="danger"
              onClick={() => {
                onClearAll();
                setConfirmOpen(false);
                onToast(t("cleared"));
              }}
            >
              {t("clearYes")}
            </Btn>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
