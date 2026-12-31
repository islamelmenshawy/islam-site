// Islam Elmenshawy — 3D Portrait Cosmos (faithful replica of Vadim Carazan's interactive experience)
import * as THREE from "three";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { PROFILE, ABOUT, WORKS, AI_TOOLS, PLATFORMS, CERTS, BRAND_TILES } from "./data.js";
import { UI, ABOUT_EN, localizeWork } from "./i18n.js";

let currentLang = (() => {
  try { return localStorage.getItem("islam_lang") === "en" ? "en" : "ar"; } catch { return "ar"; }
})();
let currentTheme = (() => {
  try { return localStorage.getItem("islam_theme") === "light" ? "light" : "dark"; } catch { return "dark"; }
})();
let savedLogos = {};
let activeWorkId = null;

THREE.ColorManagement.enabled = false;

const $ = (s) => document.querySelector(s);
const canvas = $("#c");
const loaderEl = $("#loader");
const boxEl = $("#box");
const hudEl = $("#hud");
const hudLabel = $("#hud-label");
const toastEl = $("#copy-toast");
const mnav = $("#mnav");
const menuBtn = $("#menu-btn");

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = matchMedia("(max-width: 860px)").matches || navigator.maxTouchPoints > 1;
let rafId = 0;
let pointerDirty = false;
let lastRaycastT = 0;
const DPR = Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 2);

const setLoad = (p) => loaderEl.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(3));

// ---------- live Cairo clock ----------
function updateClock() {
  if (document.hidden) return;
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
  document.querySelectorAll(".clock").forEach((el) => {
    if (typeof renderNumberFlow === "function") renderNumberFlow(el, fmt);
    else el.textContent = fmt;
  });
}
updateClock();
setInterval(updateClock, 1000);

// ---------- deterministic RNG ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261228);

// ---------- Three.js setup ----------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile && DPR < 1.5,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(DPR);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const CAM_Z = 220;
const FOV = 38;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 2500);
camera.position.set(0, 0, CAM_Z);

const fieldGroup = new THREE.Group();
scene.add(fieldGroup);

// ---------- Procedural PBR Studio Environment (PMREM) ----------
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
let currentEnvRT = null;

function buildStudioEnv(isLight) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(isLight ? 0xe8edf2 : 0x05080f);

  const addPanel = (color, intensity, w, h, pos, rot) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
  };

  // Overhead softbox
  addPanel(0xffffff, isLight ? 1.8 : 2.6, 20, 20, [0, 14, 0], [Math.PI / 2, 0, 0]);
  // Warm-white key panel
  addPanel(0xfff5e8, isLight ? 1.6 : 2.2, 16, 12, [14, 6, 12], [0, -Math.PI * 0.75, 0]);
  // Cool cyan rim panel
  addPanel(isLight ? 0x087f94 : 0x2fd4e4, isLight ? 2.0 : 3.2, 14, 14, [-14, 3, -6], [0, Math.PI * 0.5, 0]);
  // Subtle floor bounce
  addPanel(isLight ? 0xcfdbe6 : 0x162436, 0.9, 28, 28, [0, -14, 0], [-Math.PI / 2, 0, 0]);

  const rt = pmremGenerator.fromScene(envScene, 0.04);
  envScene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  return rt;
}

let lastEnvLight = null;
let lastAtlasTheme = null;
function updateStudioEnv(isLight) {
  if (currentEnvRT && lastEnvLight === isLight) return;
  const next = buildStudioEnv(isLight);
  scene.environment = next.texture;
  if (currentEnvRT) currentEnvRT.dispose();
  currentEnvRT = next;
  lastEnvLight = isLight;
}
updateStudioEnv(currentTheme === "light");

