// Main UI, i18n, Theme, Drawers, Estimator & Lazy 3D Loader for Islam Elmenshawy v5
import { PROFILE, ABOUT, WORKS, CERTS } from "./data.js";
import { UI, ABOUT_EN, localizeWork } from "./i18n.js";

const LANE_START_Z = -195;
const LANE_STEP = 108;
const CAM_Z = 220;
const CORE_Z = LANE_START_Z - (WORKS.length - 1) * LANE_STEP - 155;
const MAX_SCROLL = CAM_Z - (CORE_Z + 110);

let currentLang = (() => {
  try { return localStorage.getItem("islam_lang") === "en" ? "en" : "ar"; } catch { return "ar"; }
})();
let currentTheme = (() => {
  try { return localStorage.getItem("islam_theme") === "light" ? "light" : "dark"; } catch { return "dark"; }
})();

let activeWorkId = null;
let activeStationIdx = 0;
let activeAtCore = false;
let activeRailIdx = -1;
let viewState = "closed"; // closed | project | selected | about | contact

const $ = (s) => document.querySelector(s);
const loaderEl = $("#loader");
const boxEl = $("#box");
const hudEl = $("#hud");
const toastEl = $("#copy-toast");
const mnav = $("#mnav");
const menuBtn = $("#menu-btn");
const heroPortraitEl = $(".hero-portrait");
const sigEl = $("#sig");

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = matchMedia("(max-width: 860px)").matches || navigator.maxTouchPoints > 1;

// ---------- Live Cairo Clock (plain tabular-nums text, unblocked) ----------
function updateClock(force = false) {
  if (!force && document.hidden) return;
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
  document.querySelectorAll(".clock").forEach((el) => {
    el.textContent = fmt;
  });
}
updateClock(true);
setInterval(() => updateClock(false), 1000);

// ---------- Liquid-ink Signature Animation ----------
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

// ---------- Lightweight Pointer Parallax (.hero-portrait) & #sig Radial Mask ----------
window.addEventListener("pointermove", (e) => {
  const px = (e.clientX / innerWidth) * 2 - 1;
  const py = -(e.clientY / innerHeight) * 2 + 1;

  if (!reduced && heroPortraitEl && !document.body.classList.contains("scene-ready")) {
    heroPortraitEl.style.setProperty("--px", px.toFixed(3));
    heroPortraitEl.style.setProperty("--py", py.toFixed(3));
  }

  if (sigEl && !document.body.classList.contains("away")) {
    sigEl.style.setProperty("--hx", `${innerWidth * 0.5 + px * 16}px`);
    sigEl.style.setProperty("--hy", `${innerHeight * 0.4 + py * -10}px`);
    sigEl.style.setProperty("--hrx", `${Math.min(280, innerWidth * 0.22)}px`);
    sigEl.style.setProperty("--hry", `${Math.min(310, innerHeight * 0.34)}px`);
  }
}, { passive: true });

// ---------- Single-Flight Lazy 3D Scene Controller ----------
let scenePromise = null;
let sceneCtrl = null;
let sceneFailed = false;
let pendingTarget = null; // { type: 'scroll'|'station'|'core'|'home', value }

function applyPendingTarget() {
  const t = pendingTarget;
  pendingTarget = null;
  if (!t || !sceneCtrl) return;
  if (t.type === "home") sceneCtrl.flyHome();
  else if (t.type === "core") sceneCtrl.flyToCore();
  else if (t.type === "station") sceneCtrl.flyToStation(t.value);
  else if (t.type === "scroll") sceneCtrl.flyToScroll(t.value);
}

