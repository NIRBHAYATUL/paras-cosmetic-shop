import { useState } from "react";
import { Camera, Mic, RotateCcw, ShieldCheck, Smartphone, WifiOff } from "lucide-react";

interface KaiseChalegaScreenProps {
  onResetDemo: () => void;
  isOnline: boolean;
}

export function KaiseChalegaScreen({ onResetDemo, isOnline }: KaiseChalegaScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="soft-card rounded-3xl p-5 sm:p-6">
        <h1 className="font-display text-2xl font-bold text-[#1c2420]">Kaise chalega?</h1>
        <p className="text-[15px] text-[#5a655f] mt-1.5 leading-relaxed">
          Ye <strong className="text-[#1c2420]">Dukaan app</strong> Bihar ke gaon ke parchoon aur cosmetic dukaan ke liye banaya gaya hai. Saste Android phone pe bhi tez aur aasan chalta hai.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <section className="soft-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 text-[#1f6f5c]">
            <Mic className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-[#1c2420]">1. Teen tarike se bill</h2>
          </div>
          <p className="text-sm text-[#5a655f] leading-relaxed">
            <strong>Mic se bolo:</strong> Hindi, Hinglish ya English me bolo — jaise “ek kilo cheeni, dedh kilo chawal, do Parle-G”. Agar koi item list me clear nahi mile to app galat andaza nahi lagata, laal line dikha kar aapse sahi item chunwata hai.
          </p>
          <p className="text-sm text-[#5a655f] leading-relaxed">
            <strong>Camera se photo:</strong> Packet ki photo khinch ke item pehchano, phir bill ya stock me jodo.
          </p>
          <p className="text-sm text-[#5a655f] leading-relaxed">
            <strong>Tap karke:</strong> Upar 12 sabse tez bikne wale item ke bade button hain. Bill save hone se pehle stock nahi ghatta.
          </p>
        </section>

        <section className="soft-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 text-[#d97706]">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-[#1c2420]">2. Do daam, sahi profit</h2>
          </div>
          <p className="text-sm text-[#5a655f] leading-relaxed">
            Har item par hamesha <strong>Sales ₹</strong> (bechne ka rate) aur <strong>Kharida ₹</strong> (thok ka rate) dikhta hai.
          </p>
          <p className="text-sm text-[#5a655f] leading-relaxed">
            Bill banate waqt kisi grahak ko kam daam pe dena ho to sales rate wahin badal sakte hain. Profit apne-aap nikalta hai — line ka, bill ka, aur pure din ka.
          </p>
        </section>

        <section className="soft-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 text-[#1f6f5c]">
            <Smartphone className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-[#1c2420]">3. Kai phone (Multi-phone)</h2>
          </div>
          <p className="text-sm text-[#5a655f] leading-relaxed">
            Asli version me ek hi dukaan account pe <strong>Maalik, Papa, Staff aur Chhota bhai</strong> — sabko apna 4-digit PIN milega, taaki papa, staff aur bhai sabko wahi live data dikhe.
          </p>
          <p className="text-sm font-medium text-[#92400e]">
            Is demo me sara data sirf isi ek phone me save rehta hai.
          </p>
        </section>

        <section className="soft-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 text-[#1f6f5c]">
            <WifiOff className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-[#1c2420]">4. Net kam ho to bhi kaam</h2>
          </div>
          <p className="text-sm text-[#5a655f] leading-relaxed">
            Internet chala jaaye to bhi item tap karke <strong>manual bill, udhaar khata, shaam ki ginti aur stock</strong> sab chalta rahega.
          </p>
          <p className="text-sm text-[#5a655f] leading-relaxed flex items-center gap-2">
            <Camera className="w-4 h-4 shrink-0 text-[#5a655f]" />
            <span>
              Sirf <strong>Mic se bolo</strong> aur <strong>Camera se photo</strong> ke liye net chahiye. Abhi status:{" "}
              <strong className={isOnline ? "text-[#1f6f5c]" : "text-[#b91c1c]"}>
                {isOnline ? "Net chalu hai" : "Net band hai"}
              </strong>
            </span>
          </p>
        </section>
      </div>

      <section className="soft-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-bold text-[#1c2420]">Demo data & photos</h3>
          <p className="text-sm text-[#5a655f] mt-0.5">
            Is app me 180 demo items, sample bills, aur demo category photos lage hain. Naya shuru karna ho to reset karein.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[48px] px-5 rounded-full bg-[#f0e9da] text-[#1c2420] font-semibold flex items-center justify-center gap-2 shrink-0 whitespace-nowrap active:scale-95 transition-transform"
          >
            <RotateCcw className="w-4 h-4" />
            Demo reset karo
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[48px] px-4 rounded-full bg-[#f0e9da] text-[#1c2420] font-semibold text-sm"
            >
              Ruko
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                setConfirmReset(false);
              }}
              className="min-h-[48px] px-5 rounded-full bg-[#b91c1c] text-white font-semibold text-sm"
            >
              Haan, reset karo
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