// ---------- Volumetric Depth Dust / Energy Particles ----------
function makeGlowSprite() {
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 64;
  const ctx = cv.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(255,255,255,0.65)");
  g.addColorStop(0.7, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

function buildDepthDust(count, zMin, zMax) {
  const positions = new Float32Array(count * 3);
  const zSpan = zMax - zMin;
  for (let i = 0; i < count; i++) {
    const t = rand();
    // Concentrate slightly closer toward the core end
    const z = zMax - Math.pow(t, 0.85) * zSpan;
    const angle = rand() * Math.PI * 2;
    const minR = 24 + (1 - t) * 18;
    const radius = minR + rand() * 195;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.sin(angle) * radius * 0.78;
    positions[i * 3 + 2] = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    map: makeGlowSprite(),
    color: currentTheme === "light" ? 0x087f94 : 0x7ef2ff,
    size: 2.8,
    sizeAttenuation: true,
    transparent: true,
    opacity: currentTheme === "light" ? 0.34 : 0.52,
    depthWrite: false,
    blending: currentTheme === "light" ? THREE.NormalBlending : THREE.AdditiveBlending,
    toneMapped: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.renderOrder = -2;
  return { pts, mat, zMin, zMax };
}

// ---------- PBR Studio Lighting for Blender 5.3 GLB Models ----------
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x162233, 1.1);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
keyLight.position.set(60, 90, 120);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x2fd4e4, 1.2);
rimLight.position.set(-80, -40, 60);
scene.add(rimLight);

const coreLight = new THREE.PointLight(0x2fd4e4, 2.0, 260);
scene.add(coreLight);

const gltfLoader = new GLTFLoader();
function loadGLB(url) {
  return new Promise((resolve) => {
    gltfLoader.load(
      url,
      (gltf) => resolve(gltf),
      undefined,
      () => resolve(null)
    );
  });
}

// ---------- 1. Programmatic 6x6 Texture Atlas (36 vivid portfolio micro-cards) ----------
const GRID = 6;
const TILE_PX = 256;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawImageContain(ctx, img, cx, cy, maxW, maxH) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.min(maxW / iw, maxH / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
}

const LIGHT_INVERT_LOGOS = ["anthropic.svg", "notion.svg", "github.svg", "openai.svg"];

function buildAtlas(loadedLogos = {}, theme = currentTheme) {
  const isLight = theme === "light";
  const atlasScale = isMobile ? 0.625 : 0.875;
  const cv = document.createElement("canvas");
  cv.width = Math.round(GRID * TILE_PX * atlasScale);
  cv.height = Math.round(GRID * TILE_PX * atlasScale);
  const ctx = cv.getContext("2d");
  ctx.scale(atlasScale, atlasScale);

  const palettes = [
    ["#0A1E3C", "#2FD4E4", "#F3EFE4"],
    ["#F3EFE4", "#0A1E3C", "#2FD4E4"],
    ["#2FD4E4", "#0A1E3C", "#071422"],
    ["#141A24", "#58B9FF", "#F2F4F8"],
    ["#1C1915", "#E6C79C", "#F6EFE4"],
    ["#0E2622", "#3AE07C", "#ECFBF2"],
    ["#1F1726", "#C89BFF", "#F6F0FA"],
    ["#18181B", "#F2F2F2", "#A1A1AA"],
    ["#241B12", "#F59E0B", "#FEF3C7"],
    ["#0D2235", "#38BDF8", "#E0F2FE"],
    ["#26141C", "#FB7185", "#FFF1F2"],
    ["#111827", "#60A5FA", "#F9FAFB"],
  ];

  const labels = [
    "AI TEAM", "BAYTREE", "IQS", "5 DAYS", "B2B", "+10 YRS",
    "SIGNALS", "QUALIFY", "OUTREACH", "REPLIES", "FOLLOW-UP", "PIPELINE",
    "OSOSS", "EXPANDCART", "YALLA+", "15 MIN", "EG · KSA", "CRM",
    "AI AGENTS", "AUTOMATION",
  ];

  for (let i = 0; i < GRID * GRID; i++) {
    const gx = i % GRID;
    const gy = Math.floor(i / GRID);
    const x = gx * TILE_PX;
    const y = gy * TILE_PX;

    // Use real official brand logos for the first BRAND_TILES.length tiles (35 tiles)
    const brand = i < BRAND_TILES.length ? BRAND_TILES[i] : null;
    const logoImg = brand ? loadedLogos[brand.logo] : null;
    if (brand && logoImg) {
      ctx.save();
      if (isLight) {
        // Crisp white card background in light mode
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(x, y, TILE_PX, TILE_PX);

        const rg = ctx.createRadialGradient(
          x + TILE_PX / 2, y + TILE_PX * 0.42, 8,
          x + TILE_PX / 2, y + TILE_PX * 0.42, 110
        );
        rg.addColorStop(0, brand.accent + "18");
        rg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(x, y, TILE_PX, TILE_PX);

        ctx.strokeStyle = "rgba(17,18,22,0.12)";
        ctx.lineWidth = 4;
        roundRect(ctx, x + 8, y + 8, TILE_PX - 16, TILE_PX - 16, 26);
        ctx.stroke();

        const needsDarkChip = LIGHT_INVERT_LOGOS.some((f) => brand.logo.endsWith(f));
        if (needsDarkChip) {
          ctx.fillStyle = "#141518";
          roundRect(ctx, x + TILE_PX / 2 - 58, y + TILE_PX * 0.42 - 58, 116, 116, 28);
          ctx.fill();
        }
        drawImageContain(ctx, logoImg, x + TILE_PX / 2, y + TILE_PX * 0.42, needsDarkChip ? 76 : 94, needsDarkChip ? 76 : 94);

        ctx.fillStyle = "#111216";
      } else {
        const grad = ctx.createLinearGradient(x, y, x + TILE_PX, y + TILE_PX);
        grad.addColorStop(0, brand.bg);
        grad.addColorStop(1, "#090a0d");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, TILE_PX, TILE_PX);

        ctx.strokeStyle = brand.accent + "44";
        ctx.lineWidth = 4;
        roundRect(ctx, x + 10, y + 10, TILE_PX - 20, TILE_PX - 20, 26);
        ctx.stroke();

        const rg = ctx.createRadialGradient(
          x + TILE_PX / 2, y + TILE_PX * 0.42, 8,
          x + TILE_PX / 2, y + TILE_PX * 0.42, 95
        );
        rg.addColorStop(0, brand.accent + "30");
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(x, y, TILE_PX, TILE_PX);

        drawImageContain(ctx, logoImg, x + TILE_PX / 2, y + TILE_PX * 0.42, 94, 94);

        ctx.fillStyle = "#F2F2F2";
      }
      ctx.font = "700 22px 'Cairo', 'Inter', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(brand.name, x + TILE_PX / 2, y + TILE_PX * 0.78);
      ctx.restore();
      continue;
    }

    const label = labels[(i - BRAND_TILES.length) % labels.length];
    const [bg, ac, fg] = palettes[i % palettes.length];
    const grad = ctx.createLinearGradient(x, y, x + TILE_PX, y + TILE_PX);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, i % 3 === 0 ? "#090a0d" : bg);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, TILE_PX, TILE_PX);

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, TILE_PX, TILE_PX);
    ctx.clip();

    const motif = i % 5;
    if (motif === 0) {
      ctx.fillStyle = ac;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(x + TILE_PX * 0.78, y + TILE_PX * 0.25, TILE_PX * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      roundRect(ctx, x + 22, y + 26, 72, 16, 8);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.25;
      roundRect(ctx, x + 22, y + 178, 160, 12, 6);
      ctx.fill();
      roundRect(ctx, x + 22, y + 202, 110, 12, 6);
      ctx.fill();
    } else if (motif === 1) {
      ctx.strokeStyle = ac;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 4;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(x + TILE_PX * 0.5, y + TILE_PX * 0.5, 34 + k * 24, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (motif === 2) {
      ctx.fillStyle = ac;
      ctx.globalAlpha = 0.85;
      const bars = [0.35, 0.55, 0.42, 0.78, 0.62, 0.9];
      bars.forEach((b, idx) => {
        const bw = 22;
        const bx = x + 30 + idx * 34;
        const bh = TILE_PX * 0.48 * b;
        roundRect(ctx, bx, y + TILE_PX - 38 - bh, bw, bh, 6);
        ctx.fill();
      });
    } else if (motif === 3) {
      ctx.fillStyle = ac;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(x, y, TILE_PX, TILE_PX);
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 2;
      for (let g = 32; g < TILE_PX; g += 44) {
        ctx.beginPath();
        ctx.moveTo(x + g, y);
        ctx.lineTo(x + g, y + TILE_PX);
        ctx.moveTo(x, y + g);
        ctx.lineTo(x + TILE_PX, y + g);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = ac;
      ctx.globalAlpha = 0.88;
      roundRect(ctx, x + 28, y + 28, TILE_PX - 56, TILE_PX - 56, 28);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.globalAlpha = 0.9;
      roundRect(ctx, x + 56, y + 56, TILE_PX - 112, TILE_PX - 112, 16);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = fg;
    ctx.font = "800 28px 'Cairo', 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + TILE_PX / 2, y + TILE_PX / 2);

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// ---------- 2. High-res 800x600 Featured Lane Cards (11 WORKS) with bespoke illustrations ----------
const workCardDataUrls = {};

function drawLogoTile(ctx, loadedLogos, path, cx, cy, size, bg = "rgba(255,255,255,0.08)", border = "rgba(255,255,255,0.16)") {
  ctx.save();
  ctx.fillStyle = bg;
  roundRect(ctx, cx - size / 2, cy - size / 2, size, size, Math.round(size * 0.24));
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const img = loadedLogos[path];
  if (img) drawImageContain(ctx, img, cx, cy, size * 0.62, size * 0.62);
  ctx.restore();
}

function drawCardIllustration(ctx, work, loadedLogos) {
  const glow = work.accent.glow;
  ctx.save();
  // Soft panel container on left half (x: 42..354, y: 128..524)
  const px = 42, py = 128, pw = 312, ph = 396;
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  roundRect(ctx, px, py, pw, ph, 22);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cx = px + pw / 2;
  const cy = py + ph / 2;
  ctx.direction = "ltr";

  if (work.id === "ai-sales-team") {
    // 6-node glowing AI pipeline diagram
    const pts = [
      [cx - 82, py + 76, "01"],
      [cx + 82, py + 76, "02"],
      [cx + 82, py + 196, "03"],
      [cx + 82, py + 316, "04"],
      [cx - 82, py + 316, "05"],
      [cx - 82, py + 196, "06"],
    ];
    ctx.strokeStyle = glow + "88";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();
    // center AI hub
    ctx.fillStyle = glow + "24";
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#F3EFE4";
    ctx.font = "800 26px 'Cairo', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("AI", cx, cy);
    pts.forEach(([x, y, num]) => {
      ctx.fillStyle = "#0A1E3C";
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = glow;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#F3EFE4";
      ctx.font = "700 20px 'Instrument Serif', serif";
      ctx.fillText(num, x, y + 1);
    });
  } else if (work.id === "baytree") {
    // Sleek phone chat mockup + real Shopify, WhatsApp, Instagram logos
    ctx.fillStyle = "rgba(12,12,14,0.9)";
    roundRect(ctx, cx - 84, py + 26, 168, 254, 24);
    ctx.fill();
    ctx.strokeStyle = glow + "77";
    ctx.lineWidth = 2;
    ctx.stroke();
    // chat bubbles
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(ctx, cx - 64, py + 62, 108, 34, 10);
    ctx.fill();
    ctx.fillStyle = glow + "cc";
    roundRect(ctx, cx - 44, py + 110, 108, 42, 10);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(ctx, cx - 64, py + 166, 98, 34, 10);
    ctx.fill();
    ctx.fillStyle = "#25D366";
    roundRect(ctx, cx - 40, py + 214, 104, 34, 10);
    ctx.fill();
    ctx.fillStyle = "#0a0a0b";
    ctx.font = "700 13px 'Cairo', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("AR / EN BOT", cx + 12, py + 231);
    drawLogoTile(ctx, loadedLogos, "assets/logos/instagram.svg", cx - 76, py + 336, 56);
    drawLogoTile(ctx, loadedLogos, "assets/logos/whatsapp.svg", cx, py + 336, 56);
    drawLogoTile(ctx, loadedLogos, "assets/logos/shopify.svg", cx + 76, py + 336, 56);
  } else if (work.id === "iqs") {
    // Automation flowchart: Ad -> ManyChat -> Sheets CRM -> Booking
    const ys = [py + 64, py + 158, py + 252, py + 340];
    ctx.strokeStyle = glow + "aa";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, ys[i] + 24);
      ctx.lineTo(cx, ys[i + 1] - 24);
      ctx.stroke();
    }
    const steps = [
      { y: ys[0], label: "AD LEAD", logo: "assets/logos/meta.svg" },
      { y: ys[1], label: "MANYCHAT", logo: "assets/logos/lg-manychat.png" },
      { y: ys[2], label: "SHEETS CRM", logo: "assets/logos/googlesheets.svg" },
      { y: ys[3], label: "4-Q BOOKING", logo: "assets/logos/erp-pos.svg" },
    ];
    steps.forEach((s) => {
      ctx.fillStyle = "rgba(10,16,22,0.85)";
      roundRect(ctx, cx - 118, s.y - 24, 236, 48, 14);
      ctx.fill();
      ctx.strokeStyle = glow + "66";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawLogoTile(ctx, loadedLogos, s.logo, cx - 86, s.y, 34, "rgba(255,255,255,0.06)", "transparent");
      ctx.fillStyle = "#F2F2F2";
      ctx.font = "700 17px 'Cairo', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(s.label, cx - 56, s.y + 1);
    });
  } else if (work.id === "signals-qualification") {
    // Radar rings + target blips + qualification bars
    for (let k = 1; k <= 4; k++) {
      ctx.strokeStyle = glow + (k === 1 ? "aa" : "44");
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, py + 150, k * 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    const blips = [[cx + 38, py + 124], [cx - 48, py + 170], [cx + 22, py + 196]];
    blips.forEach(([bx, by]) => {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    // Lead score meter bars
    const bars = [0.92, 0.72, 0.45];
    bars.forEach((val, idx) => {
      const by = py + 294 + idx * 32;
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      roundRect(ctx, cx - 105, by, 210, 14, 7);
      ctx.fill();
      ctx.fillStyle = glow;
      roundRect(ctx, cx - 105, by, 210 * val, 14, 7);
      ctx.fill();
    });
  } else if (work.id === "first-message-replies") {
    // Layered smart reply cards with check badges
    const cards = [
      { y: py + 54, w: 224, accent: glow },
      { y: py + 168, w: 244, accent: "#3AE07C" },
      { y: py + 282, w: 224, accent: "#58B9FF" },
    ];
    cards.forEach((c) => {
      ctx.fillStyle = "rgba(18,22,28,0.9)";
      roundRect(ctx, cx - c.w / 2, c.y, c.w, 82, 16);
      ctx.fill();
      ctx.strokeStyle = c.accent + "77";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      roundRect(ctx, cx - c.w / 2 + 18, c.y + 24, c.w * 0.56, 10, 5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      roundRect(ctx, cx - c.w / 2 + 18, c.y + 46, c.w * 0.76, 10, 5);
      ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(cx + c.w / 2 - 22, c.y + 28, 9, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (work.id === "followup-pipeline") {
    // Mini 3-column Kanban pipeline board + trend line
    const colsX = [cx - 98, cx - 22, cx + 54];
    colsX.forEach((kx, ci) => {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      roundRect(ctx, kx - 30, py + 44, 64, 210, 10);
      ctx.fill();
      const n = 3 - ci * 0;
      for (let r = 0; r < (ci === 2 ? 2 : 3); r++) {
        ctx.fillStyle = ci === 2 ? glow : "rgba(255,255,255,0.2)";
        roundRect(ctx, kx - 22, py + 58 + r * 54, 48, 38, 8);
        ctx.fill();
      }
    });
    // upward trend line
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 108, py + 344);
    ctx.lineTo(cx - 32, py + 312);
    ctx.lineTo(cx + 34, py + 324);
    ctx.lineTo(cx + 106, py + 278);
    ctx.stroke();
  } else if (work.id === "b2b-experience") {
    // +10 YRS ring + ERP / POS / E-COM + Vodafone logo
    ctx.strokeStyle = glow + "88";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, py + 114, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#F3EFE4";
    ctx.font = "800 38px 'Cairo', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+10", cx, py + 104);
    ctx.font = "600 16px 'Cairo', sans-serif";
    ctx.fillStyle = glow;
    ctx.fillText("YEARS B2B", cx, py + 138);
    const pills = ["ERP", "POS", "E-COM"];
    pills.forEach((p, idx) => {
      const bx = cx - 92 + idx * 92;
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      roundRect(ctx, bx - 38, py + 224, 76, 42, 12);
      ctx.fill();
      ctx.fillStyle = "#F3EFE4";
      ctx.font = "700 16px 'Cairo', sans-serif";
      ctx.fillText(p, bx, py + 245);
    });
    drawLogoTile(ctx, loadedLogos, "assets/logos/vodafone.svg", cx, py + 332, 62);
  } else if (work.id === "ai-tools") {
    // Crisp 3x4 grid of all 12 real official AI tool logos inside glowing dark tiles
    const cols = 3;
    const gap = 80;
    const startX = cx - gap;
    const startY = py + 68;
    AI_TOOLS.forEach((t, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      drawLogoTile(ctx, loadedLogos, t.logo, startX + c * gap, startY + r * 84, 62, "rgba(18,16,36,0.9)", glow + "55");
    });
  } else if (work.id === "platforms") {
    // Crisp 3x4 grid of all 12 real official platform logos
    const cols = 3;
    const gap = 80;
    const startX = cx - gap;
    const startY = py + 68;
    PLATFORMS.forEach((p, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      drawLogoTile(ctx, loadedLogos, p.logo, startX + c * gap, startY + r * 84, 62);
    });
  } else if (work.id === "certifications") {
    // Crisp 2x3 grid of all 6 real official certification logos
    const cols = 2;
    const gapX = 118;
    const gapY = 108;
    const startX = cx - gapX / 2;
    const startY = py + 90;
    CERTS.forEach((cert, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      drawLogoTile(ctx, loadedLogos, cert.logo, startX + c * gapX, startY + r * gapY, 82);
    });
  } else if (work.id === "faq") {
    // Stacked Q&A cards with ? and checkmark badges
    for (let i = 0; i < 4; i++) {
      const y = py + 38 + i * 86;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      roundRect(ctx, cx - 122, y, 244, 66, 14);
      ctx.fill();
      ctx.strokeStyle = i % 2 === 0 ? glow + "55" : "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = glow;
      ctx.font = "800 22px 'Cairo', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(i % 2 === 0 ? "?" : "✓", cx - 90, y + 33);
      ctx.fillStyle = "rgba(255,255,255,0.32)";
      roundRect(ctx, cx - 60, y + 20, 150, 10, 5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      roundRect(ctx, cx - 60, y + 38, 112, 8, 4);
      ctx.fill();
    }
  } else if (work.id === "contact-call") {
    // Glowing 15 MIN timer ring + WhatsApp & LinkedIn real logos
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, py + 148, 86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, py + 148, 86, -Math.PI / 2, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = "#F2FBF6";
    ctx.font = "800 50px 'Cairo', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("15", cx, py + 136);
    ctx.fillStyle = glow;
    ctx.font = "700 18px 'Cairo', sans-serif";
    ctx.fillText("MINUTES", cx, py + 178);
    drawLogoTile(ctx, loadedLogos, "assets/logos/whatsapp.svg", cx - 48, py + 318, 66);
    drawLogoTile(ctx, loadedLogos, "assets/logos/linkedin.svg", cx + 48, py + 318, 66);
  }

  ctx.restore();
}

function drawWorkCardTexture(work, loadedLogos = {}) {
  const texScale = isMobile ? 0.75 : 1;
  const w = 800;
  const h = 600;
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * texScale);
  cv.height = Math.round(h * texScale);
  const ctx = cv.getContext("2d");
  if (texScale !== 1) ctx.scale(texScale, texScale);

  const { bg1, bg2, glow, ink, badge } = work.accent;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, bg1);
  g.addColorStop(1, bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // subtle radial glow
  const rg = ctx.createRadialGradient(w * 0.22, h * 0.25, 20, w * 0.22, h * 0.25, 420);
  rg.addColorStop(0, glow + "40");
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);

  // crisp inner border
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 3;
  roundRect(ctx, 18, 18, w - 36, h - 36, 26);
  ctx.stroke();

  // Draw bespoke illustration on the left side (x: 42..354)
  drawCardIllustration(ctx, work, loadedLogos);

  // top badge pill (right-aligned for RTL, left-aligned for LTR)
  const isEn = currentLang === "en";
  ctx.direction = isEn ? "ltr" : "rtl";
  ctx.font = "600 22px 'Cairo', sans-serif";
  const bw = ctx.measureText(badge).width + 40;
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  roundRect(ctx, w - 48 - bw, 46, bw, 44, 22);
  ctx.fill();
  ctx.strokeStyle = glow + "88";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = glow;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badge, w - 48 - bw / 2, 69);

  // large index numeral (top-left)
  ctx.direction = "ltr";
  ctx.font = "italic 400 66px 'Instrument Serif', Georgia, serif";
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(work.index, 48, 36);

  // Right-side text strictly inside x: 382..752 (maxWidth = 370) so it NEVER overlaps illustration
  ctx.fillStyle = glow;
  if (isEn) {
    roundRect(ctx, 384, 178, 72, 5, 3);
  } else {
    roundRect(ctx, w - 120, 178, 72, 5, 3);
  }
  ctx.fill();

  ctx.direction = isEn ? "ltr" : "rtl";
  ctx.fillStyle = ink;
  ctx.textAlign = isEn ? "left" : "right";
  ctx.textBaseline = "top";
  const tx = isEn ? 384 : w - 48;
  ctx.font = "800 44px 'Cairo', sans-serif";
  wrapText(ctx, work.title, tx, 200, 370, 58, 3);

  ctx.font = "400 22px 'Cairo', sans-serif";
  ctx.fillStyle = "rgba(242,242,242,0.78)";
  wrapText(ctx, work.summary, tx, 378, 370, 34, 3);

  ctx.font = "600 20px 'Cairo', sans-serif";
  ctx.fillStyle = glow;
  ctx.fillText(UI[currentLang].cardHint, tx, h - 78);

  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines - 1) {
        const rest = words.slice(i).join(" ");
        const truncated =
          ctx.measureText(rest).width > maxWidth ? rest.slice(0, 38) + "…" : rest;
        ctx.fillText(truncated, x, y + lines * lineHeight);
        return;
      }
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y + lines * lineHeight);
}

// ---------- 3. Portrait Halftone Sampling ----------
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
}

function samplePortrait(img) {
  const cols = isMobile ? 44 : 64;
  const rows = isMobile ? 56 : 80;
  const cv = document.createElement("canvas");
  cv.width = cols;
  cv.height = rows;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, cols, rows);
  const data = ctx.getImageData(0, 0, cols, rows).data;

  const cells = [];
  const halfH = Math.tan(THREE.MathUtils.degToRad(FOV * 0.5)) * CAM_Z;
  const viewH = halfH * 1.66;
  const viewW = viewH * (img.naturalWidth / img.naturalHeight || 0.8);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = (y * cols + x) * 4;
      const r = data[idx] / 255;
      const g = data[idx + 1] / 255;
      const b = data[idx + 2] / 255;
      const alpha = data[idx + 3] / 255;
      if (alpha < 0.25) continue;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const tone = Math.pow(Math.max(0.15, lum), 0.78) * alpha;

      const px = (x / (cols - 1) - 0.5) * viewW;
      const py = -(y / (rows - 1) - 0.48) * viewH;

      // pseudo-random depth along camera ray — projects into exact flat portrait at rest
      const z = (rand() - 0.5) * 185 - 20;
      const rayScale = (CAM_Z - z) / CAM_Z;

      cells.push({
        x: px * rayScale,
        y: py * rayScale,
        z,
        s: (0.68 + tone * 1.15) * rayScale,
        r: Math.min(1, r * 1.12 + 0.04),
        g: Math.min(1, g * 1.12 + 0.04),
        b: Math.min(1, b * 1.12 + 0.04),
        lum: Math.min(1, tone * 1.25),
        tile: Math.floor(rand() * GRID * GRID),
        isTunnel: 0,
      });
    }
  }
  return cells;
}

function buildTunnelCells(count) {
  const arr = [];
  const zStart = -90;
  const zSpan = Math.abs(CORE_Z) + 260;
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 58 + rand() * 145;
    // Uniform depth along the full corridor so icons stay dense past the very last card
    const z = zStart - (i / count) * zSpan - (rand() - 0.5) * 32;
    arr.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius * 0.72,
      z,
      s: 4.5 + rand() * 9.5,
      r: 0.9,
      g: 0.9,
      b: 0.95,
      lum: 0.85,
      tile: Math.floor(rand() * GRID * GRID),
      isTunnel: 1,
    });
  }
  return arr;
}

