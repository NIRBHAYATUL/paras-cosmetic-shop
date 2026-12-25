import type { Translate } from "../i18n";
import { ShopLogo } from "./ShopLogo";

/**
 * App khulte hi 3 second ka brand screen — asli logo, naam aur tagline.
 */
export function Splash({ t, fading }: { t: Translate; fading: boolean }) {
  return (
    <div
      className={`fixed inset-0 z-[100] bg-canvas flex flex-col items-center justify-center transition-[opacity,transform] duration-[420ms] ease-out ${
        fading ? "opacity-0 scale-[1.015]" : "opacity-100 scale-100"
      }`}
    >
      <div className="anim-rise flex flex-col items-center">
        <ShopLogo size={168} className="shadow-[0_18px_40px_rgba(183,22,75,0.18)]" />
        <div className="mt-7 h-px w-16 gold-line" />
        <p className="mt-5 eyebrow text-[11px] tracking-[0.16em]">{t("tagline")}</p>
      </div>
    </div>
  );
}
