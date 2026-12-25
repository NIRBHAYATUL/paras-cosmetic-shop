/**
 * WebView ka native camera bridge. Bridge na ho (browser) to unavailable
 * lautata hai aur app apna in-page camera / file input use karti hai.
 */
interface NativeBridge {
  hasNativeCamera?: () => boolean;
  capturePhoto?: () => void;
  appVersion?: () => string;
  checkForUpdate?: () => void;
}

declare global {
  interface Window {
    AndroidBridge?: NativeBridge;
    __dukaanPhoto?: (dataUrl: string) => void;
    __dukaanPhotoError?: (message: string) => void;
  }
}

export function hasNativeCamera(): boolean {
  try {
    return !!window.AndroidBridge && typeof window.AndroidBridge.hasNativeCamera === "function" && !!window.AndroidBridge.hasNativeCamera();
  } catch {
    return false;
  }
}

export function captureNativePhoto(timeoutMs = 45000): Promise<{ dataUrl?: string; error?: string; unavailable?: boolean }> {
  return new Promise((resolve) => {
    if (!hasNativeCamera() || typeof window.AndroidBridge?.capturePhoto !== "function") {
      resolve({ unavailable: true });
      return;
    }
    let settled = false;
    const finish = (value: { dataUrl?: string; error?: string }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      delete window.__dukaanPhoto;
      delete window.__dukaanPhotoError;
      resolve(value);
    };
    const timer = window.setTimeout(() => finish({ error: "timeout" }), timeoutMs);
    window.__dukaanPhoto = (dataUrl: string) => finish({ dataUrl });
    window.__dukaanPhotoError = (message: string) => finish({ error: message || "camera-error" });
    try {
      window.AndroidBridge.capturePhoto();
    } catch (err) {
      finish({ error: String(err) });
    }
  });
}

export async function dataUrlToFile(dataUrl: string, name = "camera.jpg"): Promise<File | null> {
  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    return new File([blob], name, { type: blob.type || "image/jpeg" });
  } catch {
    return null;
  }
}

export function nativeAppVersion(): string | null {
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.appVersion === "function") {
      const version = window.AndroidBridge.appVersion();
      return typeof version === "string" && version.trim() ? version.trim() : null;
    }
  } catch {
    // bridge ne error diya - row chhupa denge
  }
  return null;
}

export function nativeCheckForUpdate(): boolean {
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.checkForUpdate === "function") {
      window.AndroidBridge.checkForUpdate();
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}