function buildTunnelLinks(nodes) {
  const positions = [];
  const maxDist = 112;
  const maxDistSq = maxDist * maxDist;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    let links = 0;
    for (let j = i + 1; j < nodes.length && j < i + 42; j++) {
      const b = nodes[j];
      const dz = a.z - b.z;
      if (dz > maxDist) break;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 22 * 22 && d2 < maxDistSq) {
        positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
        links++;
        if (links >= 2) break;
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: currentTheme === "light" ? 0x087f94 : 0x2fd4e4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.renderOrder = -1;
  return { lines, mat };
}

// ---------- 4. Scene Assembly ----------
const LANE_START_Z = -195;
const LANE_STEP = 108;
const CORE_Z = LANE_START_Z - (WORKS.length - 1) * LANE_STEP - 155;
const MAX_SCROLL = CAM_Z - (CORE_Z + 110);

let laneMeshes = [];
let laneMeta = [];
let cloudMesh = null;
let cloudMat = null;
let networkLines = null;
let networkMat = null;
let portraitPlane = null;
let portraitMat = null;
let portraitRim = null;
let portraitRimMat = null;
let portraitHalo = null;
let portraitHaloMats = [];
let coreGroup = null;
let coreInner = null;
let coreShell = null;
let coreRing1 = null;
let coreRing2 = null;
let coreRing3 = null;
let coreSats = [];
let coreMats = [];
let tunnelGates = [];
let dustPoints = null;
let dustMat = null;
let dustBounds = { zMin: -1600, zMax: 60 };
let hoveredCore = false;
let currentFov = FOV;
let activeRailIdx = -1;

async function waitFonts() {
  if (!document.fonts || !document.fonts.ready) return;
  await Promise.race([
    document.fonts.ready,
    new Promise((r) => setTimeout(r, 800)),
  ]);
}

async function initScene() {
  setLoad(0.05);
  // ---- Phase 0: start ALL fetches in parallel immediately ----
  const portraitPromise = loadImage("assets/portrait-cutout.webp").catch(() => loadImage("assets/portrait-cutout.png?v=2"));
  const haloPromise = loadGLB("assets/models/portrait_halo.glb");
  const chipPromise = isMobile ? Promise.resolve(null) : loadGLB("assets/models/icon_chip.glb");
  const cardPromise = loadGLB("assets/models/card_frame.glb");
  const corePromise = loadGLB("assets/models/ai_core.glb");
  const gatePromise = loadGLB("assets/models/tunnel_gate.glb");
  const loadedLogos = {};
  const logosPromise = Promise.allSettled(BRAND_TILES.map(async (b) => {
    try { loadedLogos[b.logo] = await loadImage(b.logo); } catch {}
  }));
  const fontsPromise = waitFonts();

  // ---- Phase 1: Hero Ready (dismiss loader ASAP) ----
  const portraitImg = await portraitPromise;
  setLoad(0.35);

  const halfH = Math.tan(THREE.MathUtils.degToRad(FOV * 0.5)) * CAM_Z;
  const pAspect = portraitImg.naturalWidth / portraitImg.naturalHeight || 0.8;
  const maxPW = halfH * (innerWidth / innerHeight) * 2 * 0.92;
  let pViewH = halfH * 1.92;
  let pViewW = pViewH * pAspect;
  if (pViewW > maxPW) { pViewW = maxPW; pViewH = pViewW / pAspect; }
  const pTex = new THREE.Texture(portraitImg);
  pTex.minFilter = THREE.LinearFilter;
  pTex.magFilter = THREE.LinearFilter;
  pTex.needsUpdate = true;
  portraitMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { uTex: { value: pTex }, uMix: { value: 0 }, uSoft: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uMix; uniform float uSoft; varying vec2 vUv; void main() { vec4 tex = texture2D(uTex, vUv); float bottomFade = smoothstep(0.0, 0.14, vUv.y); float scrollFade = 1.0 - smoothstep(0.0, 0.42, uMix); float a = tex.a * bottomFade * scrollFade; if (a < 0.01) discard; vec3 col = pow(tex.rgb, vec3(0.96)) * 1.05; col *= mix(1.0, 0.65, uSoft); gl_FragColor = vec4(col, a); }`,
  });
  const coreAccent = currentTheme === "light" ? 0x087f94 : 0x2fd4e4;
  portraitRimMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { uTex: { value: pTex }, uMix: { value: 0 }, uColor: { value: new THREE.Color(coreAccent) } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uMix; uniform vec3 uColor; varying vec2 vUv; void main() { float a = texture2D(uTex, vUv).a; float bottomFade = smoothstep(0.0, 0.16, vUv.y); float scrollFade = 1.0 - smoothstep(0.0, 0.36, uMix); float outA = a * bottomFade * scrollFade * 0.28; if (outA < 0.01) discard; gl_FragColor = vec4(uColor, outA); }`,
  });
  portraitRim = new THREE.Mesh(new THREE.PlaneGeometry(pViewW * 1.03, pViewH * 1.03), portraitRimMat);
  portraitRim.position.set(0, -0.02 * pViewH, -16);
  portraitRim.renderOrder = 9;
  fieldGroup.add(portraitRim);

  portraitPlane = new THREE.Mesh(new THREE.PlaneGeometry(pViewW, pViewH), portraitMat);
  portraitPlane.position.set(0, -0.02 * pViewH, 0);
  portraitPlane.renderOrder = 10;
  fieldGroup.add(portraitPlane);

  // Sculpted halo (non-blocking)
  haloPromise.then((haloGltf) => {
    if (!haloGltf) return;
    const haloScale = Math.min(pViewW, pViewH) / 118;
    portraitHalo = haloGltf.scene.clone(true);
    portraitHalo.scale.setScalar(haloScale);
    portraitHalo.position.set(0, -0.02 * pViewH, -24);
    portraitHaloMats = [];
    portraitHalo.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const cloned = obj.material.clone();
        cloned.transparent = true;
        cloned.depthWrite = false;
        const isAccent = (obj.material.name || "").includes("Accent");
        if (isAccent) { cloned.color.setHex(coreAccent); if (cloned.emissive) cloned.emissive.setHex(coreAccent); }
        obj.material = cloned;
        obj.renderOrder = 8;
        portraitHaloMats.push({ mat: cloned, maxOp: isAccent ? 0.85 : 0.72, isAccent });
      }
    });
    fieldGroup.add(portraitHalo);
  });

  buildFlightRail();
  setLoad(1);
  requestAnimationFrame(() => {
    loaderEl.classList.add("done");
    animateSignature();
    applyInitialQuery();
  });

  // ---- Phase 2: Background Corridor Build ----
  await Promise.all([logosPromise, chipPromise, cardPromise, corePromise, gatePromise, fontsPromise]);
  savedLogos = loadedLogos;
  lastAtlasTheme = currentTheme;

  // atlas
  const atlasTex = buildAtlas(loadedLogos, currentTheme);
  // dust / env already done at startup; just ensure env
  // cloud mesh
  const portraitCells = samplePortrait(portraitImg);
  const tunnelCells = buildTunnelCells(isMobile ? 260 : 440);
  const allCells = portraitCells.concat(tunnelCells);

  let planeGeo = null;
  const chipGltf = isMobile ? null : await chipPromise;
  if (!isMobile && chipGltf) {
    chipGltf.scene.traverse((obj) => {
      if (!planeGeo && obj.isMesh && obj.geometry) {
        planeGeo = obj.geometry.clone();
        planeGeo.center();
        const uvAttr = planeGeo.getAttribute("uv");
        if (uvAttr) {
          for (let i = 0; i < uvAttr.count; i++) uvAttr.setY(i, 1 - uvAttr.getY(i));
          uvAttr.needsUpdate = true;
        }
      }
    });
  }
  if (!planeGeo) planeGeo = new THREE.BoxGeometry(1, 1, 0.14);
  const count = allCells.length;
  const aTile = new Float32Array(count);
  const aTint = new Float32Array(count * 3);
  const aLum = new Float32Array(count);
  const aTunnel = new Float32Array(count);
  const dummy = new THREE.Object3D();

  cloudMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uAtlas: { value: atlasTex }, uGrid: { value: GRID }, uMix: { value: 0 }, uSoft: { value: 0 }, uProgress: { value: 0 } },
    vertexShader: `attribute float aTile; attribute vec3 aTint; attribute float aLum; attribute float aTunnel; uniform float uGrid; uniform float uMix; uniform float uProgress; varying vec2 vUv; varying vec2 vLocal; varying vec3 vTint; varying float vLum; varying float vFade; varying float vTunnel; varying float vIsSide; varying float vShade; varying float vNearBlur; varying float vBias; void main() { vec4 wp = instanceMatrix * vec4(position, 1.0); float expand = 1.0 + uProgress * uProgress * 1.55 * aTunnel; wp.xy *= expand; vec4 mv = viewMatrix * modelMatrix * wp; float d = -mv.z; float s = length(instanceMatrix[1].xyz); vFade = smoothstep(s * 0.9, s * 2.8, d) * (1.0 - smoothstep(420.0, 980.0, d)); vFade *= mix(1.0, smoothstep(0.08, 0.48, uMix), aTunnel); vNearBlur = 1.0 - smoothstep(16.0, 110.0, d); vBias = vNearBlur * 4.8; float gx = mod(aTile, uGrid); float gy = floor(aTile / uGrid); vec2 pad = vec2(0.02 + vNearBlur * 0.04); vec2 inset = mix(pad, 1.0 - pad, uv); vUv = vec2((gx + inset.x) / uGrid, 1.0 - (gy + 1.0 - inset.y) / uGrid); vLocal = uv; vTint = aTint; vLum = aLum; vTunnel = aTunnel; vIsSide = abs(normal.z) < 0.5 ? 1.0 : 0.0; vec3 nrm = normalize(mat3(modelMatrix * instanceMatrix) * normal); vShade = 0.65 + 0.35 * max(dot(nrm, normalize(vec3(0.4, 0.7, 1.0))), 0.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uAtlas; uniform float uMix; uniform float uSoft; varying vec2 vUv; varying vec2 vLocal; varying vec3 vTint; varying float vLum; varying float vFade; varying float vTunnel; varying float vIsSide; varying float vShade; varying float vNearBlur; varying float vBias; void main() { vec2 q = abs(vLocal - 0.5) - vec2(0.5 - 0.14); float dist = length(max(q, 0.0)) - 0.14; float feather = 0.02 + vNearBlur * 0.18; float roundMask = mix(1.0 - smoothstep(-feather, feather, dist), 1.0, vIsSide); float alpha = roundMask * vFade * (1.0 - vNearBlur * 0.35); alpha *= mix(smoothstep(0.04, 0.36, uMix), 1.0, vTunnel); if (alpha < 0.02) discard; vec3 tex = texture2D(uAtlas, vUv, vBias).rgb; vec3 texMod = mix(vec3(1.0), tex * 1.35, 0.38); vec3 portraitCol = vTint * texMod * (0.55 + 0.65 * vLum); vec3 faceCol = mix(portraitCol, tex * 0.96, clamp(uMix * 1.45 + vTunnel, 0.0, 1.0)); vec3 sideCol = mix(faceCol * 0.55, vec3(0.18, 0.83, 0.89), 0.32) * vShade; vec3 col = mix(faceCol * (0.82 + 0.18 * vShade), sideCol, vIsSide); col *= mix(1.0, 0.42, uSoft); gl_FragColor = vec4(col, alpha); }`,
  })
  cloudMesh = new THREE.InstancedMesh(planeGeo, cloudMat, count);
  for (let i = 0; i < count; i++) {
    const c = allCells[i];
    dummy.position.set(c.x, c.y, c.z);
    if (c.isTunnel) {
      dummy.rotation.set((rand() - 0.5) * 0.46, (rand() - 0.5) * 0.58, (rand() - 0.5) * 0.24);
      dummy.scale.set(c.s * 1.06, c.s * 0.96, c.s * 1.0);
    } else {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(c.s * 1.06, c.s * 0.96, c.s * 0.6);
    }
    dummy.updateMatrix();
    cloudMesh.setMatrixAt(i, dummy.matrix);
    aTile[i] = c.tile;
    aTint[i * 3] = c.r;
    aTint[i * 3 + 1] = c.g;
    aTint[i * 3 + 2] = c.b;
    aLum[i] = c.lum;
    aTunnel[i] = c.isTunnel;
  }
  cloudMesh.instanceMatrix.needsUpdate = true;
  planeGeo.setAttribute("aTile", new THREE.InstancedBufferAttribute(aTile, 1));
  planeGeo.setAttribute("aTint", new THREE.InstancedBufferAttribute(aTint, 3));
  planeGeo.setAttribute("aLum", new THREE.InstancedBufferAttribute(aLum, 1));
  planeGeo.setAttribute("aTunnel", new THREE.InstancedBufferAttribute(aTunnel, 1));
  cloudMesh.visible = false;
  fieldGroup.add(cloudMesh);

  // network lines
  const builtLinks = buildTunnelLinks(tunnelCells);
  networkLines = builtLinks.lines;
  networkMat = builtLinks.mat;
  fieldGroup.add(networkLines);

  // core group
  const coreGltf = await corePromise;
  coreLight.position.set(0, 0, CORE_Z + 32);
  coreGroup = new THREE.Group();
  coreGroup.position.set(0, 0, CORE_Z);
  coreGroup.visible = false;
  coreMats = [];
  coreSats = [];
  if (coreGltf) {
    const coreScene = coreGltf.scene.clone(true);
    coreScene.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mat = obj.material.clone();
        mat.transparent = true;
        mat.depthWrite = false;
        const mname = mat.name || "";
        const isAccent = mname.includes("Crystal") || mname.includes("Ring") || mname.includes("Sat");
        if (isAccent) { mat.color.setHex(coreAccent); if (mat.emissive) mat.emissive.setHex(coreAccent); }
        obj.material = mat;
        const maxOp = mname.includes("Crystal") ? 0.92 : mname.includes("Sat") ? 0.95 : mname.includes("Ring") ? 0.78 : 0.85;
        coreMats.push({ mat, maxOp, isAccent });
      }
      if (obj.name === "CoreCrystal") coreInner = obj;
      else if (obj.name === "CoreCage") coreShell = obj;
      else if (obj.name === "CoreRing1") coreRing1 = obj;
      else if (obj.name === "CoreRing2") coreRing2 = obj;
      else if (obj.name === "CoreRing3") coreRing3 = obj;
      else if (obj.name && obj.name.startsWith("CoreSat")) coreSats.push(obj);
    });
    coreGroup.add(coreScene);
  }
  fieldGroup.add(coreGroup);

  // tunnel gates
  const gateGltf = await gatePromise;
  tunnelGates = [];
  if (gateGltf) {
    const gateCount = 7;
    const gStartZ = LANE_START_Z + 45;
    const gEndZ = CORE_Z + 65;
    for (let i = 0; i < gateCount; i++) {
      const t = gateCount > 1 ? i / (gateCount - 1) : 0;
      const gz = THREE.MathUtils.lerp(gStartZ, gEndZ, t);
      const gate = gateGltf.scene.clone(true);
      gate.position.set(0, 0, gz);
      gate.rotation.z = (i % 2 === 0 ? 1 : -1) * (i * 0.24);
      const mats = [];
      gate.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          const mat = obj.material.clone();
          mat.transparent = true;
          mat.depthWrite = false;
          const isAccent = (mat.name || "").includes("Accent");
          if (isAccent) { mat.color.setHex(coreAccent); if (mat.emissive) mat.emissive.setHex(coreAccent); }
          obj.material = mat;
          mats.push({ mat, maxOp: isAccent ? 0.72 : 0.42, isAccent });
        }
      });
      gate.visible = false;
      fieldGroup.add(gate);
      tunnelGates.push({ group: gate, mats, baseZ: gz, baseRotZ: gate.rotation.z, speed: (i % 2 === 0 ? 1 : -1) * (0.00009 + i * 0.000012) });
    }
  }

  // dust
  const builtDust = buildDepthDust(isMobile ? 260 : 520, CORE_Z - 60, 60);
  dustPoints = builtDust.pts;
  dustMat = builtDust.mat;
  dustBounds = { zMin: builtDust.zMin, zMax: builtDust.zMax };
  fieldGroup.add(dustPoints);

  // cards
  const cardGltf = await cardPromise;
  const screenGeo = new THREE.PlaneGeometry(45.4, 33.9);
  const fallbackCardGeo = new THREE.BoxGeometry(46, 34.5, 2.2);
  for (let i = 0; i < WORKS.length; i++) {
    const rawWork = WORKS[i];
    const work = localizeWork(rawWork, currentLang);
    const tex = drawWorkCardTexture(work, loadedLogos);
    const faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, toneMapped: false });
    const z = LANE_START_Z - i * LANE_STEP;
    const x = i === 0 ? 0 : Math.sin(i * 1.45) * 18;
    const y = i === 0 ? 1.5 : Math.cos(i * 1.15) * 8;
    const meta = { work, index: i, baseX: x, baseY: y, baseZ: z, baseScale: 1, hoverBoost: 0, faceMat, frameMats: [] };
    let cardObj;
    if (cardGltf) {
      cardObj = new THREE.Group();
      const frame = cardGltf.scene.clone(true);
      const trimColor = new THREE.Color(work.accent.glow);
      frame.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          const mat = obj.material.clone();
          mat.transparent = true;
          const mname = mat.name || "";
          if (mname.includes("Accent")) { mat.color.copy(trimColor); if (mat.emissive) mat.emissive.copy(trimColor); meta.frameMats.push({ mat, maxOp: 0.95, isAccent: true }); }
          else { meta.frameMats.push({ mat, maxOp: 0.96, isAccent: false }); }
          obj.material = mat;
          obj.userData = meta;
        }
      });
      cardObj.add(frame);
      const frontScreen = new THREE.Mesh(screenGeo, faceMat);
      frontScreen.position.z = 1.02;
      frontScreen.userData = meta;
      const backScreen = new THREE.Mesh(screenGeo, faceMat);
      backScreen.position.z = -1.02;
      backScreen.rotation.y = Math.PI;
      backScreen.userData = meta;
      cardObj.add(frontScreen, backScreen);
    } else {
      const edgeColor = new THREE.Color(work.accent.glow).multiplyScalar(0.55);
      const edgeMat = new THREE.MeshBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.9 });
      meta.frameMats.push({ mat: edgeMat, maxOp: 0.92, isAccent: true });
      cardObj = new THREE.Mesh(fallbackCardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]);
    }
    cardObj.position.set(x, y, z);
    cardObj.userData = meta;
    fieldGroup.add(cardObj);
    laneMeshes.push(cardObj);
    laneMeta.push({ work, mesh: cardObj, z });
    if (i % 3 === 2) { updateLaneLayout(); await new Promise((r) => requestAnimationFrame(r)); }
  }
  updateLaneLayout();

  // re-run deep link if needed
  applyInitialQuery();
}

