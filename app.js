"use strict";

const byId = (id) => document.getElementById(id);
const sdkScript = byId("eitaa-sdk");
const fileInput = byId("file");
const sampleButton = byId("sample");
const clearButton = byId("clear");
const convertButton = byId("convert");
const format = byId("format");
const limit = byId("limit");
const quality = byId("quality");
const status = byId("status");
const download = byId("download");
const nativeButton = byId("native-download");
const nativeStatus = byId("native-status");
const diagnostics = byId("diagnostics");
const diagnosticsSummary = diagnostics.querySelector("summary");
const number = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });
const bytesPerMiB = 1024 * 1024;
const maxImageBytes = 12 * bytesPerMiB;
const maxPixels = 16_000_000;
const formats = {
  "image/jpeg": { label: "JPEG", extension: "jpg" },
  "image/png": { label: "PNG", extension: "png" },
  "image/webp": { label: "WebP", extension: "webp" },
};

let input = null;
let outputUrl = null;
let busy = false;
let nativeApp = null;
let nativePending = false;

function showStatus(element, message, error = false) {
  element.textContent = message;
  element.dataset.error = String(error);
}

function describeImage(mime, width, height, size) {
  const scale = size >= bytesPerMiB ? bytesPerMiB : 1024;
  const unit = scale === bytesPerMiB ? "مِبی‌بایت" : "کیبی‌بایت";
  return `\u2066${formats[mime].label}\u2069 · \u2066${number.format(width)} × ${number.format(height)}\u2069 · ${number.format(size / scale)} ${unit}`;
}

function setBusy(next) {
  busy = next;
  for (const control of [fileInput, sampleButton, clearButton, format, limit, quality]) {
    control.disabled = busy;
  }
  convertButton.disabled = busy || !input;
}

function clearResult() {
  byId("result").hidden = true;
  byId("output-preview").removeAttribute("src");
  download.removeAttribute("href");
  if (outputUrl) URL.revokeObjectURL(outputUrl);
  outputUrl = null;
}

function clearInput() {
  byId("input-info").hidden = true;
  byId("input-preview").removeAttribute("src");
  if (input) URL.revokeObjectURL(input.url);
  input = null;
  clearResult();
  convertButton.disabled = true;
}