function updateStationHUD({ index, work, total, isCore = false }) {
  const nowI = $("#now-i");
  const nowT = $("#now-t");
  const nowS = $("#now-s");
  const seen = $("#seen");
  if (isCore) {
    activeAtCore = true;
    const isEn = currentLang === "en";
    if (nowI) nowI.textContent = "✦";
    if (nowT) nowT.textContent = isEn ? "AI Core" : "نواة الذكاء الاصطناعي";
    if (nowS) nowS.textContent = isEn ? "Direct Contact · Click to Book" : "تواصل مباشر · اضغط للحجز";
    if (seen) seen.textContent = "✦";
    return;
  }
  activeAtCore = false;
  activeStationIdx = index;
  const w = localizeWork(work, currentLang);
  if (nowI) nowI.textContent = w.index;
  if (nowT) nowT.textContent = w.title;
  if (nowS) nowS.textContent = w.subtitle;
  if (seen) seen.textContent = `${index + 1} ${UI[currentLang].of} ${total}`;
}

function ensureThreeScene(target) {
  if (target !== undefined) pendingTarget = target;
  if (sceneCtrl) {
    applyPendingTarget();
    return Promise.resolve(sceneCtrl);
  }
  if (sceneFailed) return Promise.resolve(null);
  if (scenePromise) return scenePromise;

  scenePromise = import("./scene3d.js?v=21")
    .then((mod) =>
      mod.initScene3D({
        getLang: () => currentLang,
        getTheme: () => currentTheme,
        getViewState: () => viewState,
        localizeWork,
        onOpenWork: (rawWork, fly) => openWork(rawWork, fly),
        onOpenContact: () => setBoxView("contact"),
        onStationUpdate: updateStationHUD,
        onRailUpdate: updateRailActive,
      })
    )
    .then((ctrl) => {
      if (!ctrl) {
        sceneFailed = true;
        return null;
      }
      sceneCtrl = ctrl;
      sceneCtrl.setTheme(currentTheme);
      sceneCtrl.setLang(currentLang);
      applyPendingTarget();
      return sceneCtrl;
    })
    .catch((err) => {
      console.warn("Lazy 3D cosmos failed to initialize:", err);
      sceneFailed = true;
      return null;
    });

  return scenePromise;
}

// ---------- Single-Owner Input Delegation (Bootstrap -> sceneCtrl) ----------
window.addEventListener(
  "wheel",
  (e) => {
    if (sceneCtrl) {
      sceneCtrl.onWheel(e);
      return;
    }
    if (viewState !== "closed") return;
    if (e.deltaY > 0) {
      e.preventDefault();
      if (scenePromise) {
        const base = pendingTarget?.type === "scroll" ? pendingTarget.value : 0;
        pendingTarget = {
          type: "scroll",
          value: Math.max(60, Math.min(MAX_SCROLL, base + e.deltaY * 0.42)),
        };
      } else {
        ensureThreeScene({
          type: "scroll",
          value: Math.max(60, Math.min(MAX_SCROLL, e.deltaY * 0.42)),
        });
      }
    }
  },
  { passive: false }
);

let bootTouchY = null;
window.addEventListener(
  "touchstart",
  (e) => {
    if (sceneCtrl) {
      sceneCtrl.onTouchStart(e);
      return;
    }
    if (viewState !== "closed" || e.target.closest(".box, .mnav, .topbar, .flybar, .rail, .start")) {
      bootTouchY = null;
      return;
    }
    bootTouchY = e.touches[0].clientY;
  },
  { passive: true }
);

window.addEventListener(
  "touchmove",
  (e) => {
    if (sceneCtrl) {
      sceneCtrl.onTouchMove(e);
      return;
    }
    if (bootTouchY === null || viewState !== "closed") return;
    const dy = bootTouchY - e.touches[0].clientY;
    if (dy > 6) {
      bootTouchY = null;
      ensureThreeScene({ type: "station", value: 0 });
    }
  },
  { passive: true }
);

window.addEventListener(
  "touchend",
  (e) => {
    if (sceneCtrl) {
      sceneCtrl.onTouchEnd(e);
      return;
    }
    bootTouchY = null;
  },
  { passive: false }
);

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (mnav && !mnav.hidden) {
      setMenu(false);
      return;
    }
    if (!$("#cmd-palette")?.hidden) return;
    if (viewState !== "closed") {
      closeBox();
      return;
    }
  }
  if (sceneCtrl) {
    sceneCtrl.onKeyDown(e);
    return;
  }
  if (viewState !== "closed" || !$("#cmd-palette")?.hidden) return;
  if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
    e.preventDefault();
    ensureThreeScene({ type: "station", value: 0 });
  }
});