// ---------- 5. Liquid-ink Signature Animation ----------
function animateSignature() {
  const stroke = $("#sig-stroke");
  const soft = $("#sig-stroke-soft");
  const tip = $("#sig-tip");
  const glow = $("#sig-glow");
  if (!stroke) return;

  const total = stroke.getTotalLength();
  stroke.style.strokeDasharray = `${total}`;
  stroke.style.strokeDashoffset = `${total}`;
  if (soft) {
    soft.style.strokeDasharray = `${total}`;
    soft.style.strokeDashoffset = `${total}`;
  }

  if (reduced) {
    stroke.style.strokeDashoffset = "0";
    if (soft) soft.style.strokeDashoffset = "0";
    if (tip) tip.style.opacity = "0";
    if (glow) glow.style.opacity = "0";
    return;
  }

  const start = performance.now();
  const dur = 2600;
  function step(now) {
    const t = Math.min(1, (now - start) / dur);
    const e = 1 - Math.pow(1 - t, 3);
    const draw = total * (1 - e);
    stroke.style.strokeDashoffset = `${draw}`;
    if (soft) soft.style.strokeDashoffset = `${draw}`;
    const pt = stroke.getPointAtLength(total * e);
    if (glow) {
      glow.setAttribute("cx", pt.x);
      glow.setAttribute("cy", pt.y);
      glow.style.opacity = t < 0.96 ? "1" : "0";
    }
    if (tip && t < 0.96) {
      const pt0 = stroke.getPointAtLength(Math.max(0, total * e - 26));
      tip.setAttribute("d", `M ${pt0.x} ${pt0.y} L ${pt.x} ${pt.y}`);
      tip.style.opacity = "0.9";
    } else if (tip) {
      tip.style.opacity = "0";
    }
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ---------- 6. Scroll Flight, Parallax & Raycasting ----------
let targetScroll = 0;
let currentScroll = 0;
let activeIndex = 0;
let hoveredWork = null;
let pointer = { x: 0, y: 0, sx: 0, sy: 0 };
let viewState = "closed"; // closed | project | selected | about | contact
let lastFocusZ = null;

const raycaster = new THREE.Raycaster();
const mouseNDC = new THREE.Vector2(-9, -9);

function clampScroll(v) {
  return Math.max(0, Math.min(MAX_SCROLL, v));
}

window.addEventListener(
  "wheel",
  (e) => {
    if (viewState !== "closed") {
      // Allow normal scrolling inside the open glass drawer
      if (e.target.closest(".box")) return;
    }
    e.preventDefault();
    targetScroll = clampScroll(targetScroll + e.deltaY * 0.42);
  },
  { passive: false }
);

let touchY = null;
let touchStartX = 0;
let touchStartY = 0;
let touchMoved = false;
let lastTapTime = 0;

function pickCardAt(clientX, clientY) {
  if (currentScroll <= 45 || viewState !== "closed") return null;
  const ndc = new THREE.Vector2(
    (clientX / innerWidth) * 2 - 1,
    -(clientY / innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const visible = laneMeshes.filter((m) => m.visible);
  const hits = raycaster.intersectObjects(visible, true);
  if (hits.length > 0 && hits[0].distance < 320 && hits[0].object.userData?.work) {
    return hits[0].object.userData;
  }
  return null;
}

window.addEventListener(
  "touchstart",
  (e) => {
    if (e.target.closest(".box") || e.target.closest(".mnav") || e.target.closest(".topbar") || e.target.closest(".flybar") || e.target.closest(".start")) {
      touchY = null;
      return;
    }
    const t = e.touches[0];
    touchY = t.clientY;
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    touchMoved = false;
  },
  { passive: true }
);
window.addEventListener(
  "touchmove",
  (e) => {
    if (touchY === null) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY) > 10) {
      touchMoved = true;
    }
    const dy = touchY - t.clientY;
    touchY = t.clientY;
    targetScroll = clampScroll(targetScroll + dy * 1.15);
  },
  { passive: true }
);
window.addEventListener(
  "touchend",
  (e) => {
    if (touchY === null) return;
    const wasTap = !touchMoved;
    touchY = null;
    if (wasTap && e.target === canvas) {
      const hit = pickCardAt(touchStartX, touchStartY);
      if (hit && hit.work) {
        lastTapTime = performance.now();
        e.preventDefault();
        openWork(hit.work);
      }
    }
  },
  { passive: false }
);

window.addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  pointer.sx = e.clientX;
  pointer.sy = e.clientY;
  mouseNDC.x = pointer.x;
  mouseNDC.y = pointer.y;
  pointerDirty = true;
  if (!hudEl.hidden) {
    hudEl.style.left = `${e.clientX}px`;
    hudEl.style.top = `${e.clientY}px`;
  }

  // Head radial mask follows subtle center
  const sig = $("#sig");
  if (sig && currentScroll < 40) {
    sig.style.setProperty("--hx", `${innerWidth * 0.5 + pointer.x * 16}px`);
    sig.style.setProperty("--hy", `${innerHeight * 0.4 + pointer.y * -10}px`);
    sig.style.setProperty("--hrx", `${Math.min(280, innerWidth * 0.22)}px`);
    sig.style.setProperty("--hry", `${Math.min(310, innerHeight * 0.34)}px`);
  }
});

function pickCoreAt(clientX, clientY) {
  if (!coreGroup || !coreGroup.visible || viewState !== "closed") return false;
  const ndc = new THREE.Vector2(
    (clientX / innerWidth) * 2 - 1,
    -(clientY / innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects([coreGroup], true);
  return hits.length > 0 && hits[0].distance < 340;
}

canvas.addEventListener("click", (e) => {
  if (performance.now() - lastTapTime < 450) return; // avoid duplicate touch->click
  const hit = pickCardAt(e.clientX, e.clientY) || (currentScroll > 60 ? hoveredWork : null);
  if (hit && hit.work) {
    openWork(hit.work);
    return;
  }
  if (hoveredCore || pickCoreAt(e.clientX, e.clientY)) {
    setBoxView("contact");
  }
});

function getStations() {
  const stations = [0];
  for (let i = 0; i < WORKS.length; i++) {
    const zTarget = LANE_START_Z - i * LANE_STEP;
    stations.push(CAM_Z - zTarget - 90);
  }
  stations.push(MAX_SCROLL);
  return stations;
}

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (mnav && !mnav.hidden) setMenu(false);
    else if (viewState !== "closed") closeBox();
    return;
  }
  if (viewState !== "closed") return;
  if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
    e.preventDefault();
    const stations = getStations();
    let next = stations.find((s) => s > targetScroll + 4);
    if (next === undefined) next = MAX_SCROLL;
    targetScroll = clampScroll(next);
  } else if (e.key === "ArrowUp" || e.key === "PageUp") {
    e.preventDefault();
    const stations = getStations().slice().reverse();
    let prev = stations.find((s) => s < targetScroll - 4);
    if (prev === undefined) prev = 0;
    targetScroll = clampScroll(prev);
  }
});

function updateLaneLayout() {
  if (!laneMeshes.length) return;
  const aspect = innerWidth / Math.max(1, innerHeight);
  const visHAtFocus = 2 * Math.tan(THREE.MathUtils.degToRad(FOV * 0.5)) * 90;
  const visWAtFocus = visHAtFocus * aspect;
  const isCompact = innerWidth <= 860 || visWAtFocus < 54;
  // Scale 46x34.5 card to fit ~86% of visible width on mobile phones
  const cardScale = isCompact ? Math.min(1, (visWAtFocus * 0.86) / 46) : 1;
  const spreadX = isCompact ? 0.08 : 1;
  const spreadY = isCompact ? 0.28 : 1;

  laneMeshes.forEach((m, i) => {
    const rawX = i === 0 ? 0 : Math.sin(i * 1.45) * 18;
    const rawY = i === 0 ? 1.5 : Math.cos(i * 1.15) * 8;
    m.userData.baseScale = cardScale;
    m.scale.set(cardScale, cardScale, 1);
    m.userData.baseX = rawX * spreadX;
    m.userData.baseY = isCompact ? rawY * spreadY + 2.5 : rawY;
    m.position.x = m.userData.baseX;
  });
}

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  updateLaneLayout();
}
window.addEventListener("resize", resize);
resize();

// ---------- 7. Animation Loop ----------
let lastT = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;

  // Smooth damped scroll flight + scroll-velocity FOV feel
  const damp = reduced ? 1 : 1 - Math.exp(-dt * 6.5);
  currentScroll += (targetScroll - currentScroll) * damp;
  const scrollVel = targetScroll - currentScroll;
  const targetFov = reduced
    ? FOV
    : FOV + THREE.MathUtils.clamp(Math.abs(scrollVel) * 0.035, 0, 5.5);
  currentFov += (targetFov - currentFov) * (1 - Math.exp(-dt * 7));
  if (Math.abs(camera.fov - currentFov) > 0.02) {
    camera.fov = currentFov;
    camera.updateProjectionMatrix();
  }

  const camZ = CAM_Z - currentScroll;
  const boxOffsetX =
    viewState !== "closed" && innerWidth > 860 ? (currentLang === "en" ? -20 : 20) : 0;
  camera.position.x += (pointer.x * 11 + boxOffsetX - camera.position.x) * (1 - Math.exp(-dt * 5));
  camera.position.y += (pointer.y * 7 - camera.position.y) * (1 - Math.exp(-dt * 5));
  camera.position.z = camZ;
  camera.lookAt(boxOffsetX * 0.45, 0, camZ - 140);
  if (!reduced) {
    const bankTarget = -pointer.x * 0.018 + THREE.MathUtils.clamp(scrollVel * 0.00018, -0.022, 0.022);
    camera.rotation.z += (bankTarget - camera.rotation.z) * (1 - Math.exp(-dt * 5));
  }

  // Portrait breakup factor & tunnel progress toward the 3D core
  const scrollMix = THREE.MathUtils.clamp((currentScroll - 14) / 110, 0, 1);
  const progress = THREE.MathUtils.clamp(currentScroll / MAX_SCROLL, 0, 1);
  const expand = 1 + progress * progress * 1.55;
  if (cloudMat) {
    cloudMat.uniforms.uMix.value = scrollMix;
    cloudMat.uniforms.uProgress.value = progress;
    cloudMat.uniforms.uSoft.value +=
      ((viewState !== "closed" ? 1 : 0) - cloudMat.uniforms.uSoft.value) * (1 - Math.exp(-dt * 6));
  }
  if (cloudMesh) cloudMesh.visible = scrollMix > 0.01;
  if (portraitMat && portraitPlane) {
    portraitMat.uniforms.uMix.value = scrollMix;
    portraitMat.uniforms.uSoft.value = cloudMat ? cloudMat.uniforms.uSoft.value : 0;
    portraitPlane.visible = scrollMix < 0.45;
    // Gentle 3D tilt relief on the portrait following pointer
    portraitPlane.rotation.y += (pointer.x * 0.14 * (1 - scrollMix) - portraitPlane.rotation.y) * (1 - Math.exp(-dt * 5));
    portraitPlane.rotation.x += (-pointer.y * 0.08 * (1 - scrollMix) - portraitPlane.rotation.x) * (1 - Math.exp(-dt * 5));
    if (portraitRim && portraitRimMat) {
      portraitRimMat.uniforms.uMix.value = scrollMix;
      portraitRim.visible = scrollMix < 0.45;
      portraitRim.position.x = -pointer.x * 5.5;
      portraitRim.position.y = portraitPlane.position.y + pointer.y * 3.0;
      portraitRim.rotation.y = portraitPlane.rotation.y * 1.1;
      portraitRim.rotation.x = portraitPlane.rotation.x * 1.1;
    }
    if (portraitHalo) {
      const haloFade = 1 - THREE.MathUtils.smoothstep(scrollMix, 0.02, 0.42);
      const soft = cloudMat ? cloudMat.uniforms.uSoft.value : 0;
      portraitHalo.visible = haloFade > 0.01;
      portraitHalo.rotation.z = now * 0.00018;
      portraitHalo.rotation.y = portraitPlane.rotation.y * 0.65;
      portraitHalo.rotation.x = portraitPlane.rotation.x * 0.65;
      portraitHaloMats.forEach((h) => {
        h.mat.opacity = haloFade * h.maxOp * (1 - soft * 0.45);
      });
    }
  }
  if (networkMat && networkLines) {
    const baseOp = currentTheme === "light" ? 0.10 : 0.11;
    const soft = cloudMat ? cloudMat.uniforms.uSoft.value : 0;
    const coreFade = 1 - THREE.MathUtils.smoothstep(progress, 0.72, 1.0) * 0.65;
    networkMat.opacity = THREE.MathUtils.smoothstep(scrollMix, 0.1, 0.52) * baseOp * coreFade * (1 - soft * 0.55);
    networkLines.scale.set(expand, expand, 1);
    networkLines.visible = networkMat.opacity > 0.005;
  }
  if (coreGroup) {
    const coreVis = THREE.MathUtils.smoothstep(progress, 0.78, 0.97);
    coreGroup.visible = coreVis > 0.01;
    if (coreGroup.visible) {
      const soft = cloudMat ? cloudMat.uniforms.uSoft.value : 0;
      const pulse = 1 + Math.sin(now * 0.002) * 0.05;
      coreGroup.scale.setScalar(pulse * (0.8 + coreVis * 0.2));
      coreMats.forEach((c) => {
        c.mat.opacity = coreVis * c.maxOp * (1 - soft * 0.45);
      });
      if (coreInner) coreInner.rotation.y = now * 0.00045;
      if (coreShell) {
        coreShell.rotation.y = -now * 0.00035;
        coreShell.rotation.x = now * 0.0002;
      }
      if (coreRing1) coreRing1.rotation.z = now * 0.0005;
      if (coreRing2) coreRing2.rotation.z = -now * 0.0004;
      if (coreRing3) coreRing3.rotation.y = now * 0.00032;
      coreSats.forEach((s, idx) => {
        s.rotation.y = now * 0.001 + idx;
        s.position.y += Math.sin(now * 0.002 + idx * 1.1) * 0.015;
      });
      coreLight.intensity = 2.0 * coreVis * (1 - soft * 0.4);
    } else {
      coreLight.intensity = 0;
    }
  }

  // Animate architectural Blender tunnel portal gates
  if (tunnelGates.length) {
    const soft = cloudMat ? cloudMat.uniforms.uSoft.value : 0;
    tunnelGates.forEach((g) => {
      const d = camZ - g.baseZ;
      const distFade =
        THREE.MathUtils.smoothstep(d, 18, 95) *
        (1 - THREE.MathUtils.smoothstep(d, 380, 620));
      const gateOp = distFade * THREE.MathUtils.smoothstep(scrollMix, 0.06, 0.45) * (1 - soft * 0.55);
      g.group.visible = gateOp > 0.01;
      if (g.group.visible) {
        g.group.rotation.z = g.baseRotZ + now * g.speed;
        const gateScale = 1 + (expand - 1) * 0.28;
        g.group.scale.setScalar(gateScale);
        g.mats.forEach((m) => {
          m.mat.opacity = gateOp * m.maxOp;
        });
      }
    });
  }

  // Gently drift volumetric depth dust particles
  if (dustPoints && dustMat) {
    const soft = cloudMat ? cloudMat.uniforms.uSoft.value : 0;
    const baseDustOp = currentTheme === "light" ? 0.34 : 0.52;
    dustMat.opacity = baseDustOp * (0.35 + scrollMix * 0.65) * (1 - soft * 0.5);
    dustPoints.rotation.z = now * 0.000045;
    if (!reduced) {
      const posAttr = dustPoints.geometry.getAttribute("position");
      const arr = posAttr.array;
      const dz = dt * 10;
      const span = dustBounds.zMax - dustBounds.zMin;
      for (let i = 2; i < arr.length; i += 3) {
        arr[i] += dz;
        if (arr[i] > dustBounds.zMax) arr[i] -= span;
      }
      posAttr.needsUpdate = true;
    }
  }

  // Toggle body states matching Vadim's CSS hooks
  document.body.classList.toggle("away", currentScroll > 36);
  document.body.classList.toggle("far", currentScroll > 105);

  // Gentle parallax tilt on rest
  fieldGroup.rotation.y += (pointer.x * 0.04 * (1 - scrollMix) - fieldGroup.rotation.y) * (1 - Math.exp(-dt * 4));
  fieldGroup.rotation.x += (-pointer.y * 0.03 * (1 - scrollMix) - fieldGroup.rotation.x) * (1 - Math.exp(-dt * 4));

  // Find closest lane card in front of camera
  let bestIdx = 0;
  let bestDist = Infinity;
  laneMeshes.forEach((m, i) => {
    const d = camZ - m.position.z;
    // Hover lift & forward pop
    const isHov = hoveredWork && hoveredWork.index === i ? 1 : 0;
    m.userData.hoverBoost = (m.userData.hoverBoost || 0) + (isHov - (m.userData.hoverBoost || 0)) * (1 - Math.exp(-dt * 9));
    const hb = m.userData.hoverBoost;
    const bs = m.userData.baseScale || 1;
    m.scale.set(bs * (1 + hb * 0.055), bs * (1 + hb * 0.055), 1 + hb * 0.06);
    // gentle 3D floating motion + tilt showing real slab thickness
    m.position.y = m.userData.baseY + Math.sin(now * 0.001 + i) * 0.9;
    m.position.z = m.userData.baseZ + hb * 4.5;
    m.rotation.y = Math.sin(now * 0.0007 + i * 1.3) * 0.16 + pointer.x * 0.12;
    m.rotation.x = Math.cos(now * 0.0006 + i * 0.9) * 0.06 - pointer.y * 0.07;
    m.rotation.z = Math.sin(now * 0.0005 + i) * 0.02;
    // softly fade cards very close or behind
    const vis =
      THREE.MathUtils.smoothstep(d, 10, 42) *
      (1 - THREE.MathUtils.smoothstep(d, 360, 560));
    const op = vis * THREE.MathUtils.smoothstep(scrollMix, 0.05, 0.55);
    if (m.userData && m.userData.faceMat) {
      m.userData.faceMat.opacity = op;
      if (m.userData.frameMats) {
        m.userData.frameMats.forEach((fm) => {
          fm.mat.opacity = op * fm.maxOp;
          if (fm.isAccent && fm.mat.emissiveIntensity !== undefined) {
            fm.mat.emissiveIntensity = 1.6 + hb * 1.4;
          }
        });
      }
    } else if (Array.isArray(m.material)) {
      m.material[4].opacity = op;
      m.material[0].opacity = op * 0.92;
    } else if (m.material) {
      m.material.opacity = op;
    }
    m.visible = op > 0.01;
    if (d > 14 && d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  });

  if (bestIdx !== activeIndex && laneMeta[bestIdx]) {
    activeIndex = bestIdx;
    const w = localizeWork(laneMeta[activeIndex].work, currentLang);
    $("#now-i").textContent = w.index;
    $("#now-t").textContent = w.title;
    $("#now-s").textContent = w.subtitle;
    $("#seen").textContent = `${activeIndex + 1} ${UI[currentLang].of} ${WORKS.length}`;
  }

  updateRailActive(currentScroll, progress, bestIdx);

  // Raycast lane cards & interactive AI Core on hover while flying
  if (currentScroll > 65 && viewState === "closed" && innerWidth > 640) {
    if ((pointerDirty || Math.abs(scrollVel) > 0.2) && (now - lastRaycastT > 50)) {
      pointerDirty = false;
      lastRaycastT = now;
    raycaster.setFromCamera(mouseNDC, camera);
    const hits = raycaster.intersectObjects(
      laneMeshes.filter((m) => m.visible),
      true
    );
    if (hits.length > 0 && hits[0].distance < 240 && hits[0].object.userData?.work) {
      hoveredWork = hits[0].object.userData;
      hoveredCore = false;
      canvas.classList.add("hot");
      hudEl.hidden = false;
      hudLabel.textContent = `${hoveredWork.work.index} · ${hoveredWork.work.title}`;
      hudEl.style.left = `${pointer.sx}px`;
      hudEl.style.top = `${pointer.sy}px`;
    } else if (coreGroup && coreGroup.visible) {
      const cHits = raycaster.intersectObjects([coreGroup], true);
      if (cHits.length > 0 && cHits[0].distance < 340) {
        hoveredWork = null;
        hoveredCore = true;
        canvas.classList.add("hot");
        hudEl.hidden = false;
        hudLabel.textContent = currentLang === "en" ? "CORE · Contact Me" : "النواة · تواصل معي";
        hudEl.style.left = `${pointer.sx}px`;
        hudEl.style.top = `${pointer.sy}px`;
      } else {
        hoveredWork = null;
        hoveredCore = false;
        canvas.classList.remove("hot");
        hudEl.hidden = true;
      }
    } else {
      hoveredWork = null;
      hoveredCore = false;
      canvas.classList.remove("hot");
      hudEl.hidden = true;
    }
    }
  } else {
    hoveredWork = null;
    hoveredCore = false;
    canvas.classList.remove("hot");
    hudEl.hidden = true;
  }

  renderer.render(scene, camera);
  if (!document.hidden) rafId = requestAnimationFrame(tick); else rafId = 0;
}
requestAnimationFrame(tick);