async function detectFormat(file) {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const matches = (signature, offset = 0) => signature.every((byte, i) => header[offset + i] === byte);
  if (matches([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (matches([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (matches([0x52, 0x49, 0x46, 0x46]) && matches([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  throw new Error("این فایل یک تصویر JPEG، PNG یا WebP نیست.");
}

function encodeCanvas(canvas, mime, compressionQuality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.type === mime) resolve(blob);
      else reject(new Error("این مرورگر نتوانست فایل را با فرمت انتخاب‌شده بسازد."));
    }, mime, compressionQuality);
  });
}

async function createSample() {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, "#173e4b");
  sky.addColorStop(.68, "#69aaa1");
  sky.addColorStop(1, "#b3cfb3");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = "#f5d69c";
  ctx.beginPath();
  ctx.arc(905, 255, 88, 0, Math.PI * 2);
  ctx.fill();

  for (const [color, ridge] of [
    ["#4d857c", [[0, 550], [245, 330], [470, 560], [680, 360], [890, 555], [1280, 340]]],
    ["#28695d", [[0, 660], [325, 455], [510, 610], [800, 452], [1080, 620], [1280, 500]]],
    ["#194b45", [[0, 758], [195, 604], [455, 718], [725, 598], [1000, 704], [1280, 560]]],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 800);
    for (const [x, y] of ridge) ctx.lineTo(x, y);
    ctx.lineTo(1280, 800);
    ctx.fill();
  }

  const blob = await encodeCanvas(canvas, "image/png");
  return new File([blob], "sample-landscape.png", { type: blob.type });
}

async function loadInput(getFile) {
  if (busy) return;
  setBusy(true);
  clearInput();
  showStatus(status, "در حال خواندن تصویر…");
  let url;
  try {
    const file = await getFile();
    if (file.size > maxImageBytes) throw new Error("حجم تصویر از حد ۱۲ مِبی‌بایت بیشتر است.");
    const mime = await detectFormat(file);
    url = URL.createObjectURL(new Blob([file], { type: mime }));
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error("خواندن تصویر ممکن نشد. یک فایل سالم را امتحان کن.");
    }
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height || width * height > maxPixels) {
      throw new Error("ابعاد تصویر بیشتر از ظرفیت این نمونه است. حد تصویر ۱۶ مگاپیکسل است.");
    }
    input = { file, image, url, width, height };
    byId("input-preview").src = url;
    byId("input-name").textContent = file.name;
    byId("input-meta").textContent = describeImage(mime, width, height, file.size);
    byId("input-info").hidden = false;
    showStatus(status, "تصویر آمادهٔ تبدیل است.");
  } catch (error) {
    if (url) URL.revokeObjectURL(url);
    showStatus(status, error.message, true);
  } finally {
    setBusy(false);
  }
}

async function convertImage(event) {
  event.preventDefault();
  if (busy || !input) return;
  const mime = format.value;
  const maxSide = Number(limit.value);
  const compressionQuality = Number(quality.value) / 100;
  setBusy(true);
  clearResult();
  showStatus(status, "در حال تبدیل تصویر…");

  const canvas = document.createElement("canvas");
  try {
    const ratio = maxSide ? Math.min(1, maxSide / Math.max(input.width, input.height)) : 1;
    canvas.width = Math.max(1, Math.round(input.width * ratio));
    canvas.height = Math.max(1, Math.round(input.height * ratio));
    const ctx = canvas.getContext("2d");
    if (mime === "image/jpeg") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(input.image, 0, 0, canvas.width, canvas.height);
    const blob = await encodeCanvas(canvas, mime, compressionQuality);
    outputUrl = URL.createObjectURL(blob);
    const stem = input.file.name.replace(/\.[^.]+$/, "") || "image";
    const name = `${stem}-hameyar.${formats[mime].extension}`;

    byId("output-preview").src = outputUrl;
    byId("output-name").textContent = name;
    byId("output-meta").textContent = describeImage(mime, canvas.width, canvas.height, blob.size);
    download.href = outputUrl;
    download.download = name;
    byId("result").hidden = false;
    showStatus(status, "خروجی آماده است.");
  } catch (error) {
    clearResult();
    showStatus(status, error.message, true);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    setBusy(false);
  }
}

function syncDiagnostics() {
  const restoreFocus = diagnostics.open && diagnostics.contains(document.activeElement);
  diagnostics.open = history.state?.hameyarDiagnostics === true;
  if (restoreFocus && !diagnostics.open) diagnosticsSummary.focus();
  const backButton = nativeApp?.BackButton;
  if (!backButton) return;
  if (diagnostics.open) backButton.show();
  else backButton.hide();
}

function closeDiagnostics() {
  if (history.state?.hameyarDiagnostics) history.back();
}

diagnosticsSummary.addEventListener("click", (event) => {
  event.preventDefault();
  if (diagnostics.open) {
    closeDiagnostics();
    return;
  }
  history.pushState({ ...history.state, hameyarDiagnostics: true }, "");
  syncDiagnostics();
});
window.addEventListener("popstate", syncDiagnostics);
syncDiagnostics();

function detectEitaa(sdkState) {
  const app = window.Eitaa?.WebApp;
  const hasLaunchData = Boolean(app?.initData);
  byId("sdk-state").textContent = app ? "بارگذاری شد" : sdkState;
  byId("sdk-version").textContent = app ? `${app.version} / ${app.platform}` : "—";
  byId("sdk-launch").textContent = hasLaunchData ? "موجود، بدون اعتبارسنجی در این نمونه" : "دریافت نشد";
  byId("environment").textContent = hasLaunchData ? "دادهٔ ورود برنامک موجود است" : "حالت مرورگر";
  if (!hasLaunchData) return;

  if (nativeApp !== app) {
    nativeApp = app;
    app.BackButton?.onClick(closeDiagnostics);
    syncDiagnostics();
    app.ready?.();
  }
  if (location.protocol !== "https:") {
    showStatus(nativeStatus, "آزمون دانلود برنامک به آدرس HTTPS نیاز دارد.");
    return;
  }
  if (typeof app.downloadFile !== "function" || !app.isVersionAtLeast?.("1.4")) {
    showStatus(nativeStatus, "آزمون دانلود به کیت توسعهٔ نسخهٔ ۱٫۴ یا بالاتر نیاز دارد.");
    return;
  }
  nativeButton.disabled = nativePending;
}

nativeButton.addEventListener("click", () => {
  nativePending = true;
  nativeButton.disabled = true;
  showStatus(nativeStatus, "درخواست فرستاده شد. اگر پنجره باز نشد، این مورد را در نتیجهٔ آزمون ثبت کن.");
  try {
    const url = new URL("download-probe.png", location.href).href;
    nativeApp.downloadFile({ url, file_name: "hameyar-download-test.png" }, (accepted) => {
      showStatus(nativeStatus, accepted ? "برنامک شروع دانلود را گزارش کرد. فایل را روی دستگاه باز کن." : "دانلود لغو شد.");
      nativePending = false;
      nativeButton.disabled = false;
    });
  } catch {
    showStatus(nativeStatus, "پنجرهٔ دانلود باز نشد.", true);
    nativePending = false;
    nativeButton.disabled = false;
  }
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  fileInput.value = "";
  if (file) loadInput(() => file);
});
sampleButton.addEventListener("click", () => loadInput(createSample));
clearButton.addEventListener("click", () => {
  clearInput();
  showStatus(status, "");
  fileInput.focus();
});
byId("settings").addEventListener("submit", convertImage);
byId("settings").addEventListener("input", () => {
  const hadResult = Boolean(outputUrl);
  byId("quality-field").hidden = format.value === "image/png";
  byId("quality-label").textContent = `${number.format(quality.value)}٪`;
  clearResult();
  if (hadResult) showStatus(status, "برای اعمال تنظیمات دوباره تبدیل کن.");
});

sdkScript.addEventListener("load", () => detectEitaa("رابط SDK پیدا نشد"), { once: true });
sdkScript.addEventListener("error", () => detectEitaa("بارگذاری نشد"), { once: true });
detectEitaa("در حال بررسی");
window.addEventListener("load", () => {
  if (!window.Eitaa?.WebApp && byId("sdk-state").textContent === "در حال بررسی") {
    detectEitaa("در دسترس نیست");
  }
}, { once: true });