// ---------- Drawer / Views / Navigation ----------
function setBoxView(v) {
  viewState = v;
  boxEl.setAttribute("data-view", v);
  const open = v !== "closed";
  document.body.classList.toggle("boxed", open);
  document.body.classList.toggle("side", open);
  if (!open) {
    if (hudEl) hudEl.hidden = true;
    if (history.replaceState) history.replaceState(null, "", location.pathname);
  }
}

function closeBox() {
  setBoxView("closed");
}

function goHome() {
  closeBox();
  if (sceneCtrl) {
    sceneCtrl.flyHome();
  } else if (scenePromise) {
    pendingTarget = { type: "home", value: 0 };
  }
}

function enterWorkTour() {
  closeBox();
  ensureThreeScene({ type: "station", value: 0 });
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
    const isEn = currentLang === "en";
    const chips = isEn
      ? [
          { cls: "p-chip-tr", b: "10+ Years", s: "B2B Software Sales" },
          { cls: "p-chip-tl", b: "Vodafone", s: "Business Solutions" },
          { cls: "p-chip-br", b: "ERP · POS", s: "& E-Commerce" },
          { cls: "p-chip-bl", b: "Egypt & Gulf", s: "Sales Team Leader" },
        ]
      : [
          { cls: "p-chip-tr", b: "+10 سنين", s: "مبيعات B2B" },
          { cls: "p-chip-tl", b: "Vodafone", s: "حلول الأعمال" },
          { cls: "p-chip-br", b: "ERP · POS", s: "ومتاجر إلكترونية" },
          { cls: "p-chip-bl", b: "مصر والخليج", s: "قائد فرق مبيعات" },
        ];
    return `<div class="anim-stage anim-portrait">
      <img class="p-hero-img" src="assets/portrait-cutout.webp" alt="${work.title}">
      ${chips
        .map(
          (c, i) =>
            `<div class="p-hud-chip ${c.cls}" style="--i:${i}"><b>${c.b}</b><span>${c.s}</span></div>`
        )
        .join("")}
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
  return "";
}

function openWork(rawWork, fly = true) {
  const work = localizeWork(rawWork, currentLang);
  activeWorkId = work.id;
  if (fly) {
    const idx = WORKS.findIndex((w) => w.id === work.id);
    if (idx >= 0) {
      ensureThreeScene({ type: "station", value: idx });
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
  if (work.previewImage) {
    const fig = document.createElement("figure");
    fig.className = "case-shot";
    const logosHtml = Array.isArray(work.previewLogos)
      ? `<div class="case-brands">${work.previewLogos
          .map((b) => `<span class="case-brand"><img src="${b.logo}" alt="${b.name}" width="15" height="15"><span>${b.name}</span></span>`)
          .join("")}</div>`
      : "";
    fig.innerHTML = `<img src="${work.previewImage}" alt="${work.title}" loading="lazy"><figcaption><span>${currentLang === "en" ? "Illustrative system preview" : "معاينة توضيحية للنظام"}</span>${logosHtml}</figcaption>`;
    detailsEl.appendChild(fig);
  }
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
  $("#p-copy").dataset.url = `${location.origin}${location.pathname}?work=${encodeURIComponent(
    work.id
  )}`;
}

// Bespoke Affect UI / Animate UI vector thumbnails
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

function renderLists() {
  const selList = $("#sel-list");
  if (selList) {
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
  }

  const expList = $("#about-exp");
  if (expList) {
    expList.innerHTML = "";
    const facts = currentLang === "en" ? ABOUT_EN.facts : ABOUT.facts;
    facts.forEach((f) => {
      const li = document.createElement("li");
      li.innerHTML = `<span class="n">${f.num}</span><span>${f.text}</span>`;
      expList.appendChild(li);
    });
  }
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
  sceneCtrl?.setTheme(currentTheme);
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
  $("#start")?.setAttribute("aria-label", t.explore);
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
  updateClock(true);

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
  $("#sel-all")?.addEventListener("click", enterWorkTour);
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
  const cNote = $("#cform .c-note");
  if (cNote) cNote.innerHTML = `${t.fOrCall} <a href="tel:+201069452610" dir="ltr" style="display:inline-block">+20 106 945 2610</a> · <a href="mailto:islam.elmenshawy@gmail.com">islam.elmenshawy@gmail.com</a>`;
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
  const prevRailIdx = activeRailIdx;
  buildFlightRail();
  if (prevRailIdx > 0) {
    const rail = $("#flight-rail");
    if (rail && rail.children[prevRailIdx]) {
      activeRailIdx = prevRailIdx;
      rail.children[prevRailIdx].classList.add("active");
    }
  } else {
    updateRailActive(0, 0, 0);
  }

  if (activeAtCore) {
    updateStationHUD({ isCore: true });
  } else {
    const activeRaw = WORKS[activeStationIdx] || WORKS[0];
    if (activeRaw) {
      updateStationHUD({ index: activeStationIdx, work: activeRaw, total: WORKS.length });
    }
  }

  if (redrawCards) {
    sceneCtrl?.setLang(currentLang);
  }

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
  const indicator = rail.querySelector(".rail-indicator");
  rail.innerHTML = "";
  if (indicator) rail.appendChild(indicator);
  const isEn = currentLang === "en";

  const addDot = (label, targetObj, isSpecial = false) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rail-dot" + (isSpecial ? " rail-special" : "");
    btn.setAttribute("aria-label", label);
    btn.title = label;
    btn.innerHTML = `<span class="rail-tip">${label}</span><i></i>`;
    btn.addEventListener("click", () => {
      closeBox();
      if (targetObj.type === "home") {
        if (sceneCtrl) sceneCtrl.flyHome();
        else if (scenePromise) pendingTarget = { type: "home", value: 0 };
        return;
      }
      ensureThreeScene(targetObj);
    });
    rail.appendChild(btn);
  };

  addDot(isEn ? "00 · Portrait" : "00 · البورتريه", { type: "home", value: 0 }, true);
  WORKS.forEach((rawWork, i) => {
    const lw = localizeWork(rawWork, currentLang);
    addDot(`${lw.index} · ${lw.title}`, { type: "station", value: i });
  });
  addDot(isEn ? "✦ · Core" : "✦ · النواة", { type: "core", value: MAX_SCROLL }, true);
  activeRailIdx = -1;
}

function updateRailActive(scroll, progress, cardIdx) {
  const rail = $("#flight-rail");
  if (!rail) return;
  const dots = Array.from(rail.querySelectorAll(".rail-dot"));
  if (!dots.length) return;
  let idx = 0;
  if (scroll < 65) idx = 0;
  else if (progress > 0.94) idx = WORKS.length + 1;
  else idx = Math.min(WORKS.length, Math.max(1, cardIdx + 1));
  if (idx === activeRailIdx) return;
  activeRailIdx = idx;
  dots.forEach((el, i) => {
    el.classList.toggle("active", i === idx);
  });
}

// ---------- Motion & Micro-Interaction Engine ----------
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

// WAAPI Spring Physics & Unified Sonner-grade Toast (zero external CDN requests)
(function initUiFeedback() {
  window.__islamSpring = (el, keyframes, opts = {}) => {
    if (!el || reduced) return;
    try {
      el.getAnimations?.().forEach((a) => a.cancel());
      const y0 = Array.isArray(keyframes.y) ? keyframes.y[0] : 8;
      const y1 = Array.isArray(keyframes.y) ? keyframes.y[1] : 0;
      const s0 = Array.isArray(keyframes.scale) ? keyframes.scale[0] : 0.97;
      const s1 = Array.isArray(keyframes.scale) ? keyframes.scale[1] : 1;
      const o0 = Array.isArray(keyframes.opacity) ? keyframes.opacity[0] : 0;
      const o1 = Array.isArray(keyframes.opacity) ? keyframes.opacity[1] : 1;
      el.animate(
        [
          { opacity: o0, transform: `translate(-50%, ${y0}px) scale(${s0})` },
          { opacity: o1, transform: `translate(-50%, ${y1}px) scale(${s1})` },
        ],
        { duration: opts.duration || 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "none" }
      );
    } catch {}
  };

  let toastTimer = 0;
  window.__islamToast = (msg) => {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.remove("on");
    toastEl.classList.add("show");
    window.__islamSpring(toastEl, { opacity: [0, 1], y: [12, 0], scale: [0.95, 1] });
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2200);
  };
})();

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
$("#home")?.addEventListener("click", (e) => {
  e.preventDefault();
  goHome();
});
$("#start")?.addEventListener("click", enterWorkTour);
$("#back")?.addEventListener("click", goHome);
$("#now")?.addEventListener("click", () => {
  if (activeAtCore) {
    setBoxView("contact");
    return;
  }
  const w = sceneCtrl?.getActiveWork() || WORKS[activeStationIdx] || WORKS[0];
  if (w) openWork(w, false);
});

$("#selected-open")?.addEventListener("click", () => setBoxView("selected"));
$("#work-open")?.addEventListener("click", enterWorkTour);
$("#about-open")?.addEventListener("click", () => setBoxView("about"));
$("#contact-open")?.addEventListener("click", () => setBoxView("contact"));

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

// Copy link button -> unified toast
let copyBtnTimer = 0;
$("#p-copy")?.addEventListener("click", async () => {
  const copyBtn = $("#p-copy");
  const url = copyBtn.dataset.url || location.href;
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
  clearTimeout(copyBtnTimer);
  copyBtn.classList.add("done");
  window.__islamToast(UI[currentLang].copied);
  copyBtnTimer = setTimeout(() => {
    copyBtn.classList.remove("done");
  }, 1800);
});

// Mobile menu
function setMenu(open) {
  menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  mnav.hidden = !open;
  requestAnimationFrame(() => mnav.classList.toggle("open", open));
}
menuBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  setMenu(mnav.hidden);
});
mnav?.querySelectorAll("button[data-go]").forEach((b) =>
  b.addEventListener("click", () => {
    const target = b.dataset.go;
    setMenu(false);
    if (target === "work") {
      enterWorkTour();
    } else {
      setBoxView(target);
    }
  })
);
document.addEventListener("click", (e) => {
  if (mnav && !mnav.hidden && !e.target.closest("#mnav") && !e.target.closest("#menu-btn")) {
    setMenu(false);
  }
});

// Contact form -> WhatsApp prefilled message
const cform = $("#cform");
const cErr = $("#c-err");
const cDone = $("#c-done");
cform?.addEventListener("submit", (e) => {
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

// Hook NumberFlow + WAAPI caption swap onto #now-i, #now-t, #now-s
(function initFlybarMotion() {
  const nowI = $("#now-i");
  const nowT = $("#now-t");
  const nowS = $("#now-s");
  if (!nowI) return;

  let lastT = nowT?.textContent || "";
  let lastS = nowS?.textContent || "";
  const mo = new MutationObserver(() => {
    const curI = nowI.textContent;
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

// ---------- Affect UI Command Palette (Ctrl+K / Cmd+K) ----------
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
      if (backdrop.hidden) open(false);
      else close();
    } else if (e.key === "Escape" && !backdrop.hidden) {
      close();
    }
  });
})();

// ---------- Touch/Pointer + HTML5 Draggable Priority Chips in #cform ----------
(function initDraggableChips() {
  const container = document.querySelector(".chips");
  if (!container) return;
  let dragged = null;
  let ptrState = null;
  let suppressClickChip = null;

  const notifyReordered = () => {
    if (typeof window.__islamToast === "function") {
      window.__islamToast(currentLang === "en" ? "Priority order updated" : "تم تحديث ترتيب الأولويات");
    }
  };

  const isOnGrip = (chip, clientX) => {
    const sp = chip.querySelector("span");
    const sr = sp ? sp.getBoundingClientRect() : null;
    const isRtl = document.documentElement.dir === "rtl";
    return Boolean(sr && (isRtl ? clientX >= sr.right - 28 : clientX <= sr.left + 28));
  };

  const reorderAt = (clientX, clientY, state) => {
    const { chip } = state;
    chip.style.pointerEvents = "none";
    const under = document.elementFromPoint(clientX, clientY)?.closest?.(".chip");
    chip.style.pointerEvents = "";

    container.querySelectorAll(".is-drag-over").forEach((el) => {
      if (el !== under) el.classList.remove("is-drag-over");
    });

    if (under && under !== chip && under.parentElement === container) {
      under.classList.add("is-drag-over");
      const nodes = Array.from(container.children);
      const fromIdx = nodes.indexOf(chip);
      const toIdx = nodes.indexOf(under);
      if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
        if (fromIdx < toIdx) container.insertBefore(chip, under.nextSibling);
        else container.insertBefore(chip, under);
        state.reordered = true;
      }
    }
  };

  const startTouchOrPointerDrag = (chip, clientX, clientY, pointerId, touchId) => {
    if (ptrState) {
      if (pointerId !== null && ptrState.chip === chip && ptrState.pointerId === null) {
        ptrState.pointerId = pointerId;
        if (ptrState.active) {
          try { chip.setPointerCapture(pointerId); } catch {}
        }
      }
      return;
    }

    const onGrip = isOnGrip(chip, clientX);
    const state = {
      chip,
      pointerId,
      touchId,
      startX: clientX,
      startY: clientY,
      onGrip,
      active: onGrip,
      fromHold: false,
      moved: false,
      reordered: false,
      timer: 0,
    };
    ptrState = state;

    if (onGrip) {
      chip.classList.add("is-dragging");
      if (pointerId !== null) {
        try { chip.setPointerCapture(pointerId); } catch {}
      }
    } else {
      state.timer = setTimeout(() => {
        if (!ptrState || ptrState !== state || state.active) return;
        state.active = true;
        state.fromHold = true;
        chip.classList.add("is-dragging");
        if (state.pointerId !== null) {
          try { chip.setPointerCapture(state.pointerId); } catch {}
        }
      }, 180);
    }
  };

  const handleDragMove = (clientX, clientY, state, ev) => {
    const dx = clientX - state.startX;
    const dy = clientY - state.startY;
    const dist = Math.hypot(dx, dy);

    if (!state.active) {
      if (dist > 8) {
        // Quick vertical/normal swipe before 180ms hold: abort drag so .p-scroll scrolls naturally
        clearTimeout(state.timer);
        ptrState = null;
      }
      return;
    }

    if (dist > 4) state.moved = true;
    if (ev && ev.cancelable) ev.preventDefault();
    reorderAt(clientX, clientY, state);
  };

  const finishDrag = (state, commit) => {
    if (!ptrState || ptrState !== state) return;
    ptrState = null;
    clearTimeout(state.timer);
    state.chip.classList.remove("is-dragging");
    container.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
    if (state.pointerId !== null) {
      try { state.chip.releasePointerCapture(state.pointerId); } catch {}
    }

    const wasDrag = state.fromHold || state.moved || state.reordered;
    if (wasDrag) {
      suppressClickChip = state.chip;
      setTimeout(() => {
        if (suppressClickChip === state.chip) suppressClickChip = null;
      }, 400);
      if (commit && state.reordered) {
        notifyReordered();
      }
    }
  };

  container.querySelectorAll(".chip").forEach((chip) => {
    // 1. Desktop HTML5 Drag & Drop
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
      notifyReordered();
    });

    // 2. Suppress trailing synthetic click ONLY when touch/pointer drag actually occurred
    chip.addEventListener(
      "click",
      (e) => {
        if (suppressClickChip === chip) {
          e.preventDefault();
          e.stopPropagation();
          suppressClickChip = null;
        }
      },
      true
    );

    // 3. Touch + Pointer Reordering
    chip.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" || !e.isPrimary) return;
      startTouchOrPointerDrag(chip, e.clientX, e.clientY, e.pointerId, null);
    });
  });

  // Non-passive touchmove on .chips stops native Blink vertical scroll once drag mode is active
  container.addEventListener(
    "touchstart",
    (e) => {
      const chip = e.target.closest?.(".chip");
      if (!chip || e.touches.length !== 1) return;
      const t = e.touches[0];
      startTouchOrPointerDrag(chip, t.clientX, t.clientY, null, t.identifier);
    },
    { passive: true }
  );

  container.addEventListener(
    "touchmove",
    (e) => {
      if (!ptrState) return;
      const t =
        ptrState.touchId !== null
          ? Array.from(e.touches).find((x) => x.identifier === ptrState.touchId) || e.touches[0]
          : e.touches[0];
      if (!t) return;
      if (ptrState.active && e.cancelable) {
        e.preventDefault();
      }
      handleDragMove(t.clientX, t.clientY, ptrState, e);
    },
    { passive: false }
  );

  container.addEventListener("touchend", (e) => {
    if (!ptrState) return;
    finishDrag(ptrState, true);
  });

  container.addEventListener("touchcancel", () => {
    if (!ptrState) return;
    finishDrag(ptrState, false);
  });

  window.addEventListener(
    "pointermove",
    (e) => {
      if (!ptrState || ptrState.pointerId === null || e.pointerId !== ptrState.pointerId) return;
      handleDragMove(e.clientX, e.clientY, ptrState, e);
    },
    { passive: false }
  );
  window.addEventListener("pointerup", (e) => {
    if (!ptrState || ptrState.pointerId === null || e.pointerId !== ptrState.pointerId) return;
    finishDrag(ptrState, true);
  });
  window.addEventListener("pointercancel", (e) => {
    if (!ptrState || ptrState.pointerId === null || e.pointerId !== ptrState.pointerId) return;
    finishDrag(ptrState, false);
  });
})();

// ---------- #social EN/AR Localization, Hero CTA Copy & Dynamic document.title ----------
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
        ? `<a href="https://linkedin.com/in/islam-elmenshawy" target="_blank" rel="noopener">LinkedIn</a>, <a href="https://www.facebook.com/IslamElmenshawyAI" target="_blank" rel="noopener">IslamElmenshawyAI</a>, <a href="https://www.instagram.com/islamelmenshawyai" target="_blank" rel="noopener">@islamelmenshawyai</a>, <a href="${waHref}" target="_blank" rel="noopener">WhatsApp</a>, <a href="mailto:islam.elmenshawy@gmail.com">Email</a>, <a href="cv/">CV</a>`
        : `<a href="https://linkedin.com/in/islam-elmenshawy" target="_blank" rel="noopener">LinkedIn</a>، <a href="https://www.facebook.com/IslamElmenshawyAI" target="_blank" rel="noopener">IslamElmenshawyAI</a>، <a href="https://www.instagram.com/islamelmenshawyai" target="_blank" rel="noopener">@islamelmenshawyai</a>، <a href="${waHref}" target="_blank" rel="noopener">واتساب</a>، <a href="mailto:islam.elmenshawy@gmail.com">إيميل</a>، <a href="cv/">السيرة</a>`;
    }
    const factsEl = $(".v-about .facts");
    if (factsEl) {
      const sep = isEn ? ", " : "، ";
      factsEl.innerHTML = isEn
        ? `<div><p class="label">Selected work</p><p><button type="button" class="go-work" data-work="ai-sales-team">AI Sales Team</button>${sep}<button type="button" class="go-work" data-work="baytree">Baytree</button>${sep}<button type="button" class="go-work" data-work="iqs">IQS</button></p></div><div><p class="label">Tools &amp; certs</p><p><button type="button" class="go-work" data-work="ai-tools">AI Tools</button>${sep}<button type="button" class="go-work" data-work="platforms">12 Platforms</button>${sep}<button type="button" class="go-work" data-work="certifications">4 Cert Providers</button></p></div><div><p class="label">Direct contact</p><p><a href="tel:+201069452610" dir="ltr" style="display:inline-block">+20 106 945 2610</a><br><a href="mailto:islam.elmenshawy@gmail.com">islam.elmenshawy@gmail.com</a></p></div><div><p class="label">Elsewhere</p><p><a href="https://linkedin.com/in/islam-elmenshawy" target="_blank" rel="noopener">LinkedIn</a>${sep}<a href="https://www.facebook.com/IslamElmenshawyAI" target="_blank" rel="noopener">IslamElmenshawyAI</a>${sep}<a href="https://www.instagram.com/islamelmenshawyai" target="_blank" rel="noopener">@islamelmenshawyai</a>${sep}<a href="cv/">CV</a>${sep}<button type="button" class="go-work" data-contact>Book a call</button></p></div>`
        : `<div><p class="label">أعمال مختارة</p><p><button type="button" class="go-work" data-work="ai-sales-team">فريق مبيعات AI</button>${sep}<button type="button" class="go-work" data-work="baytree">Baytree</button>${sep}<button type="button" class="go-work" data-work="iqs">IQS</button></p></div><div><p class="label">الأدوات والشهادات</p><p><button type="button" class="go-work" data-work="ai-tools">أدوات الـ AI</button>${sep}<button type="button" class="go-work" data-work="platforms">12 منصة وأداة</button>${sep}<button type="button" class="go-work" data-work="certifications">شهادات من 4 جهات</button></p></div><div><p class="label">تواصل مباشر</p><p><a href="tel:+201069452610" dir="ltr" style="display:inline-block">+20 106 945 2610</a><br><a href="mailto:islam.elmenshawy@gmail.com">islam.elmenshawy@gmail.com</a></p></div><div><p class="label">المزيد</p><p><a href="https://linkedin.com/in/islam-elmenshawy" target="_blank" rel="noopener">LinkedIn</a>${sep}<a href="https://www.facebook.com/IslamElmenshawyAI" target="_blank" rel="noopener">IslamElmenshawyAI</a>${sep}<a href="https://www.instagram.com/islamelmenshawyai" target="_blank" rel="noopener">@islamelmenshawyai</a>${sep}<a href="cv/">السيرة الذاتية</a>${sep}<button type="button" class="go-work" data-contact>احجز مكالمة</button></p></div>`;
      factsEl.querySelectorAll("[data-work]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = WORKS.find((w) => w.id === btn.dataset.work);
          if (found) openWork(found, true);
        });
      });
      factsEl.querySelectorAll("[data-contact]").forEach((btn) => {
        btn.addEventListener("click", () => setBoxView("contact"));
      });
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

// ---------- 30-Second AI Sales Team Estimator ----------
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
      tag: "تقدير مبدئي",
      ch: { "wa-ig": "واتساب وإنستجرام", b2b: "مبيعات شركات B2B", both: "الاثنين معاً" },
      ld: { low: "< 100 طلب/شهر", mid: "100–500 طلب/شهر", high: "500+ طلب/شهر" },
      hoursLbl: "تقدير ساعات التوفير شهرياً",
      respLbl: "تقدير زمن الرد 24/7",
      daysVal: "5 أيام",
      daysLbl: "التسليم",
    },
    en: {
      title: "Quick Estimator (30 sec)",
      tag: "Preliminary estimate",
      ch: { "wa-ig": "WhatsApp & IG", b2b: "B2B Outbound", both: "Both channels" },
      ld: { low: "< 100 leads/mo", mid: "100–500 leads/mo", high: "500+ leads/mo" },
      hoursLbl: "est. hrs saved/mo",
      respLbl: "est. response time 24/7",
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
    if (hEl) renderNumberFlow(hEl, String(hrs));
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
    window.__islamEstSummary = `${L.ch[channel]} · ${L.ld[leads]} (~${hrs}h/mo est.)`;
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

// ---------- Immediate UI Readiness (No 3D Wait) ----------
if (loaderEl) {
  loaderEl.style.setProperty("--p", "1");
  requestAnimationFrame(() => {
    loaderEl.classList.add("done");
    animateSignature();
    applyInitialQuery();
  });
} else {
  animateSignature();
  applyInitialQuery();
}