// ---------- 8. Drawer / Views / Navigation ----------
function setBoxView(v) {
  viewState = v;
  boxEl.setAttribute("data-view", v);
  const open = v !== "closed";
  document.body.classList.toggle("boxed", open);
  document.body.classList.toggle("side", open);
  if (!open) {
    hudEl.hidden = true;
    if (history.replaceState) history.replaceState(null, "", location.pathname);
  }
}

function closeBox() {
  setBoxView("closed");
}

// ---------- Animated SVG/HTML visual stages for glass drawer sub-cards ----------
function renderAnimatedVisual(work) {
  const glow = work.accent.glow;
  const imgTag = (src, alt = "") => `<img src="${src}" alt="${alt}" loading="lazy">`;

  if (work.id === "ai-sales-team") {
    const t = UI[currentLang];
    return `<div class="anim-stage anim-pipeline" style="--g:${glow}">
      <svg viewBox="0 0 380 180" aria-hidden="true">
        <defs><filter id="gp"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
        <path class="flow-line" d="M 46 90 L 106 42 L 190 42 L 274 42 L 334 90 L 274 138 L 190 138 L 106 138 Z" fill="none" stroke="${glow}" stroke-width="2" stroke-opacity="0.35"/>
        <path class="flow-pulse" d="M 46 90 L 106 42 L 190 42 L 274 42 L 334 90 L 274 138 L 190 138 L 106 138 Z" fill="none" stroke="${glow}" stroke-width="2.5" filter="url(#gp)"/>
        <circle class="hub-ring" cx="190" cy="90" r="32" fill="${glow}18" stroke="${glow}" stroke-width="1.6"/>
        <circle cx="190" cy="90" r="22" fill="#0A1E3C" stroke="${glow}" stroke-width="2"/>
        <text x="190" y="95" text-anchor="middle" fill="#fff" font-size="14" font-weight="800" font-family="Cairo,sans-serif">AI</text>
        <g class="nodes">
          <circle cx="46" cy="90" r="15" fill="#0f172a" stroke="${glow}" stroke-width="1.8"/><text x="46" y="94" text-anchor="middle" fill="#fff" font-size="11" font-family="Instrument Serif,serif">01</text>
          <circle cx="106" cy="42" r="15" fill="#0f172a" stroke="${glow}" stroke-width="1.8"/><text x="106" y="46" text-anchor="middle" fill="#fff" font-size="11" font-family="Instrument Serif,serif">02</text>
          <circle cx="274" cy="42" r="15" fill="#0f172a" stroke="${glow}" stroke-width="1.8"/><text x="274" y="46" text-anchor="middle" fill="#fff" font-size="11" font-family="Instrument Serif,serif">03</text>
          <circle cx="334" cy="90" r="15" fill="#0f172a" stroke="${glow}" stroke-width="1.8"/><text x="334" y="94" text-anchor="middle" fill="#fff" font-size="11" font-family="Instrument Serif,serif">04</text>
          <circle cx="274" cy="138" r="15" fill="#0f172a" stroke="${glow}" stroke-width="1.8"/><text x="274" y="142" text-anchor="middle" fill="#fff" font-size="11" font-family="Instrument Serif,serif">05</text>
          <circle cx="106" cy="138" r="15" fill="#0f172a" stroke="${glow}" stroke-width="1.8"/><text x="106" y="142" text-anchor="middle" fill="#fff" font-size="11" font-family="Instrument Serif,serif">06</text>
        </g>
      </svg>
      <div class="anim-badge">${t.badge6Agents}</div>
    </div>`;
  }
  if (work.id === "baytree") {
    const t = UI[currentLang];
    return `<div class="anim-stage anim-chat" style="--g:${glow}">
      <div class="chat-mock">
        <div class="bubble b-in">${t.chatIn}</div>
        <div class="bubble b-bot">${t.chatBot}</div>
        <div class="bubble b-typing"><span></span><span></span><span></span></div>
      </div>
      <div class="float-logos">
        <span class="f-logo" style="--d:0s">${imgTag("assets/logos/instagram.svg", "Instagram")}</span>
        <span class="f-logo" style="--d:.35s">${imgTag("assets/logos/whatsapp.svg", "WhatsApp")}</span>
        <span class="f-logo" style="--d:.7s">${imgTag("assets/logos/shopify.svg", "Shopify")}</span>
      </div>
    </div>`;
  }
  if (work.id === "iqs") {
    return `<div class="anim-stage anim-flow" style="--g:${glow}">
      <div class="flow-steps">
        <div class="f-step" style="--d:0s">${imgTag("assets/logos/meta.svg", "Meta")}<span>Ad Lead</span></div>
        <i class="f-arrow"></i>
        <div class="f-step" style="--d:.2s">${imgTag("assets/logos/lg-manychat.png", "ManyChat")}<span>ManyChat</span></div>
        <i class="f-arrow"></i>
        <div class="f-step" style="--d:.4s">${imgTag("assets/logos/googlesheets.svg", "Sheets")}<span>Sheets CRM</span></div>
        <i class="f-arrow"></i>
        <div class="f-step" style="--d:.6s">${imgTag("assets/logos/erp-pos.svg", "Booking")}<span>Booking</span></div>
      </div>
    </div>`;
  }
  if (work.id === "signals-qualification") {
    return `<div class="anim-stage anim-radar" style="--g:${glow}">
      <svg viewBox="0 0 180 180" class="radar-svg" aria-hidden="true">
        <circle cx="90" cy="90" r="72" fill="none" stroke="${glow}" stroke-opacity=".22"/>
        <circle cx="90" cy="90" r="48" fill="none" stroke="${glow}" stroke-opacity=".3"/>
        <circle cx="90" cy="90" r="24" fill="none" stroke="${glow}" stroke-opacity=".4"/>
        <g class="radar-sweep"><path d="M90 90 L90 18 A72 72 0 0 1 152 54 Z" fill="${glow}" fill-opacity=".22"/></g>
        <circle class="blip" cx="122" cy="64" r="4.5" fill="${glow}"/>
        <circle class="blip b2" cx="62" cy="116" r="4" fill="${glow}"/>
        <circle class="blip b3" cx="110" cy="128" r="3.5" fill="${glow}"/>
      </svg>
      <div class="qual-bars">
        <div><span>Intent</span><b style="--w:92%"></b></div>
        <div><span>Fit</span><b style="--w:78%"></b></div>
        <div><span>Urgency</span><b style="--w:64%"></b></div>
      </div>
    </div>`;
  }
  if (work.id === "first-message-replies") {
    const t = UI[currentLang];
    return `<div class="anim-stage anim-replies" style="--g:${glow}">
      <div class="rep-card" style="--d:0s"><span class="rep-dot"></span><div><b>${t.rep1T}</b><small>${t.rep1S}</small></div></div>
      <div class="rep-card ok" style="--d:.35s"><span class="rep-dot">✓</span><div><b>${t.rep2T}</b><small>${t.rep2S}</small></div></div>
      <div class="rep-card" style="--d:.7s"><span class="rep-dot">AI</span><div><b>${t.rep3T}</b><small>${t.rep3S}</small></div></div>
    </div>`;
  }
  if (work.id === "followup-pipeline") {
    return `<div class="anim-stage anim-kanban" style="--g:${glow}">
      <div class="kb-cols">
        <div class="kb-col"><span>Lead</span><i style="--d:0s"></i><i style="--d:.2s"></i></div>
        <div class="kb-col"><span>Follow-up</span><i style="--d:.4s"></i><i style="--d:.6s"></i></div>
        <div class="kb-col won"><span>Closed</span><i style="--d:.8s"></i></div>
      </div>
      <svg viewBox="0 0 260 56" class="trend-svg" aria-hidden="true">
        <path class="trend-path" d="M 6 46 Q 70 40 120 28 T 254 10" fill="none" stroke="${glow}" stroke-width="3" stroke-linecap="round"/>
      </svg>
    </div>`;
  }
  if (work.id === "b2b-experience") {
    return `<div class="anim-stage anim-portrait">
      <img class="p-hero-img" src="assets/portrait-cutout.webp" alt="${work.title}">
      <div class="p-hud-badge"><b>+10 YRS</b><span>ERP · POS · E-COM</span></div>
    </div>`;
  }
  if (work.id === "ai-tools") {
    const picks = [
      "assets/logos/openai.svg", "assets/logos/claude.svg", "assets/logos/googlegemini.svg",
      "assets/logos/fav-copilot.png", "assets/logos/n8n.svg", "assets/logos/make.svg",
    ];
    return `<div class="anim-stage anim-orbit" style="--g:${glow}">
      <div class="orbit-ring r1"></div>
      <div class="orbit-ring r2"></div>
      <div class="orbit-core">AI</div>
      <div class="orbit-logos">${picks.map((p, i) => `<span class="o-logo" style="--i:${i}">${imgTag(p)}</span>`).join("")}</div>
    </div>`;
  }
  if (work.id === "platforms") {
    const picks = [
      "assets/logos/salesforce.svg", "assets/logos/hubspot.svg", "assets/logos/lg-manychat.png",
      "assets/logos/shopify.svg", "assets/logos/whatsapp.svg", "assets/logos/zoho.svg",
      "assets/logos/googlesheets.svg", "assets/logos/vodafone.svg",
    ];
    return `<div class="anim-stage anim-wall" style="--g:${glow}">
      ${picks.map((p, i) => `<span class="w-tile" style="--d:${(i * 0.14).toFixed(2)}s">${imgTag(p)}</span>`).join("")}
    </div>`;
  }
  if (work.id === "certifications") {
    return `<div class="anim-stage anim-wall certs-wall" style="--g:${glow}">
      ${CERTS.map((c, i) => `<span class="w-tile" style="--d:${(i * 0.18).toFixed(2)}s">${imgTag(c.logo, c.name)}</span>`).join("")}
    </div>`;
  }
  if (work.id === "faq") {
    const fc = UI[currentLang].faqChips;
    return `<div class="anim-stage anim-faq" style="--g:${glow}">
      <div class="fq-card" style="--d:0s"><b>?</b><span>${fc[0]}</span></div>
      <div class="fq-card ans" style="--d:.3s"><b>✓</b><span>${fc[1]}</span></div>
      <div class="fq-card" style="--d:.6s"><b>?</b><span>${fc[2]}</span></div>
      <div class="fq-card ans" style="--d:.9s"><b>✓</b><span>${fc[3]}</span></div>
    </div>`;
  }
  if (work.id === "contact-call") {
    return `<div class="anim-stage anim-call" style="--g:${glow}">
      <div class="call-wrap">
        <span class="sonar"></span>
        <span class="sonar s2"></span>
        <svg viewBox="0 0 120 120" class="timer-svg" aria-hidden="true">
          <circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="6"/>
          <circle class="timer-arc" cx="60" cy="60" r="48" fill="none" stroke="${glow}" stroke-width="6" stroke-linecap="round"/>
        </svg>
        <div class="timer-txt"><b>15</b><span>${UI[currentLang].timerMin}</span></div>
      </div>
      <div class="float-logos">
        <span class="f-logo" style="--d:0s">${imgTag("assets/logos/whatsapp.svg", "WhatsApp")}</span>
        <span class="f-logo" style="--d:.4s">${imgTag("assets/logos/linkedin.svg", "LinkedIn")}</span>
      </div>
    </div>`;
  }
  return workCardDataUrls[work.id] ? `<img src="${workCardDataUrls[work.id]}" alt="${work.title}">` : "";
}

