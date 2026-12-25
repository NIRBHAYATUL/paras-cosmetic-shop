import express from "express";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// Dedicated v1beta client for gemini-3.5-transcribe
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

interface CatalogueEntry {
  id: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  salesPrice: number;
  aliases?: string[];
}

function sanitizeCatalogue(raw: unknown): CatalogueEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 300)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      id: String(item.id ?? "").slice(0, 80),
      name: String(item.name ?? "").slice(0, 120),
      brand: String(item.brand ?? "").slice(0, 60),
      category: String(item.category ?? "").slice(0, 40),
      unit: String(item.unit ?? "pcs").slice(0, 20),
      salesPrice: Number(item.salesPrice) || 0,
      aliases: Array.isArray(item.aliases)
        ? item.aliases.slice(0, 8).map((a) => String(a).slice(0, 50))
        : [],
    }))
    .filter((item) => item.id && item.name);
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("PERMISSION_DENIED") || msg.includes("403")) {
    return { status: 403, message: "API key check karni hogi (Settings > Secrets me dekhein)." };
  }
  if (msg.includes("API_KEY_INVALID") || msg.includes("API key not valid")) {
    return { status: 400, message: "API key galat lag rahi hai (Settings > Secrets me check karein)." };
  }
  if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
    return { status: 429, message: "Abhi bahut zyada requests ho gayi hain. Thodi der baad dobara koshish karein." };
  }
  return { status: 500, message: "AI se jawab nahi mila. Internet check karke dobara koshish karein." };
}

