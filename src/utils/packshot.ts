/**
 * Dukaandaar ki rough photo ko catalogue jaisa packshot banata hai:
 * saaf safed background, product centre me, brightness/contrast theek,
 * halka sharpen, square crop, 1000px. Sab phone pe hi — koi server nahi.
 */
const TARGET = 1000;
const BG_TOLERANCE = 46;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image-decode-failed"));
    };
    img.src = url;
  });
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 255;
}

function sharpen(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const src = ctx.getImageData(0, 0, width, height);
  const out = ctx.createImageData(width, height);
  const a = src.data;
  const b = out.data;
  const centre = 4;
  const edge = -0.6;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c += 1) {
        let sum = a[i + c] * centre;
        const left = x > 0 ? a[i - 4 + c] : a[i + c];
        const right = x < width - 1 ? a[i + 4 + c] : a[i + c];
        const up = y > 0 ? a[i - width * 4 + c] : a[i + c];
        const down = y < height - 1 ? a[i + width * 4 + c] : a[i + c];
        sum += (left + right + up + down) * edge;
        b[i + c] = Math.max(0, Math.min(255, sum));
      }
      b[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
}

export async function processProductPhoto(file: File): Promise<string> {
  const img = await loadImage(file);
  const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-canvas");
  ctx.drawImage(img, 0, 0, w, h);

  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;

  // Background = kinare se juda hua area, local colour se compare karke.
  // Isse gradient/clutter wala background bhi saaf hota hai, aur product ke
  // andar ke safed hisse (label, cap) safe rehte hain.
  const isBg = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    const idx = y * w + x;
    if (!isBg[idx]) {
      isBg[idx] = 1;
      stack.push(idx);
    }
  };
  for (let x = 0; x < w; x += 1) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    push(0, y);
    push(w - 1, y);
  }
  const STEP_TOL = 30;
  const MAX_DIST = 110;
  const seedR = px[0];
  const seedG = px[1];
  const seedB = px[2];
  while (stack.length) {
    const idx = stack.pop() as number;
    const x = idx % w;
    const y = (idx - x) / w;
    const i = idx * 4;
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    const far = Math.sqrt((r - seedR) ** 2 + (g - seedG) ** 2 + (b - seedB) ** 2);
    if (far > MAX_DIST) continue;
    const neighbours = [
      x > 0 ? idx - 1 : -1,
      x < w - 1 ? idx + 1 : -1,
      y > 0 ? idx - w : -1,
      y < h - 1 ? idx + w : -1,
    ];
    for (const n of neighbours) {
      if (n < 0 || isBg[n]) continue;
      const j = n * 4;
      const diff = Math.sqrt((px[j] - r) ** 2 + (px[j + 1] - g) ** 2 + (px[j + 2] - b) ** 2);
      if (diff <= STEP_TOL) {
        isBg[n] = 1;
        stack.push(n);
      }
    }
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x;
      const i = idx * 4;
      if (isBg[idx]) {
        px[i] = 255;
        px[i + 1] = 255;
        px[i + 2] = 255;
      } else {
        for (let c = 0; c < 3; c += 1) {
          const v = px[i + c];
          px[i + c] = Math.max(0, Math.min(255, (v - 128) * 1.03 + 128 + 2));
        }
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  ctx.putImageData(data, 0, 0);

  const hasContent = maxX > minX && maxY > minY;
  const pad = hasContent ? Math.round(Math.max(maxX - minX, maxY - minY) * 0.08) : 0;
  const cx0 = hasContent ? Math.max(0, minX - pad) : 0;
  const cy0 = hasContent ? Math.max(0, minY - pad) : 0;
  const cw = hasContent ? Math.min(w - cx0, maxX - minX + pad * 2) : w;
  const ch = hasContent ? Math.min(h - cy0, maxY - minY + pad * 2) : h;

  const side = Math.max(cw, ch);
  const out = document.createElement("canvas");
  out.width = TARGET;
  out.height = TARGET;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("no-canvas");
  octx.fillStyle = "#ffffff";
  octx.fillRect(0, 0, TARGET, TARGET);
  const drawW = (cw / side) * TARGET;
  const drawH = (ch / side) * TARGET;
  const dx = (TARGET - drawW) / 2;
  const dy = (TARGET - drawH) / 2;

  // halki contact shadow — product zameen pe rakha lage, icon jaisa flat nahi
  const shadowY = dy + drawH - TARGET * 0.012;
  const shadow = octx.createRadialGradient(
    TARGET / 2, shadowY, 0,
    TARGET / 2, shadowY, Math.max(1, drawW * 0.42)
  );
  shadow.addColorStop(0, "rgba(27,18,20,0.16)");
  shadow.addColorStop(0.55, "rgba(27,18,20,0.07)");
  shadow.addColorStop(1, "rgba(27,18,20,0)");
  octx.save();
  octx.translate(TARGET / 2, shadowY);
  octx.scale(1, 0.16);
  octx.translate(-TARGET / 2, -shadowY);
  octx.fillStyle = shadow;
  octx.fillRect(0, shadowY - drawW * 0.5, TARGET, drawW);
  octx.restore();

  octx.drawImage(canvas, cx0, cy0, cw, ch, dx, dy, drawW, drawH);

  sharpen(octx, TARGET, TARGET);
  return out.toDataURL("image/jpeg", 0.88);
}
