import { useState } from "react";
import type { Lang, Translate } from "../i18n";
import { makeT } from "../i18n";
import { ShopLogo } from "./ShopLogo";
import { Btn } from "./ui";

export function LanguageGate({
  t,
  onChoose,
}: {
  t: Translate;
  onChoose: (lang: Lang) => void;
}) {
  const [picked, setPicked] = useState<Lang>("hi");
  const pickedT = makeT(picked);

  const options: Array<{ id: Lang; label: string; sub: string }> = [
    { id: "hi", label: "हिंदी", sub: "Hindi" },
    { id: "en", label: "English", sub: "English" },
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col px-5 pt-12 pb-8">
      <div className="mx-auto w-full max-w-[420px] flex-1 flex flex-col">
        <div className="flex flex-col items-center text-center anim-rise">
          <ShopLogo size={68} />
          <h1 className="mt-5 text-[24px] font-extrabold text-ink tracking-[-0.02em]">{t("appName")}</h1>
          <p className="mt-1 text-[13px] text-ink-2">{t("tagline")}</p>
        </div>

        <div className="mt-10 text-center">
          <h2 className="text-[22px] font-extrabold text-ink tracking-[-0.02em]">भाषा चुनिए</h2>
          <p className="text-[15px] font-semibold text-ink-2 mt-0.5">Choose your language</p>
          <p className="mt-3 text-[13px] text-ink-2 leading-relaxed">
            ऐप इसी भाषा में चलेगा। बाद में सेटिंग से बदल सकते हैं।
            <br />
            The app will use this language. You can change it later in Settings.
          </p>
        </div>

        <div className="mt-6 space-y-3">
          {options.map((option) => {
            const active = picked === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setPicked(option.id)}
                aria-pressed={active}
                className={`tap w-full min-h-[64px] px-5 rounded-2xl flex items-center justify-between gap-3 border bg-surface ${
                  active ? "border-berry ring-2 ring-berry/15" : "border-line"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      active ? "border-berry" : "border-line"
                    }`}
                  >
                    {active ? <span className="w-2.5 h-2.5 rounded-full bg-berry" /> : null}
                  </span>
                  <span className="text-[17px] font-semibold text-ink">{option.label}</span>
                </span>
                <span className="text-[12px] text-ink-2">{option.sub}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-auto pt-8">
          <Btn full size="lg" onClick={() => onChoose(picked)}>
            {pickedT("gateContinue")}
          </Btn>
        </div>
      </div>
    </div>
  );
}
