/**
 * Dukaandaar ki rough photo ko catalogue jaisa packshot banata hai — sab phone pe.
 * Saath me quality check: agar photo se saaf cutout nahi bana to batata hai,
 * taaki kachra image kabhi store ya dikhe na ho.
 */
const TARGET = 1000;
const STEP_TOL = 30;
const MAX_DIST = 110;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PackshotQuality {
  ok: boolean;
  reason?: "nothing-found" | "background-left" | "clipped" | "ragged" | "holes";
  coverage: number;
  clipped: boolean;
  ragged: number;
  holes: number;
}

export interface PackshotResult {
  dataUrl: string;
  quality: PackshotQuality;
}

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

function squareFallback(source: HTMLCanvasElement, w: number, h: number): string {
  const side = Math.min(w, h);
  const sx = (w - side) / 2;
  const sy = (h - side) / 2;
  const out = document.createElement("canvas");
  out.width = TARGET;
  out.height = TARGET;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("no-canvas");
  octx.fillStyle = "#ffffff";
  octx.fillRect(0, 0, TARGET, TARGET);
  octx.drawImage(source, sx, sy, side, side, 0, 0, TARGET, TARGET);
  return out.toDataURL("image/jpeg", 0.86);
}

export async function processProductPhoto(file: File, box?: Box): Promise<PackshotResult> {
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

  // AI se aaya box (0-1) ho to usi area par kaam karo — clutter bahar reh jata hai.
  const rx = box ? Math.max(0, Math.min(w - 2, Math.round(box.x * w))) : 0;
  const ry = box ? Math.max(0, Math.min(h - 2, Math.round(box.y * h))) : 0;
  const rw = box ? Math.max(2, Math.min(w - rx, Math.round(box.w * w))) : w;
  const rh = box ? Math.max(2, Math.min(h - ry, Math.round(box.h * h))) : h;

  const isBg = new Uint8Array(w * h);
  const stack: number[] = [];
  const pushIfInside = (x: number, y: number) => {
    if (x < rx || y < ry || x >= rx + rw || y >= ry + rh) return;
    const idx = y * w + x;
    if (!isBg[idx]) {
      isBg[idx] = 1;
      stack.push(idx);
    }
  };
  for (let x = rx; x < rx + rw; x += 1) {
    pushIfInside(x, ry);
    pushIfInside(x, ry + rh - 1);
  }
  for (let y = ry; y < ry + rh; y += 1) {
    pushIfInside(rx, y);
    pushIfInside(rx + rw - 1, y);
  }
  const seedIdx = ry * w + rx;
  const seedR = px[seedIdx * 4];
  const seedG = px[seedIdx * 4 + 1];
  const seedB = px[seedIdx * 4 + 2];

  while (stack.length) {
    const idx = stack.pop() as number;
    const x = idx % w;
    const y = (idx - x) / w;
    const i = idx * 4;
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    if (Math.sqrt((r - seedR) ** 2 + (g - seedG) ** 2 + (b - seedB) ** 2) > MAX_DIST) continue;
    const neighbours = [
      x > rx ? idx - 1 : -1,
      x < rx + rw - 1 ? idx + 1 : -1,
      y > ry ? idx - w : -1,
      y < ry + rh - 1 ? idx + w : -1,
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
  let product = 0;
  let edgePixels = 0;
  let ringTotal = 0;
  let ringProduct = 0;
  for (let y = ry; y < ry + rh; y += 1) {
    for (let x = rx; x < rx + rw; x += 1) {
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
        product += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        const bgNeighbours =
          (isBg[idx - 1] ? 1 : 0) + (isBg[idx + 1] ? 1 : 0) + (isBg[idx - w] ? 1 : 0) + (isBg[idx + w] ? 1 : 0);
        if (bgNeighbours >= 2) edgePixels += 1;
      }
    }
  }
  ctx.putImageData(data, 0, 0);

  // kinare ki patti saaf honi chahiye — packshot me product ke aas-paas white margin hota hai
  const ringW = Math.max(2, Math.round(Math.min(rw, rh) * 0.03));
  for (let y = ry; y < ry + rh; y += 1) {
    for (let x = rx; x < rx + rw; x += 1) {
      const nearEdge =
        x - rx < ringW || y - ry < ringW || rx + rw - 1 - x < ringW || ry + rh - 1 - y < ringW;
      if (!nearEdge) continue;
      ringTotal += 1;
      if (!isBg[y * w + x]) ringProduct += 1;
    }
  }
  const edgeRing = ringTotal > 0 ? ringProduct / ringTotal : 1;
  const area = rw * rh;
  const coverage = product / area;
  const ragged = product > 0 ? edgePixels / product : 1;
  const clipped = box
    ? false
    : minX <= rx || minY <= ry || maxX >= rx + rw - 1 || maxY >= ry + rh - 1;

  let reason: PackshotQuality["reason"];
  // Asli photos par tight: sirf wahi pass ho jo sach me saaf packshot ho.
  if (product < area * 0.1) reason = "nothing-found";
  else if (coverage > 0.7) reason = "background-left";
  else if (edgeRing > 0.08) reason = "background-left";
  else if (ragged > 0.3) reason = "ragged";
  else if (clipped) reason = "clipped";

  const quality: PackshotQuality = {
    ok: !reason,
    reason,
    coverage: Math.round(coverage * 100) / 100,
    clipped,
    ragged: Math.round(ragged * 100) / 100,
    holes: Math.round(edgeRing * 100) / 100,
  };

  const hasContent = maxX > minX && maxY > minY;
  const pad = hasContent ? Math.round(Math.max(maxX - minX, maxY - minY) * 0.03) : 0;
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

  const shadowY = dy + drawH - TARGET * 0.012;
  const shadow = octx.createRadialGradient(TARGET / 2, shadowY, 0, TARGET / 2, shadowY, Math.max(1, drawW * 0.42));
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

  const processed = out.toDataURL("image/jpeg", 0.88);
  // Guard fail hone par bhi photo item ke saath jaati hai — sirf note aata hai.
  return { dataUrl: quality.ok ? processed : squareFallback(canvas, w, h), quality };
}