function buildCompactCatalogueList(items: CatalogueEntry[]): string {
  return items
    .map((it) => {
      const aliasText = it.aliases && it.aliases.length > 0 ? ` [${it.aliases.join(", ")}]` : "";
      return `${it.id} | ${it.name} | ${it.brand} | ₹${it.salesPrice}/${it.unit}${aliasText}`;
    })
    .join("\n");
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

function normalizeMimeType(mime: unknown, fallback: string): string {
  if (typeof mime !== "string" || !mime.trim()) return fallback;
  // Strip codecs parameter e.g. "audio/webm;codecs=opus" -> "audio/webm"
  return mime.split(";")[0].trim().toLowerCase();
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post("/api/voice-extract", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: "Gemini API key set nahi hai. Settings > Secrets me add karein." });
      return;
    }

    const { audioBase64, mimeType, catalogue } = req.body ?? {};
    if (typeof audioBase64 !== "string" || audioBase64.length < 100) {
      res.status(400).json({ error: "Audio recording sahi se nahi mili. Dobara bolein." });
      return;
    }

    const cleanItems = sanitizeCatalogue(catalogue);
    if (cleanItems.length === 0) {
      res.status(400).json({ error: "Stock list khali hai." });
      return;
    }

    const cleanMime = normalizeMimeType(mimeType, "audio/webm");
    const catalogueText = buildCompactCatalogueList(cleanItems);
    const validIds = new Set(cleanItems.map((i) => i.id));

    try {
      let transcript = "";

      // Step 1: Dedicated audio transcription via gemini-3.5-transcribe
      try {
        const transInteraction = await audioAi.interactions.create({
          model: "gemini-3.5-transcribe",
          input: [
            {
              type: "audio",
              data: audioBase64,
              mime_type: cleanMime,
            },
            {
              type: "text",
              text: "Transcribe this short Indian village kirana shop voice order accurately. Preserve spoken Hindi (Devanagari), Hinglish, or English words and quantity words (ek/एक, do/दो, dedh/डेढ़, dhai/ढाई, aadha/आधा, paav/पाव, one, two, packet, kilo, litre, bottle). Output only the transcription.",
            },
          ],
          store: false,
        });
        transcript = transInteraction.output_text?.trim() ?? "";
      } catch (transErr) {
        // Fallback: let gemini-helium transcribe & understand directly from audio
        console.warn("gemini-3.5-transcribe fallback to gemini-helium:", transErr);
      }

      const extractionRules = `You are a careful assistant for a Bihar village parchoon (general store) billing app.
Given a customer/shopkeeper voice order (in Hindi Devanagari, Hinglish, or English), extract EVERY requested item separately.

Quantity conversion rules (accept Hindi Devanagari, Hinglish, and English):
- aadha / आधा / half / 0.5 => 0.5
- paav / पाव / pao / quarter / 250g => 0.25
- ek / एक / one / 1 => 1
- dedh / डेढ़ / one and half / 1.5 => 1.5
- do / दो / two / 2 => 2
- dhai / ढाई / two and half / 2.5 => 2.5
- teen / तीन / three / 3 => 3
- chaar / चार / four / 4 => 4
- paanch / पाँच / five / 5 => 5
- chheh / chha / छह / six / 6 => 6
- saat / सात / seven / 7 => 7
- aath / आठ / eight / 8 => 8
- nau / नौ / nine / 9 => 9
- das / दस / ten / 10 => 10
- barah / बारह / dozen / darjan / 12 => 12
If no quantity is spoken for an item, default to 1.

CRITICAL ANTI-GUESSING RULE:
- Match an item ONLY when it clearly refers to ONE specific item in the stock list below.
- If the spoken word is vague/ambiguous across multiple items (e.g., just "biscuit" or "tel" or "sabun" when multiple sizes/brands exist and you cannot tell which one clearly), OR if the item is NOT in the stock list at all, DO NOT GUESS.
- Instead set "matchedItemId": null and "confidence": "low" and keep the exact spoken phrase in "heardText".
- Keep "heardText" short and clear (the spoken item + qty phrase).

STOCK LIST (format: id | name | brand | price/unit [aliases]):
${catalogueText}`;

      const responseSchema = {
        type: "object",
        properties: {
          transcript: { type: "string", description: "Full heard sentence." },
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                heardText: { type: "string", description: "Short spoken phrase for this line item." },
                quantity: { type: "number", description: "Numeric quantity extracted." },
                matchedItemId: {
                  type: ["string", "null"],
                  description: "Exact stock item id if clearly matched, otherwise null.",
                },
                confidence: {
                  type: "string",
                  enum: ["high", "medium", "low"],
                  description: "Confidence of the single match.",
                },
              },
              required: ["heardText", "quantity", "matchedItemId", "confidence"],
            },
          },
        },
        required: ["transcript", "items"],
      };

      const extractionInput = transcript
        ? [
            {
              type: "text" as const,
              text: `${extractionRules}\n\nTRANSCRIBED VOICE ORDER:\n"${transcript}"`,
            },
          ]
        : [
            {
              type: "audio" as const,
              data: audioBase64,
              mime_type: cleanMime,
            },
            {
              type: "text" as const,
              text: `${extractionRules}\n\nFirst transcribe the audio verbatim into "transcript", then extract all items into "items".`,
            },
          ];

      const extractInteraction = await ai.interactions.create({
        model: "gemini-helium",
        input: extractionInput,
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: responseSchema,
        },
      });

      const parsed = safeJsonParse<{
        transcript?: string;
        items?: Array<{
          heardText?: string;
          quantity?: number;
          matchedItemId?: string | null;
          confidence?: string;
        }>;
      }>(extractInteraction.output_text, { transcript, items: [] });

      const finalTranscript = transcript || parsed.transcript || "";
      const finalItems = (Array.isArray(parsed.items) ? parsed.items : []).map((row) => {
        const rawId = typeof row.matchedItemId === "string" ? row.matchedItemId.trim() : "";
        const isValidMatch =
          Boolean(rawId) && validIds.has(rawId) && row.confidence !== "low";
        const qty = Number(row.quantity);
        return {
          heardText: String(row.heardText ?? "").trim() || "Sunayi nahi diya",
          quantity: Number.isFinite(qty) && qty > 0 ? Math.min(qty, 500) : 1,
          matchedItemId: isValidMatch ? rawId : null,
          confidence: isValidMatch ? (row.confidence === "medium" ? "medium" : "high") : "low",
        };
      });

      res.json({
        transcript: finalTranscript,
        items: finalItems,
      });
    } catch (err) {
      console.error("Voice extract error:", err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/identify-item", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: "Gemini API key set nahi hai. Settings > Secrets me add karein." });
      return;
    }

    const { imageBase64, mimeType, catalogue } = req.body ?? {};
    if (typeof imageBase64 !== "string" || imageBase64.length < 100) {
      res.status(400).json({ error: "Photo sahi se nahi mili. Dobara click karein." });
      return;
    }

    const cleanItems = sanitizeCatalogue(catalogue);
    if (cleanItems.length === 0) {
      res.status(400).json({ error: "Stock list khali hai." });
      return;
    }

    const cleanMime = normalizeMimeType(mimeType, "image/jpeg");
    const catalogueText = buildCompactCatalogueList(cleanItems);
    const validIds = new Set(cleanItems.map((i) => i.id));
    const itemById = new Map(cleanItems.map((i) => [i.id, i]));

    try {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: [
          {
            type: "image",
            mime_type: cleanMime,
            data: imageBase64,
          },
          {
            type: "text",
            text: `Look at this product photo taken in an Indian village parchoon/cosmetic store.
Identify which item from the stock list below matches this photo best.
If the photo is blurry, unrelated, or does NOT clearly match a single item in the list, set matchedItemId to null and explain simply in Hinglish in "reason".
Keep "reason" very short (max 10 words, plain Hinglish).

STOCK LIST (format: id | name | brand | price/unit [aliases]):
${catalogueText}`,
          },
        ],
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              matchedItemId: {
                type: ["string", "null"],
                description: "Exact stock item id if clearly identified, else null.",
              },
              detectedLabel: {
                type: "string",
                description: "Short name of what you see in the photo.",
              },
              confidence: {
                type: "string",
                enum: ["high", "medium", "low"],
              },
              reason: {
                type: "string",
                description: "Very short Hinglish explanation.",
              },
            },
            required: ["matchedItemId", "detectedLabel", "confidence", "reason"],
          },
        },
      });

      const parsed = safeJsonParse<{
        matchedItemId?: string | null;
        detectedLabel?: string;
        confidence?: string;
        reason?: string;
      }>(interaction.output_text, {});

      const rawId = typeof parsed.matchedItemId === "string" ? parsed.matchedItemId.trim() : "";
      const matched = rawId && validIds.has(rawId) && parsed.confidence !== "low" ? itemById.get(rawId) : null;

      res.json({
        matchedItemId: matched?.id ?? null,
        matchedName: matched?.name ?? null,
        detectedLabel: String(parsed.detectedLabel ?? "").trim(),
        confidence: matched ? (parsed.confidence === "medium" ? "medium" : "high") : "low",
        reason: String(parsed.reason ?? "").trim(),
      });
    } catch (err) {
      console.error("Identify item error:", err);
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Dukaan app server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
