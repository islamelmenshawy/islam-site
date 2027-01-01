// Lazy-loaded Three.js 3D Portrait Cosmos & Corridor Scene
import * as THREE from "three";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { WORKS, AI_TOOLS, PLATFORMS, CERTS, BRAND_TILES } from "./data.js";
import { UI } from "./i18n.js";

const LANE_START_Z = -195;
const LANE_STEP = 108;
const CAM_Z = 220;
const FOV = 38;
const CORE_Z = LANE_START_Z - (WORKS.length - 1) * LANE_STEP - 155;
const MAX_SCROLL = CAM_Z - (CORE_Z + 110);

const GRID = 6;
const TILE_PX = 256;
const LIGHT_INVERT_LOGOS = ["anthropic.svg", "notion.svg", "github.svg", "openai.svg"];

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

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
}

async function waitFonts() {
  if (!document.fonts || !document.fonts.ready) return;
  await Promise.race([
    document.fonts.ready,
    new Promise((r) => setTimeout(r, 800)),
  ]);
}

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
    ctx.fillStyle = "rgba(12,12,14,0.9)";
    roundRect(ctx, cx - 84, py + 26, 168, 254, 24);
    ctx.fill();
    ctx.strokeStyle = glow + "77";
    ctx.lineWidth = 2;
    ctx.stroke();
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
    const colsX = [cx - 98, cx - 22, cx + 54];
    colsX.forEach((kx, ci) => {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      roundRect(ctx, kx - 30, py + 44, 64, 210, 10);
      ctx.fill();
      for (let r = 0; r < (ci === 2 ? 2 : 3); r++) {
        ctx.fillStyle = ci === 2 ? glow : "rgba(255,255,255,0.2)";
        roundRect(ctx, kx - 22, py + 58 + r * 54, 48, 38, 8);
        ctx.fill();
      }
    });
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 108, py + 344);
    ctx.lineTo(cx - 32, py + 312);
    ctx.lineTo(cx + 34, py + 324);
    ctx.lineTo(cx + 106, py + 278);
    ctx.stroke();
  } else if (work.id === "b2b-experience") {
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
    const cols = 2;
    const gapX = 118;
    const gapY = 120;
    const startX = cx - gapX / 2;
    const startY = cy - gapY / 2;
    CERTS.forEach((cert, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      drawLogoTile(ctx, loadedLogos, cert.logo, startX + c * gapX, startY + r * gapY, 88);
    });
  } else if (work.id === "faq") {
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

export async function initScene3D(bridge) {
  const canvas = document.querySelector("#c");
  const hudEl = document.querySelector("#hud");
  const hudLabel = document.querySelector("#hud-label");
  if (!canvas) return null;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = matchMedia("(max-width: 860px)").matches || navigator.maxTouchPoints > 1;
  const DPR = Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 2);
  const rand = mulberry32(20261228);

  let activeLang = bridge.getLang();
  let activeTheme = bridge.getTheme();

  THREE.ColorManagement.enabled = false;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile && DPR < 1.5,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    console.warn("WebGL unavailable; keeping 2D hero portrait fallback.", err);
    return null;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(DPR);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 2500);
  camera.position.set(0, 0, CAM_Z);

  const fieldGroup = new THREE.Group();
  scene.add(fieldGroup);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let currentEnvRT = null;
  let lastEnvLight = null;
  let lastAtlasTheme = null;
  let savedLogos = {};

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

    addPanel(0xffffff, isLight ? 1.8 : 2.6, 20, 20, [0, 14, 0], [Math.PI / 2, 0, 0]);
    addPanel(0xfff5e8, isLight ? 1.6 : 2.2, 16, 12, [14, 6, 12], [0, -Math.PI * 0.75, 0]);
    addPanel(isLight ? 0x087f94 : 0x2fd4e4, isLight ? 2.0 : 3.2, 14, 14, [-14, 3, -6], [0, Math.PI * 0.5, 0]);
    addPanel(isLight ? 0xcfdbe6 : 0x162436, 0.9, 28, 28, [0, -14, 0], [-Math.PI / 2, 0, 0]);

    const rt = pmremGenerator.fromScene(envScene, 0.04);
    envScene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    return rt;
  }

  function updateStudioEnv(isLight) {
    if (currentEnvRT && lastEnvLight === isLight) return;
    const next = buildStudioEnv(isLight);
    scene.environment = next.texture;
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = next;
    lastEnvLight = isLight;
  }
  updateStudioEnv(activeTheme === "light");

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

  function buildAtlas(loadedLogos = {}, theme = activeTheme) {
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

      const brand = i < BRAND_TILES.length ? BRAND_TILES[i] : null;
      const logoImg = brand ? loadedLogos[brand.logo] : null;
      if (brand && logoImg) {
        ctx.save();
        if (isLight) {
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

  function drawWorkCardTexture(work, loadedLogos = {}, lang = activeLang) {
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

    const rg = ctx.createRadialGradient(w * 0.22, h * 0.25, 20, w * 0.22, h * 0.25, 420);
    rg.addColorStop(0, glow + "40");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 3;
    roundRect(ctx, 18, 18, w - 36, h - 36, 26);
    ctx.stroke();

    drawCardIllustration(ctx, work, loadedLogos);

    const isEn = lang === "en";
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

    ctx.direction = "ltr";
    ctx.font = "italic 400 66px 'Instrument Serif', Georgia, serif";
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(work.index, 48, 36);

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
    ctx.fillText(UI[lang].cardHint, tx, h - 78);

    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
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
      color: activeTheme === "light" ? 0x087f94 : 0x2fd4e4,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.renderOrder = -1;
    return { lines, mat };
  }

  function buildDepthDust(count, zMin, zMax) {
    const positions = new Float32Array(count * 3);
    const zSpan = zMax - zMin;
    for (let i = 0; i < count; i++) {
      const t = rand();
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
      color: activeTheme === "light" ? 0x087f94 : 0x7ef2ff,
      size: 2.8,
      sizeAttenuation: true,
      transparent: true,
      opacity: activeTheme === "light" ? 0.34 : 0.52,
      depthWrite: false,
      blending: activeTheme === "light" ? THREE.NormalBlending : THREE.AdditiveBlending,
      toneMapped: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.renderOrder = -2;
    return { pts, mat, zMin, zMax };
  }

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

  let targetScroll = 0;
  let currentScroll = 0;
  let activeIndex = 0;
  let hoveredWork = null;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let pointerDirty = false;
  let lastRaycastT = 0;
  let rafId = 0;
  let lastT = performance.now();
  let renderedLang = activeLang;

  const raycaster = new THREE.Raycaster();
  const mouseNDC = new THREE.Vector2(-9, -9);

  function clampScroll(v) {
    return Math.max(0, Math.min(MAX_SCROLL, v));
  }

  function updateLaneLayout() {
    if (!laneMeshes.length) return;
    const aspect = innerWidth / Math.max(1, innerHeight);
    const visHAtFocus = 2 * Math.tan(THREE.MathUtils.degToRad(FOV * 0.5)) * 90;
    const visWAtFocus = visHAtFocus * aspect;
    const isCompact = innerWidth <= 860 || visWAtFocus < 54;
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

  function setTheme(theme) {
    activeTheme = theme === "light" ? "light" : "dark";
    const isLight = activeTheme === "light";
    if (cloudMat && Object.keys(savedLogos).length && lastAtlasTheme !== activeTheme) {
      lastAtlasTheme = activeTheme;
      const oldAtlas = cloudMat.uniforms.uAtlas.value;
      cloudMat.uniforms.uAtlas.value = buildAtlas(savedLogos, activeTheme);
      cloudMat.needsUpdate = true;
      if (oldAtlas && oldAtlas.dispose) oldAtlas.dispose();
    }
    const accentHex = isLight ? 0x087f94 : 0x2fd4e4;
    updateStudioEnv(isLight);
    hemiLight.intensity = isLight ? 1.45 : 1.1;
    hemiLight.groundColor.setHex(isLight ? 0xdde6ee : 0x162233);
    rimLight.color.setHex(accentHex);
    coreLight.color.setHex(accentHex);
    if (dustMat) {
      dustMat.color.setHex(isLight ? 0x087f94 : 0x7ef2ff);
      dustMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      dustMat.needsUpdate = true;
    }
    tunnelGates.forEach((g) => {
      g.mats.forEach((m) => {
        if (m.isAccent) {
          m.mat.color.setHex(accentHex);
          if (m.mat.emissive) m.mat.emissive.setHex(accentHex);
        }
      });
    });
    if (networkMat) networkMat.color.setHex(accentHex);
    if (portraitRimMat) portraitRimMat.uniforms.uColor.value.setHex(accentHex);
    portraitHaloMats.forEach((h) => {
      if (h.isAccent) {
        h.mat.color.setHex(accentHex);
        if (h.mat.emissive) h.mat.emissive.setHex(accentHex);
      }
    });
    coreMats.forEach((c) => {
      if (c.isAccent) {
        c.mat.color.setHex(accentHex);
        if (c.mat.emissive) c.mat.emissive.setHex(accentHex);
      }
    });
  }

  function setLang(lang, forceRedraw = false) {
    activeLang = lang === "en" ? "en" : "ar";
    if (laneMeshes.length && (forceRedraw || renderedLang !== activeLang)) {
      renderedLang = activeLang;
      laneMeshes.forEach((m, i) => {
        const lw = bridge.localizeWork(WORKS[i], activeLang);
        const faceMat = m.userData?.faceMat || (Array.isArray(m.material) ? m.material[4] : m.material);
        if (!faceMat) return;
        const oldMap = faceMat.map;
        faceMat.map = drawWorkCardTexture(lw, savedLogos, activeLang);
        faceMat.needsUpdate = true;
        if (oldMap && oldMap.dispose) oldMap.dispose();
      });
    }
    if (activeIndex === -2) {
      bridge.onStationUpdate({ isCore: true });
    } else if (laneMeta[activeIndex]) {
      bridge.onStationUpdate({
        index: activeIndex,
        work: laneMeta[activeIndex].work,
        total: WORKS.length,
      });
    }
  }

  function getStations() {
    const stations = [0];
    for (let i = 0; i < WORKS.length; i++) {
      const zTarget = LANE_START_Z - i * LANE_STEP;
      stations.push(CAM_Z - zTarget - 90);
    }
    stations.push(MAX_SCROLL);
    return stations;
  }

  function pickCardAt(clientX, clientY) {
    if (currentScroll <= 45 || bridge.getViewState() !== "closed") return null;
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

  function pickCoreAt(clientX, clientY) {
    if (!coreGroup || !coreGroup.visible || bridge.getViewState() !== "closed") return false;
    const ndc = new THREE.Vector2(
      (clientX / innerWidth) * 2 - 1,
      -(clientY / innerHeight) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects([coreGroup], true);
    return hits.length > 0 && hits[0].distance < 340;
  }

  let touchY = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchMoved = false;
  let lastTapTime = 0;

  function onWheel(e) {
    const viewState = bridge.getViewState();
    if (viewState !== "closed") {
      if (e.target.closest(".box")) return;
    }
    e.preventDefault();
    targetScroll = clampScroll(targetScroll + e.deltaY * 0.42);
  }

  function onTouchStart(e) {
    if (e.target.closest(".box, .mnav, .topbar, .flybar, .rail, .start")) {
      touchY = null;
      return;
    }
    const t = e.touches[0];
    touchY = t.clientY;
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    touchMoved = false;
  }

  function onTouchMove(e) {
    if (touchY === null) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY) > 10) {
      touchMoved = true;
    }
    const dy = touchY - t.clientY;
    touchY = t.clientY;
    targetScroll = clampScroll(targetScroll + dy * 1.15);
  }

  function onTouchEnd(e) {
    if (touchY === null) return;
    const wasTap = !touchMoved;
    touchY = null;
    if (wasTap && e.target === canvas) {
      const hit = pickCardAt(touchStartX, touchStartY);
      if (hit && hit.work) {
        lastTapTime = performance.now();
        e.preventDefault();
        bridge.onOpenWork(hit.work, true);
      }
    }
  }

  function onKeyDown(e) {
    if (bridge.getViewState() !== "closed") return;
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
  }

  window.addEventListener("pointermove", (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    pointer.sx = e.clientX;
    pointer.sy = e.clientY;
    mouseNDC.x = pointer.x;
    mouseNDC.y = pointer.y;
    pointerDirty = true;
    if (hudEl && !hudEl.hidden) {
      hudEl.style.left = `${e.clientX}px`;
      hudEl.style.top = `${e.clientY}px`;
    }
  });

  canvas.addEventListener("click", (e) => {
    if (performance.now() - lastTapTime < 450) return;
    const hit = pickCardAt(e.clientX, e.clientY) || (currentScroll > 60 ? hoveredWork : null);
    if (hit && hit.work) {
      bridge.onOpenWork(hit.work, true);
      return;
    }
    if (hoveredCore || pickCoreAt(e.clientX, e.clientY)) {
      bridge.onOpenContact();
    }
  });

  function renderFrame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    const viewState = bridge.getViewState();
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
      viewState !== "closed" && innerWidth > 860 ? (activeLang === "en" ? -20 : 20) : 0;
    camera.position.x += (pointer.x * 11 + boxOffsetX - camera.position.x) * (1 - Math.exp(-dt * 5));
    camera.position.y += (pointer.y * 7 - camera.position.y) * (1 - Math.exp(-dt * 5));
    camera.position.z = camZ;
    camera.lookAt(boxOffsetX * 0.45, 0, camZ - 140);
    if (!reduced) {
      const bankTarget = -pointer.x * 0.018 + THREE.MathUtils.clamp(scrollVel * 0.00018, -0.022, 0.022);
      camera.rotation.z += (bankTarget - camera.rotation.z) * (1 - Math.exp(-dt * 5));
    }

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
      const baseOp = activeTheme === "light" ? 0.1 : 0.11;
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

    if (dustPoints && dustMat) {
      const soft = cloudMat ? cloudMat.uniforms.uSoft.value : 0;
      const baseDustOp = activeTheme === "light" ? 0.34 : 0.52;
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

    document.body.classList.toggle("away", currentScroll > 36);
    document.body.classList.toggle("far", currentScroll > 105);

    fieldGroup.rotation.y += (pointer.x * 0.04 * (1 - scrollMix) - fieldGroup.rotation.y) * (1 - Math.exp(-dt * 4));
    fieldGroup.rotation.x += (-pointer.y * 0.03 * (1 - scrollMix) - fieldGroup.rotation.x) * (1 - Math.exp(-dt * 4));

    let bestIdx = 0;
    let bestDist = Infinity;
    laneMeshes.forEach((m, i) => {
      const d = camZ - m.position.z;
      const isHov = hoveredWork && hoveredWork.index === i ? 1 : 0;
      m.userData.hoverBoost = (m.userData.hoverBoost || 0) + (isHov - (m.userData.hoverBoost || 0)) * (1 - Math.exp(-dt * 9));
      const hb = m.userData.hoverBoost;
      const bs = m.userData.baseScale || 1;
      m.scale.set(bs * (1 + hb * 0.055), bs * (1 + hb * 0.055), 1 + hb * 0.06);
      m.position.y = m.userData.baseY + Math.sin(now * 0.001 + i) * 0.9;
      m.position.z = m.userData.baseZ + hb * 4.5;
      m.rotation.y = Math.sin(now * 0.0007 + i * 1.3) * 0.16 + pointer.x * 0.12;
      m.rotation.x = Math.cos(now * 0.0006 + i * 0.9) * 0.06 - pointer.y * 0.07;
      m.rotation.z = Math.sin(now * 0.0005 + i) * 0.02;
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

    if (progress > 0.94) {
      if (activeIndex !== -2) {
        activeIndex = -2;
        bridge.onStationUpdate({ isCore: true });
      }
    } else if (bestIdx !== activeIndex && laneMeta[bestIdx]) {
      activeIndex = bestIdx;
      bridge.onStationUpdate({
        index: activeIndex,
        work: laneMeta[activeIndex].work,
        total: WORKS.length,
      });
    }

    bridge.onRailUpdate(currentScroll, progress, bestIdx);

    if (hudEl && hudLabel && currentScroll > 65 && viewState === "closed" && innerWidth > 640) {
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
          const lw = bridge.localizeWork(hoveredWork.work, activeLang);
          hudLabel.textContent = `${lw.index} · ${lw.title}`;
          hudEl.style.left = `${pointer.sx}px`;
          hudEl.style.top = `${pointer.sy}px`;
        } else if (coreGroup && coreGroup.visible) {
          const cHits = raycaster.intersectObjects([coreGroup], true);
          if (cHits.length > 0 && cHits[0].distance < 340) {
            hoveredWork = null;
            hoveredCore = true;
            canvas.classList.add("hot");
            hudEl.hidden = false;
            hudLabel.textContent = activeLang === "en" ? "CORE · Contact Me" : "النواة · تواصل معي";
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
    } else if (hudEl) {
      hoveredWork = null;
      hoveredCore = false;
      canvas.classList.remove("hot");
      hudEl.hidden = true;
    }

    renderer.render(scene, camera);
  }

  function tick(now) {
    renderFrame(now);
    if (!document.hidden) rafId = requestAnimationFrame(tick);
    else rafId = 0;
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  });

  // ---- Phase 0: start all fetches in parallel ----
  const portraitPromise = loadImage("assets/portrait-cutout.webp").catch(() => loadImage("assets/portrait-cutout.png?v=2"));
  const haloPromise = loadGLB("assets/models/portrait_halo.glb");
  const chipPromise = isMobile ? Promise.resolve(null) : loadGLB("assets/models/icon_chip.glb");
  const cardPromise = loadGLB("assets/models/card_frame.glb");
  const corePromise = loadGLB("assets/models/ai_core.glb");
  const gatePromise = loadGLB("assets/models/tunnel_gate.glb");
  const loadedLogos = {};
  const logosPromise = Promise.allSettled(
    BRAND_TILES.map(async (b) => {
      try { loadedLogos[b.logo] = await loadImage(b.logo); } catch {}
    })
  );
  const fontsPromise = waitFonts();

  // ---- Phase 1: Portrait Plane & Halo ----
  const portraitImg = await portraitPromise;
  const halfH = Math.tan(THREE.MathUtils.degToRad(FOV * 0.5)) * CAM_Z;
  const pAspect = portraitImg.naturalWidth / portraitImg.naturalHeight || 0.8;
  const maxPW = halfH * (innerWidth / innerHeight) * 2 * 0.92;
  let pViewH = halfH * 1.92;
  let pViewW = pViewH * pAspect;
  if (pViewW > maxPW) {
    pViewW = maxPW;
    pViewH = pViewW / pAspect;
  }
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

  const coreAccent = activeTheme === "light" ? 0x087f94 : 0x2fd4e4;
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

  haloPromise.then((haloGltf) => {
    if (!haloGltf) return;
    const haloScale = Math.min(pViewW, pViewH) / 118;
    const currentAccent = activeTheme === "light" ? 0x087f94 : 0x2fd4e4;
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
        if (isAccent) {
          cloned.color.setHex(currentAccent);
          if (cloned.emissive) cloned.emissive.setHex(currentAccent);
        }
        obj.material = cloned;
        obj.renderOrder = 8;
        portraitHaloMats.push({ mat: cloned, maxOp: isAccent ? 0.85 : 0.72, isAccent });
      }
    });
    fieldGroup.add(portraitHalo);
  });

  if (!document.hidden) rafId = requestAnimationFrame(tick);

  // ---- Phase 2: Corridor, Brand Atlas, Core, Gates & Lane Cards ----
  await Promise.all([logosPromise, chipPromise, cardPromise, corePromise, gatePromise, fontsPromise]);
  savedLogos = loadedLogos;
  lastAtlasTheme = activeTheme;

  const atlasTex = buildAtlas(loadedLogos, activeTheme);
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
  });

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

  const builtLinks = buildTunnelLinks(tunnelCells);
  networkLines = builtLinks.lines;
  networkMat = builtLinks.mat;
  fieldGroup.add(networkLines);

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
        if (isAccent) {
          mat.color.setHex(coreAccent);
          if (mat.emissive) mat.emissive.setHex(coreAccent);
        }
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
          if (isAccent) {
            mat.color.setHex(coreAccent);
            if (mat.emissive) mat.emissive.setHex(coreAccent);
          }
          obj.material = mat;
          mats.push({ mat, maxOp: isAccent ? 0.72 : 0.42, isAccent });
        }
      });
      gate.visible = false;
      fieldGroup.add(gate);
      tunnelGates.push({ group: gate, mats, baseZ: gz, baseRotZ: gate.rotation.z, speed: (i % 2 === 0 ? 1 : -1) * (0.00009 + i * 0.000012) });
    }
  }

  const builtDust = buildDepthDust(isMobile ? 260 : 520, CORE_Z - 60, 60);
  dustPoints = builtDust.pts;
  dustMat = builtDust.mat;
  dustBounds = { zMin: builtDust.zMin, zMax: builtDust.zMax };
  fieldGroup.add(dustPoints);

  const cardGltf = await cardPromise;
  const screenGeo = new THREE.PlaneGeometry(45.4, 33.9);
  const fallbackCardGeo = new THREE.BoxGeometry(46, 34.5, 2.2);
  const builtLang = bridge.getLang();
  renderedLang = builtLang;

  for (let i = 0; i < WORKS.length; i++) {
    const rawWork = WORKS[i];
    const work = bridge.localizeWork(rawWork, builtLang);
    const tex = drawWorkCardTexture(work, loadedLogos, builtLang);
    const faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, toneMapped: false });
    const z = LANE_START_Z - i * LANE_STEP;
    const x = i === 0 ? 0 : Math.sin(i * 1.45) * 18;
    const y = i === 0 ? 1.5 : Math.cos(i * 1.15) * 8;
    const meta = { work: rawWork, index: i, baseX: x, baseY: y, baseZ: z, baseScale: 1, hoverBoost: 0, faceMat, frameMats: [] };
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
          if (mname.includes("Accent")) {
            mat.color.copy(trimColor);
            if (mat.emissive) mat.emissive.copy(trimColor);
            meta.frameMats.push({ mat, maxOp: 0.95, isAccent: true });
          } else {
            meta.frameMats.push({ mat, maxOp: 0.96, isAccent: false });
          }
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
    laneMeta.push({ work: rawWork, mesh: cardObj, z });
    if (i % 3 === 2) {
      updateLaneLayout();
      await new Promise((r) => requestAnimationFrame(r));
    }
  }
  updateLaneLayout();

  // Reconcile any theme/lang toggles made while Phase 2 assets were downloading
  setTheme(bridge.getTheme());
  const curLang = bridge.getLang();
  if (curLang !== builtLang) {
    setLang(curLang, true);
  }

  // Paint handoff gate: only mark scene-ready after portraitPlane + laneMeshes exist AND WebGL frame paints
  renderFrame(performance.now());
  if (portraitPlane && laneMeshes.length === WORKS.length) {
    document.body.classList.add("scene-ready");
  }

  return {
    setTheme,
    setLang: (lang) => setLang(lang, false),
    flyToStation(idx) {
      const i = Math.max(0, Math.min(WORKS.length - 1, idx));
      const targetZ = LANE_START_Z - i * LANE_STEP;
      targetScroll = clampScroll(CAM_Z - targetZ - 90);
    },
    flyToScroll(val) {
      targetScroll = clampScroll(val);
    },
    flyHome() {
      targetScroll = 0;
    },
    flyToCore() {
      targetScroll = MAX_SCROLL;
    },
    getActiveWork() {
      if (activeIndex === -2) return null;
      return laneMeta[activeIndex]?.work || WORKS[activeIndex] || null;
    },
    onWheel,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onKeyDown,
  };
}
