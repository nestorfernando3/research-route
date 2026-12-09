/* ==========================================================================
   Research Route V3 — Layered Perspective Hero & Accessible Controls
   Performance & accessibility contract:
   - Animates ONLY GPU-composited `transform` and `opacity`
   - Halts rAF completely once scroll & pointer springs converge (0% idle GPU)
   - Full WAI-ARIA Tabs keyboard navigation, live clipboard announcements,
     and prefers-reduced-motion / mobile-unpinned graceful behavior
   ========================================================================== */

(() => {
  "use strict";

  const root = document.documentElement;
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkSchemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const copyLiveRegion = document.getElementById("copy-live-region");

  function announce(msg) {
    if (!copyLiveRegion) return;
    copyLiveRegion.textContent = "";
    window.requestAnimationFrame(() => {
      copyLiveRegion.textContent = msg;
    });
  }

  // Remove initial anti-FOUC no-transition class on next frame
  window.requestAnimationFrame(() => {
    root.classList.remove("rr-no-transition");
  });

  // =========================================================================
  // Theme Switcher (Paper <-> Night Study, honoring live OS preference)
  // =========================================================================
  const themeBtn = document.getElementById("theme-toggle");

  function setTheme(theme, persist = false) {
    const isDark = theme === "dark";
    root.setAttribute("data-theme", isDark ? "dark" : "light");
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(isDark));
      themeBtn.setAttribute(
        "aria-label",
        isDark
          ? "Theme: Dark (Night Study). Switch to Light (Paper)"
          : "Theme: Light (Paper). Switch to Dark (Night Study)"
      );
    }
    if (persist) {
      try {
        localStorage.setItem("rr-theme", isDark ? "dark" : "light");
      } catch (_) {}
    }
  }

  let savedTheme = null;
  try {
    const saved = localStorage.getItem("rr-theme");
    if (saved === "dark" || saved === "light") savedTheme = saved;
  } catch (_) {}
  setTheme(savedTheme || (darkSchemeQuery.matches ? "dark" : "light"), false);

  themeBtn?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    savedTheme = next;
    setTheme(next, true);
  });

  darkSchemeQuery.addEventListener?.("change", (e) => {
    if (!savedTheme) {
      setTheme(e.matches ? "dark" : "light", false);
    }
  });

  // =========================================================================
  // Mobile Navigation Drawer, Scrim & Sticky Header Scrollspy
  // =========================================================================
  const siteHeader = document.getElementById("site-header");
  const navMenuBtn = document.getElementById("nav-menu-btn");
  const mobileDrawer = document.getElementById("mobile-nav-drawer");
  const mobileScrim = document.getElementById("mobile-nav-scrim");

  function setMobileMenu(open) {
    if (!navMenuBtn || !mobileDrawer) return;
    navMenuBtn.setAttribute("aria-expanded", String(open));
    navMenuBtn.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    mobileDrawer.hidden = !open;
    if (mobileScrim) mobileScrim.hidden = !open;
    siteHeader?.classList.toggle("is-menu-open", open);
  }

  navMenuBtn?.addEventListener("click", () => {
    const expanded = navMenuBtn.getAttribute("aria-expanded") === "true";
    setMobileMenu(!expanded);
  });

  mobileDrawer?.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMobileMenu(false);
  });

  mobileScrim?.addEventListener("click", () => {
    setMobileMenu(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navMenuBtn?.getAttribute("aria-expanded") === "true") {
      setMobileMenu(false);
      navMenuBtn.focus();
    }
  });

  document.addEventListener("click", (e) => {
    if (
      navMenuBtn?.getAttribute("aria-expanded") === "true" &&
      siteHeader &&
      !siteHeader.contains(e.target)
    ) {
      setMobileMenu(false);
    }
  });

  // Active section indicator on desktop header nav
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const observedBands = Array.from(document.querySelectorAll("main > section.band[id]"));

  function setActiveNav(sectionId) {
    navLinks.forEach((link) => {
      const matches = sectionId && link.getAttribute("href") === `#${sectionId}`;
      if (matches) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  if ("IntersectionObserver" in window && observedBands.length) {
    const bandObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length) {
          setActiveNav(visible[0].target.id);
        } else if (window.scrollY < 320) {
          setActiveNav(null);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.05, 0.25, 0.5] }
    );
    observedBands.forEach((band) => bandObserver.observe(band));
  }

  // =========================================================================
  // Layered Reciprocating Perspective Hero Engine (Light & Dark 1:1 Aligned)
  // =========================================================================
  const heroSection = document.getElementById("top");
  const heroCopyLayer = document.getElementById("hero-copy-layer");
  const heroScrimTop = document.getElementById("hero-scrim-top");
  const heroScrollHint = document.getElementById("hero-scroll-hint");
  const stage = document.getElementById("hero-stage");
  const artFrame = document.getElementById("stage-art-frame");
  const planeL0 = document.getElementById("plane-l0");
  const planeD0 = document.getElementById("plane-d0");
  const planeL1 = document.getElementById("plane-l1");
  const planeL2 = document.getElementById("plane-l2");
  const planeL3 = document.getElementById("plane-l3");
  const planeD1 = document.getElementById("plane-d1");
  const planeD2 = document.getElementById("plane-d2");
  const planeD3 = document.getElementById("plane-d3");
  const specularLight = document.getElementById("prism-specular");
  const specularDark = document.getElementById("prism-specular-dark");
  const scrollThreadFill = document.getElementById("hero-scroll-thread-fill");
  const motionBtn = document.getElementById("motion-toggle");

  // SVG geometric projection elements
  const projectionSvg = document.getElementById("projection-svg");
  const projRays = [0, 1, 2, 3].map((i) => document.getElementById(`proj-ray-${i}`));
  const projSteps = [0, 1, 2, 3, 4].map((i) => document.getElementById(`proj-step-${i}`));
  const projBoxLeft = document.getElementById("proj-box-left");
  const projBoxRight = document.getElementById("proj-box-right");
  const projNodes = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => document.getElementById(`proj-n${i}`));
  const STEP_FRACTIONS = [0.16, 0.33, 0.5, 0.67, 0.84];

  let isPaused = reducedMotionQuery.matches;
  let isStageVisible = true;
  let rafId = null;
  let lastTs = 0;

  const state = {
    scrollRatio: 0,
    targetScrollRatio: 0,
    ptrX: 0,
    ptrY: 0,
    smoothPtrX: 0,
    smoothPtrY: 0,
  };

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function isMobileLayout() {
    return window.innerWidth <= 720;
  }

  function syncPauseUI() {
    if (!stage || !motionBtn) return;
    stage.classList.toggle("motion-paused", isPaused);
    motionBtn.setAttribute("aria-pressed", String(isPaused));
    motionBtn.textContent = isPaused ? "Resume motion" : "Pause motion";
    motionBtn.setAttribute("aria-label", isPaused ? "Resume hero motion" : "Pause hero motion");
  }

  function computeProjectedQuad(cx, cy, hw, hh, scale, ryDeg, rxDeg) {
    const radY = (ryDeg * Math.PI) / 180;
    const radX = (rxDeg * Math.PI) / 180;
    const w = hw * scale * Math.max(0.45, Math.cos(radY));
    const h = hh * scale * Math.max(0.55, Math.cos(radX));
    const taper = Math.sin(radY) * 0.16;
    const hLeft = h * (1 - taper);
    const hRight = h * (1 + taper);
    const skewY = Math.sin(radY) * Math.sin(radX) * 28 * scale;

    return [
      [cx - w, cy - hLeft - skewY],
      [cx + w, cy - hRight + skewY],
      [cx + w, cy + hRight + skewY],
      [cx - w, cy + hLeft - skewY],
    ];
  }

  function quadToPoints(quad) {
    return quad.map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
  }

  function updateProjectionGeometry(activeOpacity, leftQuad, rightQuad) {
    if (!projectionSvg) return;
    projectionSvg.style.opacity = activeOpacity.toFixed(3);
    if (activeOpacity < 0.005) return;

    for (let i = 0; i < 4; i++) {
      const ray = projRays[i];
      if (!ray) continue;
      ray.setAttribute("x1", leftQuad[i][0].toFixed(1));
      ray.setAttribute("y1", leftQuad[i][1].toFixed(1));
      ray.setAttribute("x2", rightQuad[i][0].toFixed(1));
      ray.setAttribute("y2", rightQuad[i][1].toFixed(1));
    }

    for (let s = 0; s < STEP_FRACTIONS.length; s++) {
      const poly = projSteps[s];
      if (!poly) continue;
      const frac = STEP_FRACTIONS[s];
      const pts = [0, 1, 2, 3].map((i) => {
        const x = leftQuad[i][0] + (rightQuad[i][0] - leftQuad[i][0]) * frac;
        const y = leftQuad[i][1] + (rightQuad[i][1] - leftQuad[i][1]) * frac;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });
      poly.setAttribute("points", pts.join(" "));
    }

    if (projBoxLeft) projBoxLeft.setAttribute("points", quadToPoints(leftQuad));
    if (projBoxRight) projBoxRight.setAttribute("points", quadToPoints(rightQuad));

    for (let i = 0; i < 4; i++) {
      const nL = projNodes[i];
      if (nL) {
        nL.setAttribute("x", (leftQuad[i][0] - 3).toFixed(1));
        nL.setAttribute("y", (leftQuad[i][1] - 3).toFixed(1));
      }
      const nR = projNodes[i + 4];
      if (nR) {
        nR.setAttribute("x", (rightQuad[i][0] - 3).toFixed(1));
        nR.setAttribute("y", (rightQuad[i][1] - 3).toFixed(1));
      }
    }
  }

  function updateHeroCopyVisibility(scrollRatio) {
    if (isMobileLayout() || reducedMotionQuery.matches) {
      if (heroCopyLayer) {
        heroCopyLayer.style.opacity = "1";
        heroCopyLayer.style.transform = "none";
        heroCopyLayer.classList.remove("is-receded");
      }
      if (heroScrimTop) heroScrimTop.style.opacity = "1";
      if (heroScrollHint) heroScrollHint.style.opacity = "0";
      return;
    }

    if (heroCopyLayer) {
      const copyFade = 1 - smoothstep(0.03, 0.34, scrollRatio);
      const copyLift = -46 * smoothstep(0.0, 0.38, scrollRatio);
      heroCopyLayer.style.opacity = copyFade.toFixed(3);
      heroCopyLayer.style.transform = `translate3d(0, ${copyLift.toFixed(2)}px, 0)`;
      heroCopyLayer.classList.toggle("is-receded", copyFade < 0.2);
      if (heroScrimTop) {
        heroScrimTop.style.opacity = Math.max(0.12, copyFade).toFixed(3);
      }
    }

    if (heroScrollHint) {
      const hintOp = 1 - smoothstep(0.01, 0.14, scrollRatio);
      heroScrollHint.style.opacity = hintOp.toFixed(3);
      heroScrollHint.style.transform = `translate3d(-50%, ${(6 * (1 - hintOp)).toFixed(1)}px, 0)`;
    }
  }

  function applyTransforms() {
    // Mobile unpinned layout or reduced-motion: clean static hero with zero hidden copy
    if (isMobileLayout() || reducedMotionQuery.matches) {
      updateHeroCopyVisibility(0);
      if (artFrame) artFrame.style.transform = "translate3d(-50%, -50%, 0)";
      const resetBase = "translate3d(0, 0, -40px) scale(1.25)";
      if (planeL0) planeL0.style.transform = resetBase;
      if (planeD0) planeD0.style.transform = resetBase;
      [planeL1, planeL2, planeL3, planeD1, planeD2, planeD3].forEach((el) => {
        if (!el) return;
        el.style.transform = "none";
        el.style.opacity = "1";
      });
      if (projectionSvg) projectionSvg.style.opacity = "0";
      if (scrollThreadFill) scrollThreadFill.style.transform = "scaleX(0)";
      return;
    }

    // Use live scrollRatio for 3D planes (pausing freezes 3D pose, while hero copy follows real scroll)
    const p = state.scrollRatio;
    const a = smoothstep(0.0, 0.44, p);
    const b = smoothstep(0.4, 0.9, p);
    const ptrX = isPaused ? 0 : state.smoothPtrX;
    const ptrY = isPaused ? 0 : state.smoothPtrY;

    // 1. Editorial copy & top scrim follow real scroll position even when 3D motion is paused
    updateHeroCopyVisibility(isPaused ? state.targetScrollRatio : p);

    // 2. Lift the 16:9 optical frame smoothly into viewport center as copy exits
    if (artFrame) {
      const centerLift = -72 * smoothstep(0.03, 0.36, p);
      artFrame.style.transform = `translate3d(-50%, calc(-50% + ${centerLift.toFixed(2)}px), 0)`;
    }

    // 3. Ground-plane archival grid tilts & swings across the vanishing horizon
    const gridRx = 18 * a + 10 * b - ptrY * 2.2;
    const gridRy = -12 * a + 24 * b + ptrX * 2.8;
    const gridZ = -80 - 50 * a;
    const gridTransform =
      `translate3d(0, 0, ${gridZ.toFixed(1)}px) scale(1.56) ` +
      `rotateX(${gridRx.toFixed(2)}deg) rotateY(${gridRy.toFixed(2)}deg)`;
    if (planeL0) planeL0.style.transform = gridTransform;
    if (planeD0) planeD0.style.transform = gridTransform;

    // 4. Layer 1 — Chaos Threads (identical 1:1 geometry in both Light and Dark themes)
    const chaosScale = 1 + 0.3 * a - 0.72 * b;
    const chaosZ = 110 * a - 285 * b;
    const chaosTxSvg = 36 * a + 98 * b + ptrX * -14;
    const chaosTySvg = -18 * a + 56 * b + ptrY * -9;
    const chaosTxPct = (chaosTxSvg / 1344) * 100;
    const chaosTyPct = (chaosTySvg / 756) * 100;
    const chaosRy = 17 * a + 16 * b + ptrX * 5.5;
    const chaosRx = 6 * a + 12 * b - ptrY * 4.0;
    const chaosOpacity = 1 - 0.62 * b;
    const chaosTransform =
      `translate3d(${chaosTxPct.toFixed(3)}%, ${chaosTyPct.toFixed(3)}%, ${chaosZ.toFixed(1)}px) ` +
      `rotateX(${chaosRx.toFixed(2)}deg) rotateY(${chaosRy.toFixed(2)}deg) ` +
      `scale(${chaosScale.toFixed(4)})`;

    if (planeL1) {
      planeL1.style.transform = chaosTransform;
      planeL1.style.opacity = chaosOpacity.toFixed(3);
    }
    if (planeD1) {
      planeD1.style.transform = chaosTransform;
      planeD1.style.opacity = chaosOpacity.toFixed(3);
    }

    // 5. Layer 2 — Calibration Prism & Route (Optical Fulcrum Hinge)
    const prismScale = 1 + 0.08 * a + 0.1 * b;
    const prismZ = 18 * a + 28 * b;
    const prismTxPct = ((-10 * a + 14 * b + ptrX * 4) / 1344) * 100;
    const prismTyPct = ((-6 * b + ptrY * 3) / 756) * 100;
    const prismRy = -18 * a + 32 * b + ptrX * 7.0;
    const prismRx = 10 * a - 4 * b - ptrY * 5.0;
    const prismTransform =
      `translate3d(${prismTxPct.toFixed(3)}%, ${prismTyPct.toFixed(3)}%, ${prismZ.toFixed(1)}px) ` +
      `rotateX(${prismRx.toFixed(2)}deg) rotateY(${prismRy.toFixed(2)}deg) ` +
      `scale(${prismScale.toFixed(4)})`;

    if (planeL2) planeL2.style.transform = prismTransform;
    if (planeD2) planeD2.style.transform = prismTransform;

    // 6. Layer 3 — Verified Manuscript Folios (Far Anchor -> Foreground Clarity)
    const foliosScale = 1 - 0.34 * a + 0.68 * b;
    const foliosZ = -150 * a + 300 * b;
    const foliosTxSvg = -34 * a - 102 * b + ptrX * 15;
    const foliosTySvg = 32 * a - 48 * b + ptrY * 9;
    const foliosTxPct = (foliosTxSvg / 1344) * 100;
    const foliosTyPct = (foliosTySvg / 756) * 100;
    const foliosRy = -26 * a + 22 * b + ptrX * 6.0;
    const foliosRx = 14 * a - 12 * b - ptrY * 4.5;
    const foliosOpacity = 1 - 0.3 * a + 0.3 * b;
    const foliosTransform =
      `translate3d(${foliosTxPct.toFixed(3)}%, ${foliosTyPct.toFixed(3)}%, ${foliosZ.toFixed(1)}px) ` +
      `rotateX(${foliosRx.toFixed(2)}deg) rotateY(${foliosRy.toFixed(2)}deg) ` +
      `scale(${foliosScale.toFixed(4)})`;

    if (planeL3) {
      planeL3.style.transform = foliosTransform;
      planeL3.style.opacity = foliosOpacity.toFixed(3);
    }
    if (planeD3) {
      planeD3.style.transform = foliosTransform;
      planeD3.style.opacity = foliosOpacity.toFixed(3);
    }

    // 7. Optical specular refraction sweep across the prism facets
    const specX = (prismRy * 11).toFixed(1);
    const specY = (-prismRx * 8).toFixed(1);
    if (specularLight) specularLight.style.transform = `translate3d(${specX}px, ${specY}px, 2px)`;
    if (specularDark) specularDark.style.transform = `translate3d(${specX}px, ${specY}px, 2px)`;

    // 8. Live SVG perspective projection locked 1:1 to 1344x756 canonical coordinates
    const projEnvelope = smoothstep(0.03, 0.16, p) * (1 - smoothstep(0.92, 1.0, p));
    const leftQuad = computeProjectedQuad(
      337 + chaosTxSvg,
      378 + chaosTySvg,
      206,
      222,
      chaosScale,
      chaosRy,
      chaosRx
    );
    const rightQuad = computeProjectedQuad(
      1074 + foliosTxSvg,
      378 + foliosTySvg,
      166,
      230,
      foliosScale,
      foliosRy,
      foliosRx
    );
    updateProjectionGeometry(projEnvelope * 0.92, leftQuad, rightQuad);

    // 9. Whisper-thin 2px scroll hairline along bottom viewport edge
    if (scrollThreadFill) {
      scrollThreadFill.style.transform = `scaleX(${p.toFixed(4)})`;
    }
  }

  function tick(ts) {
    rafId = null;
    if (!isStageVisible || isPaused || isMobileLayout() || reducedMotionQuery.matches) return;

    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    const k = 1 - Math.exp(-9.0 * dt);
    state.scrollRatio += (state.targetScrollRatio - state.scrollRatio) * k;
    state.smoothPtrX += (state.ptrX - state.smoothPtrX) * k;
    state.smoothPtrY += (state.ptrY - state.smoothPtrY) * k;

    const settled =
      Math.abs(state.targetScrollRatio - state.scrollRatio) < 0.0008 &&
      Math.abs(state.ptrX - state.smoothPtrX) < 0.001 &&
      Math.abs(state.ptrY - state.smoothPtrY) < 0.001;

    if (settled) {
      state.scrollRatio = state.targetScrollRatio;
      state.smoothPtrX = state.ptrX;
      state.smoothPtrY = state.ptrY;
    }

    applyTransforms();

    if (!settled) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function kickLoop() {
    if (rafId === null && isStageVisible && !isPaused && !isMobileLayout() && !reducedMotionQuery.matches) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  let stageRect = null;
  function refreshRect() {
    if (stage) stageRect = stage.getBoundingClientRect();
  }

  stage?.addEventListener("pointerenter", refreshRect);
  stage?.addEventListener("pointermove", (e) => {
    if (isPaused || isMobileLayout() || reducedMotionQuery.matches) return;
    if (!stageRect) refreshRect();
    const nx = ((e.clientX - stageRect.left) / stageRect.width) * 2 - 1;
    const ny = ((e.clientY - stageRect.top) / stageRect.height) * 2 - 1;
    state.ptrX = Math.max(-1, Math.min(1, nx));
    state.ptrY = Math.max(-1, Math.min(1, ny));
    kickLoop();
  });

  stage?.addEventListener("pointerleave", () => {
    state.ptrX = 0;
    state.ptrY = 0;
    kickLoop();
  });

  function onScroll() {
    if (siteHeader) {
      siteHeader.classList.toggle("is-scrolled", window.scrollY > 28);
    }
    if (window.scrollY < 260) {
      setActiveNav(null);
    }
    if (!heroSection || isMobileLayout() || reducedMotionQuery.matches) return;
    const rect = heroSection.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    const travel = Math.max(1, heroSection.offsetHeight - vh);
    state.targetScrollRatio = clamp01(-rect.top / travel);
    if (!isPaused) {
      kickLoop();
    } else {
      // Keep hero headline/CTA reachable when returning to #top while 3D planes stay frozen
      updateHeroCopyVisibility(state.targetScrollRatio);
      if (scrollThreadFill) {
        scrollThreadFill.style.transform = `scaleX(${state.targetScrollRatio.toFixed(4)})`;
      }
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener(
    "resize",
    () => {
      if (!isMobileLayout() && navMenuBtn?.getAttribute("aria-expanded") === "true") {
        setMobileMenu(false);
      }
      refreshRect();
      onScroll();
      applyTransforms();
    },
    { passive: true }
  );

  if ("IntersectionObserver" in window && heroSection) {
    const io = new IntersectionObserver(
      (entries) => {
        isStageVisible = entries[0].isIntersecting;
        if (isStageVisible) kickLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(heroSection);
  }

  motionBtn?.addEventListener("click", () => {
    isPaused = !isPaused;
    syncPauseUI();
    if (isPaused) {
      // Freeze cleanly at current scrollRatio — zero jump, zero resurrected copy
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      state.ptrX = 0;
      state.ptrY = 0;
      state.smoothPtrX = 0;
      state.smoothPtrY = 0;
      applyTransforms();
    } else {
      onScroll();
      kickLoop();
    }
  });

  // Initial sync (zero idle rAF loop on load!)
  syncPauseUI();
  onScroll();
  state.scrollRatio = state.targetScrollRatio;
  applyTransforms();

  // =========================================================================
  // Shared WAI-ARIA Tabs Keyboard & Focus Wiring
  // =========================================================================
  function wireTablist(tablistSelector, orientation, onSelect) {
    const tablist = document.querySelector(tablistSelector);
    if (!tablist) return;
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    function activate(tab, moveFocus) {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute("aria-selected", String(selected));
        t.setAttribute("tabindex", selected ? "0" : "-1");
      });
      const panelId = tab.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel && tab.id) {
        panel.setAttribute("aria-labelledby", tab.id);
      }
      if (moveFocus) tab.focus();
      onSelect(tab);
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activate(tab, false));
      tab.addEventListener("keydown", (e) => {
        let nextIdx = null;
        const effectiveOrientation =
          orientation === "vertical" && window.innerWidth <= 980 ? "grid" : orientation;
        if (effectiveOrientation === "vertical") {
          if (e.key === "ArrowDown") nextIdx = (idx + 1) % tabs.length;
          else if (e.key === "ArrowUp") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        } else if (effectiveOrientation === "grid") {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIdx = (idx + 1) % tabs.length;
          else if (e.key === "ArrowLeft" || e.key === "ArrowUp") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        } else {
          if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
          else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        }
        if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;

        if (nextIdx !== null) {
          e.preventDefault();
          activate(tabs[nextIdx], true);
        }
      });
    });
  }

  // =========================================================================
  // Resilient Clipboard Copy Helpers (Fallback + Double-Click Safe + Aria-Live)
  // =========================================================================
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function selectElementText(el) {
    if (!el || !window.getSelection) return;
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (_) {}
  }

  const heroCopyBtn = document.getElementById("hero-copy-btn");
  let heroCopyTimer = null;
  heroCopyBtn?.addEventListener("click", async () => {
    const text = heroCopyBtn.dataset.copy || "npx skills add nestorfernando3/research-route";
    const ok = await copyText(text);
    const tag = heroCopyBtn.querySelector(".cli-copy-tag");
    const cmdText = heroCopyBtn.querySelector(".cli-cmd-text");

    if (heroCopyTimer !== null) window.clearTimeout(heroCopyTimer);
    heroCopyBtn.classList.remove("is-copied", "is-copy-error");

    if (ok) {
      heroCopyBtn.classList.add("is-copied");
      if (tag) tag.textContent = "Copied";
      announce("Install command copied to clipboard.");
    } else {
      heroCopyBtn.classList.add("is-copy-error");
      if (tag) tag.textContent = "Select";
      selectElementText(cmdText);
      announce("Clipboard access blocked. Command selected for manual copy.");
    }

    heroCopyTimer = window.setTimeout(() => {
      heroCopyBtn.classList.remove("is-copied", "is-copy-error");
      if (tag) tag.textContent = "Copy";
      heroCopyTimer = null;
    }, 2000);
  });

  // =========================================================================
  // Section 2: Pace Selector Interactive Content (Single Source of Truth)
  // =========================================================================
  const PACE_DATA = {
    step: {
      name: "Step-by-step",
      flag: "--mode step-by-step",
      summary: "You lead every decision. The skill presents two or three concrete options per turn and waits before advancing.",
      steps: [
        {
          title: "Every turn presents two or three concrete options",
          desc: "You approve venue rules, literature boundaries, and thesis framing before the agent writes a single paragraph.",
        },
        {
          title: "Section-by-section outline sign-off",
          desc: "Every analytical move and citation role is recorded incrementally in <code>BRIEF.md</code> and <code>SOURCES.md</code>.",
        },
        {
          title: "Guided triage of REFEREE.md",
          desc: "Walk through each adversarial finding in <code>REFEREE.md</code> one by one and authorize the exact blinded export.",
        },
      ],
    },
    guided: {
      name: "Guided pilot",
      flag: "--mode guided · Recommended",
      summary: "The skill drives literature, venue calibration, and drafting proactively, pausing at three high-leverage checkpoints.",
      steps: [
        {
          title: "Scope, live venue rules &amp; missing PDFs",
          desc: "Verifies the target journal's live author guidelines into <code>VENUE.json</code>, samples 3–5 recent articles, and flags any paywalled core interlocutors before drafting.",
        },
        {
          title: "Refined thesis &amp; argument skeleton",
          desc: "Applies genre-proportional substantive checks (conceptual, empirical, modeling, or review) and locks section structure before full-length prose begins.",
        },
        {
          title: "Clean-room referee report &amp; real identity",
          desc: 'Triages independent adversarial findings in <code>REFEREE.md</code> and unlocks <code class="code-flag">--mode submission</code> only after the real author supplies real metadata.',
        },
      ],
    },
    autonomous: {
      name: "Autonomous draft",
      flag: "--mode autonomous",
      summary: "Runs end-to-end with explicit [PLACEHOLDER] tags and DRAFT status, never inventing authors, ORCIDs, or approvals.",
      steps: [
        {
          title: "End-to-end execution with strict honesty guards",
          desc: "Completes live venue calibration, open citation-graph research, drafting, linting, and clean-room review without pausing.",
        },
        {
          title: "Explicit [BLOCKED] &amp; [PLACEHOLDER] tags",
          desc: "Paywalled core works are marked <code>[BLOCKED: full text required]</code> instead of faking readings; author, ORCID, and grant fields remain explicit placeholders.",
        },
        {
          title: "Locked to DRAFT until human review",
          desc: '<code>check.py</code> blocks <code class="code-flag">--mode submission</code> automatically until every placeholder is replaced by real human metadata.',
        },
      ],
    },
  };

  const cpRail = document.getElementById("checkpoint-rail");

  function renderPace(paceKey) {
    const mode = PACE_DATA[paceKey] || PACE_DATA.guided;
    if (!cpRail) return;
    const isGuided = paceKey === "guided";
    const itemsHtml = mode.steps
      .map(
        (item, i) => `
          <div class="cp-item">
            <div class="cp-node" aria-hidden="true">${i + 1}</div>
            <div>
              <h4>${item.title}</h4>
              <p>${item.desc}</p>
            </div>
          </div>`
      )
      .join("");

    cpRail.innerHTML = `
      <div class="cp-rail-head">
        <span class="cp-rail-mode">${mode.name}</span>
        <span class="cp-rail-flag${isGuided ? " is-guided" : ""}">${mode.flag}</span>
        <p class="cp-rail-summary">${mode.summary}</p>
      </div>
      <div class="cp-items">${itemsHtml}</div>`;
  }

  wireTablist(".pace-tabs", "horizontal", (tab) => {
    renderPace(tab.dataset.pace);
  });
  renderPace("guided");

  // =========================================================================
  // Section 3: Linter Scenario Switcher (Exact Authentic check.py Output)
  // =========================================================================
  const LINTER_DATA = {
    anachronism: {
      title: "check.py audit · QSS Citation & ORCID",
      summary: "Quantitative Science Studies (QSS): catches a 2023 event cited to a 2020 paper, broken section refs, and a failed ISO 7064 check digit.",
      status: "3 ERRORS",
      pass: false,
      cmd: "python3 <skill-dir>/scripts/check.py audit ./qss-study --mode draft --live",
      issues: [
        {
          sev: "error",
          code: "anachronistic-citation",
          loc: "manuscript/paper.md",
          msg: "Event year 2023 ('Crossref's 2023 acquisition of Retraction Watch') cited to @hendricks2020 (published 2020).",
        },
        {
          sev: "error",
          code: "invalid-section-ref",
          loc: "manuscript/paper.md",
          msg: "References 'Section 8' but manuscript defines only Sections 1–2.",
        },
        {
          sev: "error",
          code: "invalid-orcid",
          loc: "manuscript/paper.md",
          msg: "ORCID 0000-0002-7419-382X failed ISO 7064 Mod 11-2 check digit validation.",
        },
      ],
    },
    abstract: {
      title: "check.py audit · RES Paywalled Source",
      summary: "Revista Española de Sociología (RES): blocks verbatim quotes and page locators on unread paywalled books, plus the Josiah Carberry dummy ORCID.",
      status: "4 ERRORS · 2 WARNINGS",
      pass: false,
      cmd: "python3 <skill-dir>/scripts/check.py audit ./res-study --mode draft",
      issues: [
        {
          sev: "error",
          code: "abstract-core-interlocutor",
          loc: "SOURCES.md",
          msg: "@fricker2007 is marked core_interlocutor with access_level=abstract_only. Full text required.",
        },
        {
          sev: "error",
          code: "abstract-locator",
          loc: "manuscript/paper.md",
          msg: "Page locator 'p. 155' cited on an abstract_only source (@fricker2007).",
        },
        {
          sev: "error",
          code: "abstract-quotation",
          loc: "manuscript/paper.md",
          msg: "Verbatim quote cited on line referencing an abstract_only source (@fricker2007).",
        },
        {
          sev: "error",
          code: "dummy-orcid",
          loc: "manuscript/paper.md",
          msg: "Blocked known test ORCID 0000-0002-1825-0097 (Josiah Carberry).",
        },
        {
          sev: "warn",
          code: "abstract-limit-exceeded",
          loc: "VENUE.json",
          msg: "Resumen exceeds declared journal abstract word cap.",
        },
        {
          sev: "warn",
          code: "keywords-too-many",
          loc: "VENUE.json",
          msg: "6 keywords supplied (RES venue max: 5).",
        },
      ],
    },
    venue: {
      title: "check.py audit · RIS Venue Rules",
      summary: "Revista Internacional de Sociología (RIS): enforces all-inclusive word caps, title-keyword overlap bans, forbidden numbering, and leaked script filenames.",
      status: "4 ERRORS",
      pass: false,
      cmd: "python3 <skill-dir>/scripts/check.py audit ./ris-study --mode draft",
      issues: [
        {
          sev: "error",
          code: "word-limit-exceeded",
          loc: "VENUE.json",
          msg: "All-inclusive manuscript word count exceeds declared journal limit.",
        },
        {
          sev: "error",
          code: "keyword-in-title",
          loc: "manuscript/paper.md",
          msg: "Keyword 'acceso abierto diamante' overlaps title (keywords_allow_title_overlap=false).",
        },
        {
          sev: "error",
          code: "forbidden-section-numbering",
          loc: "manuscript/paper.md",
          msg: "Heading '## 1. Introducción' violates venue rule section_numbering=forbidden.",
        },
        {
          sev: "error",
          code: "internal-leak",
          loc: "manuscript/paper.md",
          msg: "Internal script identifier `analyze_paper4.py` leaked into manuscript prose.",
        },
      ],
    },
    clean: {
      title: "check.py export & audit · Blind Submission",
      summary: "Strips author disclosures and scrubs docProps/core.xml metadata cleanly via pandoc before submission.",
      status: "READY · 0 ERRORS",
      pass: true,
      cmd: "python3 <skill-dir>/scripts/check.py export ./study --blind --to docx,tex",
      issues: [
        {
          sev: "ok",
          code: "blind-disclosures-stripped",
          loc: "release/manuscript.docx",
          msg: "Removed &lt;!-- BEGIN DISCLOSURES --&gt; block and author frontmatter before compilation.",
        },
        {
          sev: "ok",
          code: "docx-core-xml-scrubbed",
          loc: "docProps/core.xml",
          msg: "Verified creator and lastModifiedBy XML elements are completely empty.",
        },
        {
          sev: "ok",
          code: "submission-gate-passed",
          loc: "release/manuscript.docx",
          msg: "Zero unresolved placeholders, valid venue compliance, clean BibTeX &amp; citations.",
        },
      ],
    },
  };

  const termTitle = document.getElementById("term-title");
  const termStatus = document.getElementById("term-status");
  const termBody = document.getElementById("term-body");

  function renderScenario(key) {
    const data = LINTER_DATA[key] || LINTER_DATA.anachronism;
    if (termTitle) termTitle.textContent = data.title;
    if (termStatus) {
      termStatus.textContent = data.status;
      termStatus.className = `terminal-status ${data.pass ? "is-pass" : "is-fail"}`;
    }
    if (termBody) {
      const blocks = data.issues
        .map((it) => {
          const sevCls = it.sev === "ok" ? "term-sev-ok" : it.sev === "warn" ? "term-sev-warn" : "term-sev-err";
          const label = it.sev === "ok" ? "PASS" : it.sev === "warn" ? "WARN" : "ERROR";
          return `
            <div class="term-issue">
              <div class="term-issue-head">
                <span class="${sevCls}">[${label}] ${it.code}</span>
                <span class="term-loc">${it.loc}</span>
              </div>
              <div class="term-issue-msg">${it.msg}</div>
            </div>`;
        })
        .join("");

      const safeCmd = data.cmd.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      termBody.innerHTML = `<p class="term-summary-mobile">${data.summary}</p><pre class="term-cmd"><b>$</b> ${safeCmd}</pre>${blocks}`;
      termBody.scrollTop = 0;
    }
  }

  wireTablist(".linter-scenarios", "vertical", (tab) => {
    renderScenario(tab.dataset.scenario);
  });
  renderScenario("anachronism");

  // =========================================================================
  // Section 5: Install Method Switcher & Quickstart Copy Buttons
  // =========================================================================
  const INSTALL_SNIPPETS = {
    cli: "npx skills add nestorfernando3/research-route",
    global: "npx skills add nestorfernando3/research-route -g",
    manual: `mkdir -p ~/.local/share ~/.agents/skills
git clone https://github.com/nestorfernando3/research-route.git \\
  ~/.local/share/research-route
ln -s ~/.local/share/research-route/skills/research-route \\
  ~/.agents/skills/research-route`,
  };

  const installCode = document.getElementById("install-code");
  const installCopyBtn = document.getElementById("install-copy-btn");
  const installFeedback = document.getElementById("install-copy-feedback");
  const manualPathsNote = document.getElementById("manual-paths-note");
  const DEFAULT_INSTALL_COPY_LABEL = "Copy command";
  let installCopyTimer = null;

  wireTablist(".harness-tabs", "horizontal", (tab) => {
    const key = tab.dataset.harness;
    if (installCode) {
      installCode.textContent = INSTALL_SNIPPETS[key] || INSTALL_SNIPPETS.cli;
    }
    if (manualPathsNote) {
      manualPathsNote.hidden = key !== "manual";
    }
    if (installFeedback) {
      installFeedback.textContent = "";
      installFeedback.classList.remove("is-error");
    }
  });

  installCopyBtn?.addEventListener("click", async () => {
    const text = installCode?.textContent || INSTALL_SNIPPETS.cli;
    const ok = await copyText(text);

    if (installCopyTimer !== null) window.clearTimeout(installCopyTimer);

    if (ok) {
      installCopyBtn.textContent = "Copied!";
      if (installFeedback) {
        installFeedback.textContent = "Copied to clipboard.";
        installFeedback.classList.remove("is-error");
      }
      announce("Install command copied to clipboard.");
    } else {
      installCopyBtn.textContent = "Copy failed";
      selectElementText(installCode);
      if (installFeedback) {
        installFeedback.textContent = "Clipboard blocked — command selected for manual copy.";
        installFeedback.classList.add("is-error");
      }
      announce("Clipboard access blocked. Command selected for manual copy.");
    }

    installCopyTimer = window.setTimeout(() => {
      installCopyBtn.textContent = DEFAULT_INSTALL_COPY_LABEL;
      if (installFeedback) {
        installFeedback.textContent = "";
        installFeedback.classList.remove("is-error");
      }
      installCopyTimer = null;
    }, ok ? 2000 : 4000);
  });

  // One-click copy buttons across Agent Prompt & Quickstart CLI rows
  const qsCopyButtons = Array.from(document.querySelectorAll(".qs-copy-btn[data-copy-target]"));
  const qsTimers = new WeakMap();

  qsCopyButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetEl = document.getElementById(btn.dataset.copyTarget);
      if (!targetEl) return;
      const text = targetEl.textContent.trim();
      const ok = await copyText(text);

      const prevTimer = qsTimers.get(btn);
      if (prevTimer) window.clearTimeout(prevTimer);
      btn.classList.remove("is-copied", "is-copy-error");

      if (ok) {
        btn.classList.add("is-copied");
        btn.textContent = "Copied";
        announce("Command copied to clipboard.");
      } else {
        btn.classList.add("is-copy-error");
        btn.textContent = "Select";
        selectElementText(targetEl);
        announce("Clipboard access blocked. Command selected for manual copy.");
      }

      const nextTimer = window.setTimeout(() => {
        btn.classList.remove("is-copied", "is-copy-error");
        btn.textContent = "Copy";
        qsTimers.delete(btn);
      }, ok ? 2000 : 3500);
      qsTimers.set(btn, nextTimer);
    });
  });
})();