function openWork(rawWork, fly = true) {
  const work = localizeWork(rawWork, currentLang);
  activeWorkId = work.id;
  if (fly) {
    const idx = WORKS.findIndex((w) => w.id === work.id);
    if (idx >= 0) {
      const targetZ = LANE_START_Z - idx * LANE_STEP;
      targetScroll = clampScroll(CAM_Z - targetZ - 90);
      lastFocusZ = targetScroll;
    }
  }
  $("#p-src").textContent = work.category;
  $("#p-count").textContent = work.index;
  $("#p-title").textContent = work.title;
  $("#p-desc").textContent = work.summary || "";

  const tagsEl = $("#p-tags");
  tagsEl.innerHTML = "";
  (work.tags || []).forEach((t) => {
    const li = document.createElement("li");
    li.textContent = t;
    tagsEl.appendChild(li);
  });

  const linkEl = $("#p-link");
  if (work.ctaHref) {
    linkEl.href = work.ctaHref;
    linkEl.textContent = work.ctaLabel || "احجز مكالمة";
    linkEl.hidden = false;
  } else {
    linkEl.hidden = true;
  }

  const visualEl = $("#p-visual");
  const animHtml = renderAnimatedVisual(work);
  if (animHtml) {
    visualEl.className = "p-visual anim-host";
    visualEl.innerHTML = animHtml;
    visualEl.style.display = "block";
  } else {
    visualEl.innerHTML = "";
    visualEl.style.display = "none";
  }

  const detailsEl = $("#p-details");
  detailsEl.innerHTML = "";
  if (work.built) {
    const d = document.createElement("div");
    d.className = "d-note";
    d.innerHTML = `<strong>${UI[currentLang].builtPrefix}</strong> ${work.built}`;
    detailsEl.appendChild(d);
  }
  if (work.note) {
    const d = document.createElement("div");
    d.className = "d-note";
    d.textContent = work.note;
    detailsEl.appendChild(d);
  }
  if (work.listTitle) {
    const h = document.createElement("div");
    h.className = "d-heading";
    h.textContent = work.listTitle;
    detailsEl.appendChild(h);
  }
  if (work.items && work.items.length) {
    const ul = document.createElement("ul");
    ul.className = "d-list";
    work.items.forEach((it, idx) => {
      const li = document.createElement("li");
      li.style.setProperty("--i", idx);
      li.innerHTML = `<span class="n">${it.num}</span><div>${
        it.title ? `<strong>${it.title}</strong>` : ""
      }<span class="tx">${it.desc.replace(/(\+\d[\d\s-]+)/g, '<bdi dir="ltr">$1</bdi>')}</span></div>`;
      ul.appendChild(li);
    });
    detailsEl.appendChild(ul);
  }
  if (work.gridItems && work.gridItems.length) {
    const ul = document.createElement("ul");
    ul.className = "d-grid";
    work.gridItems.forEach((g, idx) => {
      const li = document.createElement("li");
      li.style.setProperty("--i", idx);
      li.innerHTML = `${
        g.logo
          ? `<span class="g-ico"><img src="${g.logo}" alt="${g.name}" loading="lazy"></span>`
          : ""
      }<div class="g-txt"><strong>${g.name}</strong><span>${g.sub || ""}</span></div>`;
      ul.appendChild(li);
    });
    detailsEl.appendChild(ul);
  }
  if (work.faqs && work.faqs.length) {
    const wrap = document.createElement("div");
    wrap.className = "d-faqs";
    work.faqs.forEach((f, idx) => {
      const card = document.createElement("div");
      card.className = "d-faq";
      card.style.setProperty("--i", idx);
      card.innerHTML = `<h4>${f.q}</h4><p>${f.a}</p>`;
      wrap.appendChild(card);
    });
    detailsEl.appendChild(wrap);
  }

  $("#p-scroll").scrollTop = 0;
  setBoxView("project");
  if (history.replaceState) {
    history.replaceState(null, "", `?work=${encodeURIComponent(work.id)}`);
  }
  // Store active link for copy
  $("#p-copy").dataset.url = `${location.origin}${location.pathname}?work=${encodeURIComponent(
    work.id
  )}`;
}

// Bespoke Affect UI / Animate UI vector thumbnails (replaces inconsistent 3D clay & raw index text)
const WORK_THUMB_SVG = {
  "ai-sales-team": `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="5" rx="1.5"/><rect x="2" y="16" width="6" height="5" rx="1.5"/><rect x="16" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v4m0 0-7 4m7-4 7 4"/></svg>`,
  "baytree": `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/></svg>`,
  "iqs": `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>`,
  "ai-tools": `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><circle cx="12" cy="12" r="2"/></svg>`,
  "platforms": `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/></svg>`,
  "certifications": `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  "faq": `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 1 1 3.9 2.3c-.9.5-1.4 1.1-1.4 2.1"/><path d="M12 17h.01"/></svg>`,
  "default": `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3z"/><path d="M12 12 21 7.5M12 12v9M12 12 3 7.5"/></svg>`,
};

// Populate Selected & About lists (re-called when language switches)
function renderLists() {
  const selList = $("#sel-list");
  selList.innerHTML = "";
  WORKS.filter((w) => w.selected).forEach((rawW) => {
    const w = localizeWork(rawW, currentLang);
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sel-item";
    const isPortrait = rawW.id === "b2b-experience" && Boolean(w.image);
    const thumbStyle = isPortrait
      ? `background:linear-gradient(135deg,${w.accent.bg1},${w.accent.bg2});`
      : `background:linear-gradient(145deg,${w.accent.bg1}cc,${w.accent.bg2}dd);color:${w.accent.glow};`;
    const thumbContent = isPortrait
      ? `<img src="${w.image}" alt="" loading="lazy">`
      : (WORK_THUMB_SVG[rawW.id] || WORK_THUMB_SVG.default);
    btn.innerHTML = `
      <span class="thumb ${isPortrait ? "thumb-photo" : "thumb-icon"}" style="${thumbStyle}">${thumbContent}</span>
      <span class="meta">
        <span class="t">${w.title}</span>
        <span class="k">${w.subtitle}</span>
      </span>
      <span class="n">${w.index}</span>
    `;
    btn.addEventListener("click", () => openWork(rawW, true));
    li.appendChild(btn);
    selList.appendChild(li);
  });

  const expList = $("#about-exp");
  expList.innerHTML = "";
  const facts = currentLang === "en" ? ABOUT_EN.facts : ABOUT.facts;
  facts.forEach((f) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="n">${f.num}</span><span>${f.text}</span>`;
    expList.appendChild(li);
  });
}

function applyTheme(theme, persist = false) {
  currentTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = currentTheme;
  if (persist) { try { localStorage.setItem("islam_theme", currentTheme); } catch {} }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", currentTheme === "light" ? "#f5f4f0" : "#0a0a0b");
  const logo = $("#site-logo");
  const logoSrc = logo ? logo.previousElementSibling : null;
  const ldImg = $(".ld-mark img");
  const ldSrc = ldImg ? ldImg.previousElementSibling : null;
  const png = currentTheme === "light" ? "assets/logo-navy.png" : "assets/logo-cream.png";
  const webp = currentTheme === "light" ? "assets/logo-navy.webp" : "assets/logo-cream.webp";
  if (logo) logo.src = png;
  if (logoSrc && logoSrc.tagName === "SOURCE") logoSrc.srcset = webp;
  if (ldImg) ldImg.src = png;
  if (ldSrc && ldSrc.tagName === "SOURCE") ldSrc.srcset = webp;
  const iconSvg = currentTheme === "light"
    ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`
    : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
  const title = currentTheme === "light" ? UI[currentLang].themeDarkTitle : UI[currentLang].themeLightTitle;
  ["#theme-toggle", "#theme-toggle-m"].forEach((s) => {
    const b = $(s);
    if (b) { b.innerHTML = iconSvg; b.title = title; }
  });
  // Live-rebuild floating 3D icon atlas so light mode immediately shows white-backed cards
  if (cloudMat && Object.keys(savedLogos).length && lastAtlasTheme !== currentTheme) {
    lastAtlasTheme = currentTheme;
    const oldAtlas = cloudMat.uniforms.uAtlas.value;
    cloudMat.uniforms.uAtlas.value = buildAtlas(savedLogos, currentTheme);
    cloudMat.needsUpdate = true;
    if (oldAtlas && oldAtlas.dispose) oldAtlas.dispose();
  }
  const accentHex = currentTheme === "light" ? 0x087f94 : 0x2fd4e4;
  updateStudioEnv(currentTheme === "light");
  hemiLight.intensity = currentTheme === "light" ? 1.45 : 1.1;
  hemiLight.groundColor.setHex(currentTheme === "light" ? 0xdde6ee : 0x162233);
  rimLight.color.setHex(accentHex);
  coreLight.color.setHex(accentHex);
  if (dustMat) {
    dustMat.color.setHex(currentTheme === "light" ? 0x087f94 : 0x7ef2ff);
    dustMat.blending = currentTheme === "light" ? THREE.NormalBlending : THREE.AdditiveBlending;
    dustMat.needsUpdate = true;
  }
  if (tunnelGates.length) {
    tunnelGates.forEach((g) => {
      g.mats.forEach((m) => {
        if (m.isAccent) {
          m.mat.color.setHex(accentHex);
          if (m.mat.emissive) m.mat.emissive.setHex(accentHex);
        }
      });
    });
  }
  if (networkMat) {
    networkMat.color.setHex(accentHex);
  }
  if (portraitRimMat) {
    portraitRimMat.uniforms.uColor.value.setHex(accentHex);
  }
  if (portraitHaloMats.length) {
    portraitHaloMats.forEach((h) => {
      if (h.isAccent) {
        h.mat.color.setHex(accentHex);
        if (h.mat.emissive) h.mat.emissive.setHex(accentHex);
      }
    });
  }
  if (coreMats.length) {
    coreMats.forEach((c) => {
      if (c.isAccent) {
        c.mat.color.setHex(accentHex);
        if (c.mat.emissive) c.mat.emissive.setHex(accentHex);
      }
    });
  }
}

function applyLang(lang, redrawCards = true, persist = false) {
  currentLang = lang === "en" ? "en" : "ar";
  if (persist) { try { localStorage.setItem("islam_lang", currentLang); } catch {} }
  const t = UI[currentLang];
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === "en" ? "ltr" : "rtl";
  document.title = t.pageTitle;

  const setText = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
  setText("#bigname", t.name);
  setText(".hero .lead", t.heroLead);
  setText("#start span", t.explore);
  setText("#back span", t.backToPortrait);
  $("#back")?.setAttribute("aria-label", t.backToPortrait);
  $("#back")?.setAttribute("title", t.backToPortrait);
  setText("#selected-open", t.navSelected);
  setText("#work-open", t.navWork);
  setText("#about-open", t.navAbout);
  setText("#contact-open", t.navContact);
  setText("#menu-btn span", t.menuBtn);
  setText(".topbar .col:nth-of-type(1) .k", t.kCurrent);
  setText(".topbar .col:nth-of-type(1) .v", t.vCurrent);
  setText(".topbar .col-place .k", t.kLocation);
  const placeV = $(".topbar .col-place .v");
  if (placeV) placeV.innerHTML = `${t.vLocation} (<time id="clock" class="clock"></time>)`;
  setText(".topbar .col-nav .k", t.kNav);
  const navA = $(".topbar .col-nav a[href='cv/']");
  if (navA) navA.textContent = t.navCV;
  setText(".social .k", t.kElsewhere);
  const mBtns = document.querySelectorAll(".mnav-links button[data-go]");
  mBtns.forEach((b) => {
    const g = b.dataset.go;
    if (g === "selected") b.textContent = t.navSelected;
    if (g === "work") b.textContent = t.navWork;
    if (g === "about") b.textContent = t.navAbout;
    if (g === "contact") b.textContent = t.navContact;
  });
  setText(".mnav-links a", t.navCVFull);
  setText(".mnav-lead", t.heroLead);
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    if (t[k]) el.textContent = t[k];
  });
  updateClock();

  // Drawer common labels
  setText("#copy-toast", t.copied);
  setText("#p-copy span", t.copyLink);
  document.querySelectorAll("[data-close] span, [data-about-close] span").forEach((s) => (s.textContent = t.close));
  setText(".v-project .p-cta-k", t.ctaK);
  setText(".v-project .p-cta-t", t.ctaT);
  setText(".v-project .p-cta-btn", t.ctaBtn);
  setText(".v-project .p-cta-alt", t.whatsapp);
  setText(".v-selected .src", t.selSrc);
  setText("#selected-title", t.selTitle);
  setText(".v-selected .body", t.selBody);
  const sf = $(".sel-foot");
  if (sf) sf.innerHTML = `${t.selOr} <button type="button" class="sel-all" id="sel-all">${t.selAll}</button>${t.selEnd}`;
  $("#sel-all")?.addEventListener("click", () => {
    closeBox();
    targetScroll = clampScroll(CAM_Z - LANE_START_Z - 90);
  });
  setText(".v-about .src", t.aboutSrc);
  setText("#about-title", t.aboutTitle);
  setText(".v-about .body", t.aboutBody);
  setText(".v-about .p-cta-k", t.aboutCtaK);
  setText(".v-about .p-cta-t", t.aboutCtaT);
  setText(".v-about .p-cta-btn", t.ctaBtn);
  setText(".v-about .p-cta-alt", t.navCVFull);
  const factLabels = document.querySelectorAll(".v-about .facts .label");
  if (factLabels[0]) factLabels[0].textContent = t.aboutSelLabel;
  if (factLabels[1]) factLabels[1].textContent = t.aboutToolsLabel;
  if (factLabels[2]) factLabels[2].textContent = t.aboutDirectLabel;
  if (factLabels[3]) factLabels[3].textContent = t.aboutMoreLabel;
  setText('.v-about [data-work="ai-tools"]', t.aboutAiToolsBtn);
  setText('.v-about [data-work="platforms"]', t.aboutPlatformsBtn);
  setText('.v-about [data-work="certifications"]', t.aboutCertsBtn);
  setText(".v-about [data-contact]", t.aboutBookBtn);

  // Contact form labels
  setText(".v-contact .src", t.contactSrc);
  setText("#c-title", t.contactTitle);
  setText("#cform .c-sub", t.contactSub);
  const nameIn = $('#cform [name="name"]');
  const contactIn = $('#cform [name="contact"]');
  const companyIn = $('#cform [name="company"]');
  const msgIn = $('#cform [name="message"]');
  if (nameIn) { nameIn.placeholder = t.fNamePh; nameIn.previousElementSibling.textContent = t.fName; }
  if (contactIn) { contactIn.placeholder = t.fContactPh; contactIn.previousElementSibling.textContent = t.fContact; }
  if (companyIn) { companyIn.placeholder = t.fCompanyPh; companyIn.previousElementSibling.textContent = t.fCompany; }
  if (msgIn) { msgIn.placeholder = t.fMsgPh; msgIn.previousElementSibling.textContent = t.fMsg; }
  const legendEl = $("#cform fieldset legend");
  if (legendEl) legendEl.innerHTML = `${t.fNeed} <span class="chips-hint">${t.fNeedHint || ""}</span>`;
  document.querySelectorAll("#cform .chip").forEach((chip, i) => {
    if (!chip.dataset.optIdx) chip.dataset.optIdx = String(i);
    const oi = Number(chip.dataset.optIdx);
    const sp = chip.querySelector("span");
    const inp = chip.querySelector("input");
    if (sp && t.fNeedOpts[oi]) sp.textContent = t.fNeedOpts[oi];
    if (inp && t.fNeedOpts[oi]) inp.value = t.fNeedOpts[oi];
  });
  setText("#cform .c-send", t.fSubmit);
  const doneH2 = $("#c-done h2");
  if (doneH2) doneH2.innerHTML = `${t.doneThanks}<span id="c-name">${$("#c-name")?.textContent || ""}</span>.`;
  setText("#c-done .c-sub", t.doneBody);
  setText("#c-wa-link", t.doneOpenWa);
  setText("#c-done .p-cta-alt", t.doneBack);

  ["#lang-toggle", "#lang-toggle-m"].forEach((s) => {
    const b = $(s);
    if (b) { b.textContent = t.langToggleLabel; b.title = t.langToggleTitle; }
  });

  renderLists();
  buildFlightRail();

  // Update active flybar
  if (laneMeta[activeIndex]) {
    const cw = localizeWork(laneMeta[activeIndex].work, currentLang);
    $("#now-i").textContent = cw.index;
    $("#now-t").textContent = cw.title;
    $("#now-s").textContent = cw.subtitle;
    $("#seen").textContent = `${activeIndex + 1} ${t.of} ${WORKS.length}`;
  }

  // Redraw 3D lane card textures cleanly in the new language
  if (redrawCards && laneMeshes.length) {
    laneMeshes.forEach((m, i) => {
      const lw = localizeWork(WORKS[i], currentLang);
      const faceMat = m.userData?.faceMat || (Array.isArray(m.material) ? m.material[4] : m.material);
      if (!faceMat) return;
      const oldMap = faceMat.map;
      faceMat.map = drawWorkCardTexture(lw, savedLogos);
      faceMat.needsUpdate = true;
      if (oldMap && oldMap.dispose) oldMap.dispose();
    });
  }

  // Refresh open project drawer if open
  if (viewState === "project" && activeWorkId) {
    const raw = WORKS.find((w) => w.id === activeWorkId);
    if (raw) openWork(raw, false);
  }
  const _title = currentTheme === "light" ? UI[currentLang].themeDarkTitle : UI[currentLang].themeLightTitle;
  ["#theme-toggle", "#theme-toggle-m"].forEach((s) => { const b = $(s); if (b) b.title = _title; });
}

// ---------- Quick-Jump 3D Flight Rail ----------
function buildFlightRail() {
  const rail = $("#flight-rail");
  if (!rail) return;
  rail.innerHTML = "";
  const isEn = currentLang === "en";

  const addDot = (label, target, isSpecial = false) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rail-dot" + (isSpecial ? " rail-special" : "");
    btn.setAttribute("aria-label", label);
    btn.title = label;
    btn.innerHTML = `<span class="rail-tip">${label}</span><i></i>`;
    btn.addEventListener("click", () => {
      closeBox();
      targetScroll = clampScroll(target);
    });
    rail.appendChild(btn);
  };

  addDot(isEn ? "00 · Portrait" : "00 · البورتريه", 0, true);
  WORKS.forEach((rawWork, i) => {
    const lw = localizeWork(rawWork, currentLang);
    const zTarget = CAM_Z - (LANE_START_Z - i * LANE_STEP) - 90;
    addDot(`${lw.index} · ${lw.title}`, zTarget);
  });
  addDot(isEn ? "✦ · Core" : "✦ · النواة", MAX_SCROLL, true);
  activeRailIdx = -1;
}

function updateRailActive(scroll, progress, cardIdx) {
  const rail = $("#flight-rail");
  if (!rail || !rail.children.length) return;
  let idx = 0;
  if (scroll < 65) idx = 0;
  else if (progress > 0.94) idx = WORKS.length + 1;
  else idx = Math.min(WORKS.length, Math.max(1, cardIdx + 1));
  if (idx === activeRailIdx) return;
  activeRailIdx = idx;
  Array.from(rail.children).forEach((el, i) => {
    el.classList.toggle("active", i === idx);
  });
}

["#lang-toggle", "#lang-toggle-m"].forEach((s) =>
  $(s)?.addEventListener("click", () => applyLang(currentLang === "ar" ? "en" : "ar", true, true))
);
["#theme-toggle", "#theme-toggle-m"].forEach((s) =>
  $(s)?.addEventListener("click", () => applyTheme(currentTheme === "dark" ? "light" : "dark", true))
);

window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
  if (!localStorage.getItem("islam_theme")) applyTheme(e.matches ? "light" : "dark", false);
});

applyTheme(currentTheme, false);
applyLang(currentLang, false, false);

// Wire nav controls
$("#home").addEventListener("click", (e) => {
  e.preventDefault();
  targetScroll = 0;
  closeBox();
});
$("#start").addEventListener("click", () => {
  targetScroll = clampScroll(CAM_Z - LANE_START_Z - 90);
});
$("#back").addEventListener("click", () => {
  targetScroll = 0;
  closeBox();
});
$("#now").addEventListener("click", () => {
  if (laneMeta[activeIndex]) openWork(laneMeta[activeIndex].work, false);
});

$("#selected-open").addEventListener("click", () => setBoxView("selected"));
$("#work-open").addEventListener("click", () => {
  closeBox();
  targetScroll = clampScroll(CAM_Z - LANE_START_Z - 90);
});
$("#about-open").addEventListener("click", () => setBoxView("about"));
$("#contact-open").addEventListener("click", () => setBoxView("contact"));
$("#sel-all")?.addEventListener("click", () => {
  closeBox();
  targetScroll = clampScroll(CAM_Z - LANE_START_Z - 90);
});

document.querySelectorAll("[data-close], [data-about-close]").forEach((btn) =>
  btn.addEventListener("click", closeBox)
);
document.querySelectorAll(".col-go").forEach((el) =>
  el.addEventListener("click", () => setBoxView(el.dataset.go || "about"))
);
document.querySelectorAll("[data-contact]").forEach((el) =>
  el.addEventListener("click", (e) => {
    e.preventDefault();
    setBoxView("contact");
  })
);
document.querySelectorAll(".go-work[data-work]").forEach((el) =>
  el.addEventListener("click", () => {
    const w = WORKS.find((x) => x.id === el.dataset.work);
    if (w) openWork(w, true);
  })
);

// Copy link button + toast
$("#p-copy").addEventListener("click", async () => {
  const url = $("#p-copy").dataset.url || location.href;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  $("#p-copy").classList.add("done");
  toastEl.classList.add("on");
  setTimeout(() => {
    $("#p-copy").classList.remove("done");
    toastEl.classList.remove("on");
  }, 1800);
});

// Mobile menu
function setMenu(open) {
  menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  mnav.hidden = !open;
  requestAnimationFrame(() => mnav.classList.toggle("open", open));
}
menuBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  setMenu(mnav.hidden);
});
mnav.querySelectorAll("button[data-go]").forEach((b) =>
  b.addEventListener("click", () => {
    const target = b.dataset.go;
    setMenu(false);
    if (target === "work") {
      closeBox();
      targetScroll = clampScroll(CAM_Z - LANE_START_Z - 90);
    } else {
      setBoxView(target);
    }
  })
);
document.addEventListener("click", (e) => {
  if (!mnav.hidden && !e.target.closest("#mnav") && !e.target.closest("#menu-btn")) {
    setMenu(false);
  }
});

// Contact form -> WhatsApp prefilled message
const cform = $("#cform");
const cErr = $("#c-err");
const cDone = $("#c-done");
cform.addEventListener("submit", (e) => {
  e.preventDefault();
  cform.classList.add("tried");
  if (!cform.checkValidity()) {
    cErr.textContent = UI[currentLang].fErr;
    return;
  }
  cErr.textContent = "";
  const fd = new FormData(cform);
  const name = (fd.get("name") || "").toString().trim();
  const contact = (fd.get("contact") || "").toString().trim();
  const company = (fd.get("company") || "").toString().trim();
  const needs = fd.getAll("need").join(currentLang === "en" ? ", " : "، ");
  const message = (fd.get("message") || "").toString().trim();
  const estSummary = window.__islamEstSummary || "";
  const tWa = UI[currentLang];

  const text = [
    `${tWa.waIntro} ${name}.`,
    company ? `${tWa.waCompany}: ${company}` : "",
    contact ? `${tWa.waContact}: ${contact}` : "",
    needs ? `${tWa.waNeeds}: ${needs}` : "",
    estSummary ? `${tWa.waEst}: ${estSummary}` : "",
    `${tWa.waDetails}: ${message}`,
  ]
    .filter(Boolean)
    .join("\n");

  const waUrl = `${PROFILE.whatsappBase}?text=${encodeURIComponent(text)}`;
  $("#c-name").textContent = name ? ` ${name}` : "";
  $("#c-wa-link").href = waUrl;
  cform.hidden = true;
  cDone.hidden = false;
  window.open(waUrl, "_blank", "noopener");
});

// Deep links (?work=baytree, ?open=about, ?open=contact, ?open=selected)
function applyInitialQuery() {
  const params = new URLSearchParams(location.search);
  const workId = params.get("work");
  const openView = params.get("open");
  if (workId) {
    const found = WORKS.find((w) => w.id === workId);
    if (found) openWork(found, true);
  } else if (openView && ["selected", "about", "contact"].includes(openView)) {
    setBoxView(openView);
  }
}

// Safety net: never leave the loader stuck on slow networks or edge errors
setTimeout(() => loaderEl.classList.add("done"), 5000);

document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(rafId); rafId = 0; } else if (!rafId) { lastT = performance.now(); rafId = requestAnimationFrame(tick); } });

// ---------- Motion & Micro-Interaction Engine ----------
// (NumberFlow · React Bits Spotlight/Magnetic · Magic UI Blur-Fade · Motion WAAPI · dnd-kit Rail Scrub)

function renderNumberFlow(el, valueStr) {
  if (!el) return;
  const s = String(valueStr ?? "");
  if (reduced) {
    el.textContent = s;
    return;
  }
  const prev = el.dataset.nfVal || "";
  if (prev === s && el.firstElementChild?.classList.contains("nf-wrap")) return;
  el.dataset.nfVal = s;

  let wrap = el.firstElementChild;
  if (!wrap || !wrap.classList.contains("nf-wrap") || wrap.childNodes.length !== s.length) {
    wrap = document.createElement("span");
    wrap.className = "nf-wrap";
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch >= "0" && ch <= "9") {
        const dWrap = document.createElement("span");
        dWrap.className = "nf-digit";
        const col = document.createElement("span");
        col.className = "nf-col";
        for (let n = 0; n <= 9; n++) {
          const sp = document.createElement("span");
          sp.textContent = String(n);
          col.appendChild(sp);
        }
        col.style.transform = `translateY(-${Number(ch) * 10}%)`;
        dWrap.appendChild(col);
        wrap.appendChild(dWrap);
      } else {
        const sep = document.createElement("span");
        sep.className = "nf-sep";
        sep.textContent = ch;
        wrap.appendChild(sep);
      }
    }
    el.textContent = "";
    el.appendChild(wrap);
    return;
  }

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const node = wrap.childNodes[i];
    if (ch >= "0" && ch <= "9" && node.classList?.contains("nf-digit")) {
      const col = node.firstElementChild;
      if (col) col.style.transform = `translateY(-${Number(ch) * 10}%)`;
    } else if (node.classList?.contains("nf-sep")) {
      node.textContent = ch;
    }
  }
}

// Hook NumberFlow + WAAPI caption swap onto #now-i, #now-t, #now-s
(function initFlybarMotion() {
  const nowI = $("#now-i");
  const nowT = $("#now-t");
  const nowS = $("#now-s");
  if (!nowI) return;

  let lastT = nowT?.textContent || "";
  let lastS = nowS?.textContent || "";
  const mo = new MutationObserver(() => {
    const curI = nowI.dataset.nfVal ? nowI.textContent : nowI.textContent;
    if (/^\d+$/.test((curI || "").trim()) && !nowI.querySelector(".nf-wrap")) {
      renderNumberFlow(nowI, curI.trim());
    }
    if (!reduced) {
      if (nowT && nowT.textContent !== lastT) {
        lastT = nowT.textContent;
        nowT.animate(
          [
            { opacity: 0.25, transform: "translateY(4px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
        );
      }
      if (nowS && nowS.textContent !== lastS) {
        lastS = nowS.textContent;
        nowS.animate(
          [
            { opacity: 0.25, transform: "translateY(3px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 240, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
        );
      }
    }
  });
  mo.observe(nowI, { childList: true, characterData: true, subtree: true });
  if (nowT) mo.observe(nowT, { childList: true, characterData: true, subtree: true });
  if (nowS) mo.observe(nowS, { childList: true, characterData: true, subtree: true });

  // Initial rolling digit setup for #now-i
  if (/^\d+$/.test((nowI.textContent || "").trim())) {
    renderNumberFlow(nowI, nowI.textContent.trim());
  }
})();

// Magic UI: Drawer blur-fade staggered entrance when boxEl data-view changes
(function initDrawerStagger() {
  if (!boxEl || reduced) return;
  const trigger = () => {
    const viewName = boxEl.dataset.view;
    if (!viewName || viewName === "closed") return;
    const activeView = boxEl.querySelector(`.v-${viewName}`);
    if (!activeView) return;
    activeView.classList.remove("is-entering");
    const items = activeView.querySelectorAll(".p-scroll > *, .sel-list > li, .d-grid > li, .cform > *");
    items.forEach((el, idx) => {
      el.classList.add("stagger-el");
      el.style.setProperty("--stagger-i", String(Math.min(idx, 7)));
    });
    void activeView.offsetWidth;
    activeView.classList.add("is-entering");
  };
  new MutationObserver(trigger).observe(boxEl, { attributes: true, attributeFilter: ["data-view"] });
})();

// React Bits: Pointer-tracking Spotlight inside drawer + Magnetic Pull on key buttons
(function initPointerEffects() {
  if (isMobile || reduced) return;

  if (boxEl) {
    boxEl.addEventListener(
      "pointermove",
      (e) => {
        const card = e.target.closest?.(".d-grid li, .sel-list li, .p-cta");
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
      },
      { passive: true }
    );
  }

  document.querySelectorAll(".start, #back, .pill-btn").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      const dx = Math.max(-4, Math.min(4, (e.clientX - (r.left + r.width / 2)) * 0.16));
      const dy = Math.max(-4, Math.min(4, (e.clientY - (r.top + r.height / 2)) * 0.16));
      btn.style.setProperty("--mag-x", `${dx.toFixed(1)}px`);
      btn.style.setProperty("--mag-y", `${dy.toFixed(1)}px`);
    });
    btn.addEventListener("pointerleave", () => {
      btn.style.removeProperty("--mag-x");
      btn.style.removeProperty("--mag-y");
    });
  });
})();

// dnd-kit-inspired vertical pointer scrubbing on #flight-rail
(function initRailScrub() {
  const rail = $("#flight-rail");
  if (!rail) return;
  let scrubbing = false;
  let lastDot = null;

  const pickAndJump = (clientY) => {
    const dots = Array.from(rail.querySelectorAll(".rail-dot"));
    if (!dots.length) return;
    let closest = null;
    let best = Infinity;
    for (const d of dots) {
      const r = d.getBoundingClientRect();
      const dist = Math.abs(clientY - (r.top + r.height / 2));
      if (dist < best) {
        best = dist;
        closest = d;
      }
    }
    if (closest && closest !== lastDot) {
      lastDot = closest;
      closest.click();
    }
  };

  rail.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    scrubbing = true;
    lastDot = null;
    rail.classList.add("is-scrubbing");
    try { rail.setPointerCapture(e.pointerId); } catch {}
    pickAndJump(e.clientY);
  });
  rail.addEventListener("pointermove", (e) => {
    if (!scrubbing) return;
    pickAndJump(e.clientY);
  });
  const stop = (e) => {
    if (!scrubbing) return;
    scrubbing = false;
    lastDot = null;
    rail.classList.remove("is-scrubbing");
    try { rail.releasePointerCapture(e.pointerId); } catch {}
  };
  rail.addEventListener("pointerup", stop);
  rail.addEventListener("pointercancel", stop);
})();

// Gliding active indicator pill inside #flight-rail
(function initRailIndicator() {
  const rail = $("#flight-rail");
  if (!rail) return;
  let pill = rail.querySelector(".rail-indicator");
  if (!pill) {
    pill = document.createElement("span");
    pill.className = "rail-indicator";
    pill.setAttribute("aria-hidden", "true");
    rail.prepend(pill);
  }
  const sync = () => {
    const active = rail.querySelector(".rail-dot.active");
    if (!active) {
      pill.style.opacity = "0";
      return;
    }
    const y = active.offsetTop + active.offsetHeight / 2 - 5;
    pill.style.opacity = "1";
    pill.style.transform = `translateY(${y.toFixed(1)}px)`;
  };
  new MutationObserver(sync).observe(rail, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
    childList: true,
  });
  addEventListener("resize", sync, { passive: true });
  requestAnimationFrame(sync);
})();

// ---------- Round 4: Affect UI Command Palette (Ctrl+K / Cmd+K) ----------
(function initCommandPalette() {
  const backdrop = $("#cmd-palette");
  const dialog = backdrop?.querySelector(".cmd-dialog");
  const input = $("#cmd-input");
  const list = $("#cmd-list");
  const trigger = $("#cmd-open");
  if (!backdrop || !input || !list) return;

  let activeIdx = 0;
  let currentItems = [];
  let lastFocused = null;
  let closeTimer = 0;

  const getItems = (query) => {
    const q = (query || "").trim().toLowerCase();
    const isEn = currentLang === "en";
    const workItems = WORKS.map((rawW) => {
      const w = localizeWork(rawW, currentLang);
      return {
        label: w.title,
        sub: w.subtitle,
        badge: w.index,
        run: () => openWork(rawW, true),
      };
    });
    const quickItems = [
      { label: isEn ? "Selected Work" : "الأعمال المختارة", sub: isEn ? "Open curated drawer" : "افتح القائمة المختارة", badge: "VIEW", run: () => setBoxView("selected") },
      { label: isEn ? "About Me" : "مين أنا", sub: isEn ? "Experience & track record" : "الخبرة والمسار المهني", badge: "VIEW", run: () => setBoxView("about") },
      { label: isEn ? "Book 15-min Call" : "احجز مكالمة 15 دقيقة", sub: isEn ? "Direct WhatsApp contact" : "تواصل مباشر على واتساب", badge: "ACT", run: () => setBoxView("contact") },
      { label: isEn ? "Toggle Light / Dark Theme" : "تبديل الوضع الفاتح / الداكن", sub: isEn ? "Switch visual appearance" : "تغيير مظهر الموقع", badge: "UI", run: () => applyTheme(currentTheme === "light" ? "dark" : "light", true) },
      { label: isEn ? "Switch to Arabic (RTL)" : "Switch to English (LTR)", sub: isEn ? "Change interface language" : "تغيير لغة الواجهة", badge: "LANG", run: () => $("#lang-toggle")?.click() },
      { label: isEn ? "Open CV" : "السيرة الذاتية", sub: "cv/", badge: "LINK", run: () => { location.href = "cv/"; } },
    ];
    const all = [...workItems, ...quickItems];
    if (!q) return all;
    return all.filter((it) => `${it.label} ${it.sub} ${it.badge}`.toLowerCase().includes(q));
  };

  const render = () => {
    currentItems = getItems(input.value);
    activeIdx = Math.min(activeIdx, Math.max(0, currentItems.length - 1));
    list.innerHTML = "";
    currentItems.forEach((it, idx) => {
      const li = document.createElement("li");
      li.className = "cmd-item" + (idx === activeIdx ? " is-active" : "");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(idx === activeIdx));
      li.innerHTML = `<span><strong>${it.label}</strong><br><span class="cmd-item-sub">${it.sub}</span></span><span class="cmd-item-badge">${it.badge}</span>`;
      li.addEventListener("mouseenter", () => { activeIdx = idx; render(); });
      li.addEventListener("click", () => { close(); it.run(); });
      list.appendChild(li);
    });
  };

  const open = (viaPointer = false) => {
    clearTimeout(closeTimer);
    dialog?.classList.remove("is-closing");
    lastFocused = document.activeElement;
    backdrop.hidden = false;
    dialog?.classList.toggle("is-pointer-open", viaPointer && !reduced);
    input.value = "";
    input.placeholder = currentLang === "en" ? "Search works or commands..." : "ابحث في الأعمال أو الأوامر...";
    activeIdx = 0;
    render();
    requestAnimationFrame(() => input.focus());
  };

  const close = (animate = false) => {
    clearTimeout(closeTimer);
    if (animate && dialog && !reduced) {
      dialog.classList.remove("is-pointer-open");
      dialog.classList.add("is-closing");
      closeTimer = setTimeout(() => {
        backdrop.hidden = true;
        dialog.classList.remove("is-closing");
        if (lastFocused && typeof lastFocused.focus === "function") {
          try { lastFocused.focus(); } catch {}
        }
        lastFocused = null;
      }, 120);
      return;
    }
    backdrop.hidden = true;
    dialog?.classList.remove("is-pointer-open", "is-closing");
    if (lastFocused && typeof lastFocused.focus === "function") {
      try { lastFocused.focus(); } catch {}
    }
    lastFocused = null;
  };

  trigger?.addEventListener("click", () => open(true));
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(true); });
  input.addEventListener("input", () => { activeIdx = 0; render(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); activeIdx = (activeIdx + 1) % Math.max(1, currentItems.length); render(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); activeIdx = (activeIdx - 1 + Math.max(1, currentItems.length)) % Math.max(1, currentItems.length); render(); }
    else if (e.key === "Enter" && currentItems[activeIdx]) { e.preventDefault(); const fn = currentItems[activeIdx].run; close(); fn(); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") { e.preventDefault(); input.focus(); }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (backdrop.hidden) open(false); // instant keyboard open per emil-design-eng
      else close();
    } else if (e.key === "Escape" && !backdrop.hidden) {
      close();
    }
  });
})();

// ---------- Round 4: dnd-kit-style draggable priority chips in #cform ----------
(function initDraggableChips() {
  const container = document.querySelector(".chips");
  if (!container) return;
  let dragged = null;

  container.querySelectorAll(".chip").forEach((chip) => {
    chip.setAttribute("draggable", "true");
    chip.addEventListener("dragstart", () => {
      dragged = chip;
      chip.classList.add("is-dragging");
    });
    chip.addEventListener("dragend", () => {
      chip.classList.remove("is-dragging");
      container.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
      dragged = null;
    });
    chip.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (dragged && dragged !== chip) chip.classList.add("is-drag-over");
    });
    chip.addEventListener("dragleave", () => chip.classList.remove("is-drag-over"));
    chip.addEventListener("drop", (e) => {
      e.preventDefault();
      chip.classList.remove("is-drag-over");
      if (!dragged || dragged === chip) return;
      const nodes = Array.from(container.children);
      const fromIdx = nodes.indexOf(dragged);
      const toIdx = nodes.indexOf(chip);
      if (fromIdx < toIdx) container.insertBefore(dragged, chip.nextSibling);
      else container.insertBefore(dragged, chip);
      if (typeof window.__islamToast === "function") {
        window.__islamToast(currentLang === "en" ? "Priority order updated" : "تم تحديث ترتيب الأولويات");
      }
    });
  });
})();

// ---------- Round 6: #social EN/AR Localization, Hero CTA Copy & Dynamic document.title ----------
(function initRound6Polish() {
  const baseTitles = {
    ar: "إسلام المنشاوي — فريق مبيعات بالذكاء الاصطناعي",
    en: "Islam Elmenshawy — AI Sales Team",
  };
  const syncLocaleExtras = () => {
    const isEn = document.documentElement.lang === "en";
    const heroBook = $("#hero-book");
    if (heroBook) {
      heroBook.textContent = isEn ? "Book a 15-min call" : "احجز مكالمة 15 دقيقة";
    }
    const socialVal = $("#social .v");
    if (socialVal) {
      const waHref = `${PROFILE.whatsappBase}?text=${encodeURIComponent(PROFILE.whatsappText)}`;
      socialVal.innerHTML = isEn
        ? `<a href="https://linkedin.com/in/islam-elmenshawy" target="_blank" rel="noopener">LinkedIn</a>, <a href="${waHref}" target="_blank" rel="noopener">WhatsApp</a>, <a href="mailto:islam.elmenshawy@gmail.com">Email</a>, <a href="cv/">CV</a>`
        : `<a href="https://linkedin.com/in/islam-elmenshawy" target="_blank" rel="noopener">LinkedIn</a>، <a href="${waHref}" target="_blank" rel="noopener">واتساب</a>، <a href="mailto:islam.elmenshawy@gmail.com">إيميل</a>، <a href="cv/">السيرة</a>`;
    }
  };
  const syncTitle = () => {
    const isEn = document.documentElement.lang === "en";
    const base = isEn ? baseTitles.en : baseTitles.ar;
    const pTitle = $("#p-title")?.textContent?.trim();
    if (boxEl?.dataset.view === "project" && pTitle) {
      document.title = `${pTitle} — ${isEn ? "Islam Elmenshawy" : "إسلام المنشاوي"}`;
    } else {
      document.title = base;
    }
  };
  syncLocaleExtras();
  syncTitle();
  new MutationObserver(() => {
    syncLocaleExtras();
    syncTitle();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (boxEl) {
    new MutationObserver(syncTitle).observe(boxEl, { attributes: true, attributeFilter: ["data-view"] });
  }
  const pTitleEl = $("#p-title");
  if (pTitleEl) {
    new MutationObserver(syncTitle).observe(pTitleEl, { childList: true, characterData: true, subtree: true });
  }
})();

// ---------- Phase 4: 30-Second AI Sales Team Estimator ----------
(function initFitEstimator() {
  const box = $("#fit-est");
  if (!box) return;
  let channel = "wa-ig";
  let leads = "mid";

  const HOURS = {
    low: { "wa-ig": 25, b2b: 30, both: 40 },
    mid: { "wa-ig": 70, b2b: 85, both: 110 },
    high: { "wa-ig": 160, b2b: 190, both: 240 },
  };
  const LABELS = {
    ar: {
      title: "مُقدّر سريع (30 ثانية)",
      tag: "تقدير مبدئي · Sample",
      ch: { "wa-ig": "واتساب وإنستجرام", b2b: "B2B Outbound", both: "الاثنين معاً" },
      ld: { low: "< 100 طلب/شهر", mid: "100–500 طلب/شهر", high: "500+ طلب/شهر" },
      hoursLbl: "ساعة/شهر توفير متوقع",
      respLbl: "زمن الرد 24/7",
      daysVal: "5 أيام",
      daysLbl: "التسليم",
    },
    en: {
      title: "Quick Estimator (30 sec)",
      tag: "Sample estimate",
      ch: { "wa-ig": "WhatsApp & IG", b2b: "B2B Outbound", both: "Both channels" },
      ld: { low: "< 100 leads/mo", mid: "100–500 leads/mo", high: "500+ leads/mo" },
      hoursLbl: "est. hrs saved/mo",
      respLbl: "response time 24/7",
      daysVal: "5 days",
      daysLbl: "Delivery",
    },
  };

  const render = () => {
    const isEn = document.documentElement.lang === "en";
    const L = isEn ? LABELS.en : LABELS.ar;
    const hrs = HOURS[leads][channel];
    const tEl = $("#fit-est-title");
    const tagEl = $("#fit-est-tag");
    const hEl = $("#est-hours");
    const hlEl = $("#est-hours-lbl");
    const rEl = $("#est-resp-lbl");
    const dEl = $("#est-days");
    const dlEl = $("#est-days-lbl");
    if (tEl) tEl.textContent = L.title;
    if (tagEl) tagEl.textContent = L.tag;
    if (hEl) {
      if (typeof renderNumberFlow === "function") renderNumberFlow(hEl, String(hrs));
      else hEl.textContent = String(hrs);
    }
    if (hlEl) hlEl.textContent = L.hoursLbl;
    if (rEl) rEl.textContent = L.respLbl;
    if (dEl) dEl.textContent = L.daysVal;
    if (dlEl) dlEl.textContent = L.daysLbl;
    box.querySelectorAll('[data-est-group="channel"] .est-pill').forEach((b) => {
      b.textContent = L.ch[b.dataset.val];
      b.classList.toggle("active", b.dataset.val === channel);
    });
    box.querySelectorAll('[data-est-group="leads"] .est-pill').forEach((b) => {
      b.textContent = L.ld[b.dataset.val];
      b.classList.toggle("active", b.dataset.val === leads);
    });
    window.__islamEstSummary = `${L.ch[channel]} · ${L.ld[leads]} (~${hrs}h/mo)`;
  };

  box.addEventListener("click", (e) => {
    const btn = e.target.closest?.(".est-pill");
    if (!btn) return;
    const grp = btn.parentElement?.dataset.estGroup;
    if (grp === "channel") channel = btn.dataset.val;
    if (grp === "leads") leads = btn.dataset.val;
    render();
  });

  render();
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();

// ---------- Round 10: pick-ui-library — motion.dev Spring Physics & Sonner-grade Toast ----------
(function initPickUiLibraries() {
  let motionLib = null;
  if (!reduced) {
    import("https://cdn.jsdelivr.net/npm/motion@12/+esm")
      .then((m) => { motionLib = m; })
      .catch(() => { motionLib = null; });
  }

  window.__islamSpring = (el, keyframes, opts = {}) => {
    if (!el || reduced) return;
    if (motionLib && typeof motionLib.animate === "function") {
      try {
        motionLib.animate(el, keyframes, {
          type: motionLib.spring,
          stiffness: opts.stiffness || 380,
          damping: opts.damping || 32,
          mass: 0.9,
        });
        return;
      } catch {}
    }
    try {
      el.animate(
        [
          { opacity: Array.isArray(keyframes.opacity) ? keyframes.opacity[0] : 0, transform: `translateY(${Array.isArray(keyframes.y) ? keyframes.y[0] : 8}px) scale(${Array.isArray(keyframes.scale) ? keyframes.scale[0] : 0.97})` },
          { opacity: Array.isArray(keyframes.opacity) ? keyframes.opacity[1] : 1, transform: `translateY(${Array.isArray(keyframes.y) ? keyframes.y[1] : 0}px) scale(${Array.isArray(keyframes.scale) ? keyframes.scale[1] : 1})` },
        ],
        { duration: opts.duration || 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "both" }
      );
    } catch {}
  };

  let toastTimer = 0;
  window.__islamToast = (msg) => {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    window.__islamSpring(toastEl, { opacity: [0, 1], y: [12, 0], scale: [0.95, 1] }, { stiffness: 420, damping: 30 });
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2200);
  };
})();

initScene().catch((err) => {
  console.error("Failed to initialize 3D cosmos:", err);
  loaderEl.classList.add("done");
});
