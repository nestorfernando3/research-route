/* ==========================================================================
   Research Route V3 — 3D Depth Hero Engine & Interactive Controls
   Performance contract:
   - Animates ONLY GPU-composited `transform` (never inherited CSS variables or layout props)
   - Stops rAF automatically when spring settles or stage is offscreen
   - Full prefers-reduced-motion + manual pause support
   ========================================================================== */

(() => {
  "use strict";

  const root = document.documentElement;
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  // --- Theme Switcher (Editorial Paper <-> Night Study) ---
  const themeBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");

  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeLabel) {
      themeLabel.textContent = theme === "dark" ? "Night Study" : "Paper";
    }
    try {
      localStorage.setItem("rr-theme", theme);
    } catch (_) {}
  }

  try {
    const saved = localStorage.getItem("rr-theme");
    if (saved === "dark" || saved === "light") setTheme(saved);
  } catch (_) {}

  themeBtn?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(next);
  });

  // =========================================================================
  // Layered Reciprocating Perspective Hero Engine
  // - Pure GPU-composited `transform` + `opacity` on independent anchored layers
  // - Dynamic hairline vanishing-point rays + 5 stepped interpolated planes
  // - Zero dashboard chrome; pauses completely when offscreen or reduced-motion
  // =========================================================================
  const siteHeader = document.getElementById("site-header");
  const heroSection = document.getElementById("top");
  const heroCopyLayer = document.getElementById("hero-copy-layer");
  const heroScrimTop = document.getElementById("hero-scrim-top");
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
    t: 0,
  };

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function syncPauseUI() {
    if (!stage || !motionBtn) return;
    stage.classList.toggle("motion-paused", isPaused);
    motionBtn.setAttribute("aria-pressed", String(isPaused));
    motionBtn.textContent = isPaused ? "Resume motion" : "Pause motion";
  }

  // Project a 3D-tilted bounding quad into 1344x756 SVG space so vanishing rays match layer transforms
  function computeProjectedQuad(cx, cy, hw, hh, scale, ryDeg, rxDeg) {
    const radY = (ryDeg * Math.PI) / 180;
    const radX = (rxDeg * Math.PI) / 180;
    const w = hw * scale * Math.max(0.45, Math.cos(radY));
    const h = hh * scale * Math.max(0.55, Math.cos(radX));
    // Perspective foreshortening: edge turned toward viewer grows taller, far edge tapers
    const taper = Math.sin(radY) * 0.16;
    const hLeft = h * (1 - taper);
    const hRight = h * (1 + taper);
    const skewY = Math.sin(radY) * Math.sin(radX) * 28 * scale;

    return [
      [cx - w, cy - hLeft - skewY],  // top-left
      [cx + w, cy - hRight + skewY], // top-right
      [cx + w, cy + hRight + skewY], // bottom-right
      [cx - w, cy + hLeft - skewY],  // bottom-left
    ];
  }

  function quadToPoints(quad) {
    return quad.map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
  }

  function updateProjectionGeometry(activeOpacity, leftQuad, rightQuad) {
    if (!projectionSvg) return;
    projectionSvg.style.opacity = activeOpacity.toFixed(3);
    if (activeOpacity < 0.005) return;

    // 4 dotted vanishing-point rays connecting corresponding corners
    for (let i = 0; i < 4; i++) {
      const ray = projRays[i];
      if (!ray) continue;
      ray.setAttribute("x1", leftQuad[i][0].toFixed(1));
      ray.setAttribute("y1", leftQuad[i][1].toFixed(1));
      ray.setAttribute("x2", rightQuad[i][0].toFixed(1));
      ray.setAttribute("y2", rightQuad[i][1].toFixed(1));
    }

    // 5 stepped interpolated geometric planes telescoping between Chaos and Folios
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

    // Subtle anchor bounding frames + 6x6 corner fiducial squares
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

  function applyTransforms() {
    const p = isPaused ? 0 : state.scrollRatio;
    const isNarrow = window.innerWidth <= 720;
    const mob = isNarrow ? 0.68 : 1.0;

    // Two reciprocating scroll beats:
    // Beat A (p: 0.00 -> 0.44): Chaos looms close into foreground while Folios compress far away
    // Beat B (p: 0.40 -> 0.90): Perspective inverts through the prism — Chaos recedes small, Folios surge forward
    const a = smoothstep(0.0, 0.44, p);
    const b = smoothstep(0.4, 0.9, p);
    const ptrX = isPaused ? 0 : state.smoothPtrX;
    const ptrY = isPaused ? 0 : state.smoothPtrY;

    // Subtle ambient float only when unpaused
    const floatY = isPaused ? 0 : Math.sin(state.t * 1.05) * 3.0;
    const floatX = isPaused ? 0 : Math.cos(state.t * 0.78) * 2.0;

    // 1. Editorial copy & top scrim glide away cleanly so negative space frames the inversion
    if (heroCopyLayer) {
      const copyFade = isPaused ? 1 : 1 - smoothstep(0.02, 0.28, p);
      const copyLift = isPaused ? 0 : -52 * smoothstep(0.0, 0.34, p);
      heroCopyLayer.style.opacity = copyFade.toFixed(3);
      heroCopyLayer.style.transform = `translate3d(0, ${copyLift.toFixed(2)}px, 0)`;
      heroCopyLayer.classList.toggle("is-receded", copyFade < 0.2);
      if (heroScrimTop) {
        heroScrimTop.style.opacity = Math.max(0.12, copyFade).toFixed(3);
      }
    }

    // 2. Lift the 16:9 optical frame smoothly into viewport center as copy exits
    if (artFrame) {
      const centerLift = isPaused ? 0 : (isNarrow ? -145 : -68) * smoothstep(0.03, 0.36, p);
      artFrame.style.transform = `translate3d(-50%, calc(-50% + ${centerLift.toFixed(2)}px), 0)`;
    }

    // 3. Ground-plane archival grid tilts & swings across the vanishing horizon
    const gridRx = (18 * a + 10 * b) * mob - ptrY * 2.2;
    const gridRy = (-12 * a + 24 * b) * mob + ptrX * 2.8;
    const gridZ = -80 - 50 * a;
    const gridTransform =
      `translate3d(0, 0, ${gridZ.toFixed(1)}px) scale(1.56) ` +
      `rotateX(${gridRx.toFixed(2)}deg) rotateY(${gridRy.toFixed(2)}deg)`;
    if (planeL0) planeL0.style.transform = gridTransform;
    if (planeD0) planeD0.style.transform = gridTransform;

    // 4. Layer 1 — Chaos Threads (Lead in Beat A -> Collapses into far vanishing point in Beat B)
    // Coordinates are defined in 1344x756 canonical space and converted to % for scale-invariant lock at all widths
    const chaosScale = 1 + (0.3 * a - 0.72 * b) * (isNarrow ? 0.85 : 1.0);
    const chaosZ = (110 * a - 285 * b) * mob;
    const chaosTxSvg = (36 * a + 98 * b) + floatX + ptrX * -14;
    const chaosTySvg = (-18 * a + 56 * b) + floatY + ptrY * -9;
    const chaosTxPct = (chaosTxSvg / 1344) * 100;
    const chaosTyPct = (chaosTySvg / 756) * 100;
    const chaosRy = (17 * a + 16 * b) * mob + ptrX * 5.5;
    const chaosRx = (6 * a + 12 * b) * mob - ptrY * 4.0;
    const chaosOpacity = 1 - 0.62 * b;

    if (planeL1) {
      planeL1.style.transform =
        `translate3d(${chaosTxPct.toFixed(3)}%, ${chaosTyPct.toFixed(3)}%, ${chaosZ.toFixed(1)}px) ` +
        `rotateX(${chaosRx.toFixed(2)}deg) rotateY(${chaosRy.toFixed(2)}deg) ` +
        `scale(${chaosScale.toFixed(4)})`;
      planeL1.style.opacity = chaosOpacity.toFixed(3);
    }
    if (planeD1) {
      planeD1.style.transform =
        `translate3d(${(chaosTxPct / 1.48).toFixed(3)}%, ${(chaosTyPct / 1.48).toFixed(3)}%, ${(chaosZ * 0.72).toFixed(1)}px) ` +
        `rotateX(${chaosRx.toFixed(2)}deg) rotateY(${chaosRy.toFixed(2)}deg) ` +
        `scale(${chaosScale.toFixed(4)})`;
      planeD1.style.opacity = chaosOpacity.toFixed(3);
    }

    // 5. Layer 2 — Calibration Prism & Route (Optical Fulcrum Hinge)
    const prismScale = 1 + (0.08 * a + 0.1 * b) * (isNarrow ? 0.8 : 1.0);
    const prismZ = (18 * a + 28 * b) * mob;
    const prismTxPct = ((-10 * a + 14 * b + ptrX * 4) / 1344) * 100;
    const prismTyPct = ((-6 * b + ptrY * 3) / 756) * 100;
    const prismRy = (-18 * a + 32 * b) * mob + ptrX * 7.0;
    const prismRx = (10 * a - 4 * b) * mob - ptrY * 5.0;

    if (planeL2) {
      planeL2.style.transform =
        `translate3d(${prismTxPct.toFixed(3)}%, ${prismTyPct.toFixed(3)}%, ${prismZ.toFixed(1)}px) ` +
        `rotateX(${prismRx.toFixed(2)}deg) rotateY(${prismRy.toFixed(2)}deg) ` +
        `scale(${prismScale.toFixed(4)})`;
    }
    if (planeD2) {
      planeD2.style.transform =
        `translate3d(${(prismTxPct / 1.48).toFixed(3)}%, ${(prismTyPct / 1.48).toFixed(3)}%, ${(prismZ * 0.72).toFixed(1)}px) ` +
        `rotateX(${prismRx.toFixed(2)}deg) rotateY(${prismRy.toFixed(2)}deg) ` +
        `scale(${prismScale.toFixed(4)})`;
    }

    // 6. Layer 3 — Verified Manuscript Folios (Far Anchor in Beat A -> Surges to Foreground in Beat B)
    const foliosScale = 1 + (-0.34 * a + 0.68 * b) * (isNarrow ? 0.85 : 1.0);
    const foliosZ = (-150 * a + 300 * b) * mob;
    const foliosTxSvg = (-34 * a - 102 * b) + ptrX * 15;
    const foliosTySvg = (32 * a - 48 * b) + ptrY * 9;
    const foliosTxPct = (foliosTxSvg / 1344) * 100;
    const foliosTyPct = (foliosTySvg / 756) * 100;
    const foliosRy = (-26 * a + 22 * b) * mob + ptrX * 6.0;
    const foliosRx = (14 * a - 12 * b) * mob - ptrY * 4.5;
    const foliosOpacity = 1 - 0.3 * a + 0.3 * b;

    if (planeL3) {
      planeL3.style.transform =
        `translate3d(${foliosTxPct.toFixed(3)}%, ${foliosTyPct.toFixed(3)}%, ${foliosZ.toFixed(1)}px) ` +
        `rotateX(${foliosRx.toFixed(2)}deg) rotateY(${foliosRy.toFixed(2)}deg) ` +
        `scale(${foliosScale.toFixed(4)})`;
      planeL3.style.opacity = foliosOpacity.toFixed(3);
    }
    if (planeD3) {
      planeD3.style.transform =
        `translate3d(${(foliosTxPct / 1.48).toFixed(3)}%, ${(foliosTyPct / 1.48).toFixed(3)}%, ${(foliosZ * 0.72).toFixed(1)}px) ` +
        `rotateX(${foliosRx.toFixed(2)}deg) rotateY(${foliosRy.toFixed(2)}deg) ` +
        `scale(${foliosScale.toFixed(4)})`;
      planeD3.style.opacity = foliosOpacity.toFixed(3);
    }

    // 7. Optical specular refraction sweep across the prism facets
    const specX = (prismRy * 11).toFixed(1);
    const specY = (-prismRx * 8).toFixed(1);
    if (specularLight) specularLight.style.transform = `translate3d(${specX}px, ${specY}px, 2px)`;
    if (specularDark) specularDark.style.transform = `translate3d(${specX}px, ${specY}px, 2px)`;

    // 8. Live SVG perspective projection (dotted rays + 5 stepped geometric planes locked to canonical 1344x756)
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
    if (!isStageVisible) return;

    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    if (!isPaused) state.t += dt;

    // Smooth frame-rate independent spring damping
    const k = 1 - Math.exp(-8.8 * dt);
    state.scrollRatio += (state.targetScrollRatio - state.scrollRatio) * k;
    state.smoothPtrX += (state.ptrX - state.smoothPtrX) * k;
    state.smoothPtrY += (state.ptrY - state.smoothPtrY) * k;

    applyTransforms();

    const settled =
      isPaused &&
      Math.abs(state.targetScrollRatio - state.scrollRatio) < 0.002 &&
      Math.abs(state.ptrX - state.smoothPtrX) < 0.002 &&
      Math.abs(state.ptrY - state.smoothPtrY) < 0.002;

    if (!settled) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function kickLoop() {
    if (rafId === null && isStageVisible) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  // Subtle pointer parallax layered cleanly onto the scroll perspective
  let stageRect = null;
  function refreshRect() {
    if (stage) stageRect = stage.getBoundingClientRect();
  }

  stage?.addEventListener("pointerenter", refreshRect);
  stage?.addEventListener("pointermove", (e) => {
    if (isPaused) return;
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
    if (!heroSection) return;
    const rect = heroSection.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    const travel = Math.max(1, heroSection.offsetHeight - vh);
    state.targetScrollRatio = clamp01(-rect.top / travel);
    kickLoop();
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener(
    "resize",
    () => {
      refreshRect();
      onScroll();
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
    applyTransforms();
    kickLoop();
  });

  // Initial sync (clean on fresh load or mid-page reload)
  syncPauseUI();
  onScroll();
  state.scrollRatio = state.targetScrollRatio;
  applyTransforms();
  if (!isPaused) kickLoop();

  // =========================================================================
  // Copy Helpers
  // =========================================================================
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      return false;
    }
  }

  const heroCopyBtn = document.getElementById("hero-copy-btn");
  heroCopyBtn?.addEventListener("click", async () => {
    const text = heroCopyBtn.dataset.copy || "npx skills add nestorfernando3/research-route";
    await copyText(text);
    heroCopyBtn.classList.add("is-copied");
    const tag = heroCopyBtn.querySelector(".cli-copy-tag");
    if (tag) tag.textContent = "Copied";
    window.setTimeout(() => {
      heroCopyBtn.classList.remove("is-copied");
      if (tag) tag.textContent = "Copy";
    }, 1800);
  });

  // =========================================================================
  // Section 2: Pace Selector Interactive Content
  // =========================================================================
  const PACE_DATA = {
    step: [
      {
        title: "Every turn presents 2–3 concrete options",
        desc: "You choose venue rules, literature boundaries, and thesis framing before the agent writes a single paragraph.",
        active: true,
      },
      {
        title: "Section-by-section outline sign-off",
        desc: "Every analytical move and citation role is approved incrementally in BRIEF.md and SOURCES.md.",
        active: false,
      },
      {
        title: "Guided triage of REFEREE.md",
        desc: "Walk through each adversarial finding one by one and authorize the exact final blind export.",
        active: false,
      },
    ],
    guided: [
      {
        title: "Checkpoint 1 · Scope, live venue rules & missing PDFs",
        desc: "Verifies live author guidelines into VENUE.json, calibrates against 3–5 recent articles, and asks you for any paywalled core interlocutors.",
        active: true,
      },
      {
        title: "Checkpoint 2 · Refined thesis & argument skeleton",
        desc: "Applies genre-proportional substantive checks (conceptual, empirical, modeling, or review) and confirms section plan before drafting prose.",
        active: false,
      },
      {
        title: "Checkpoint 3 · Clean-room referee & real identity",
        desc: "Runs the isolated adversarial referee pass, repairs defects, and unlocks --mode submission only after real author metadata is supplied.",
        active: false,
      },
    ],
    autonomous: [
      {
        title: "End-to-end execution with strict honesty guards",
        desc: "Completes venue audit, open citation-graph research, drafting, linting, and clean-room referee audit without pausing.",
        active: false,
      },
      {
        title: "Explicit [BLOCKED] & [PLACEHOLDER] tags",
        desc: "Paywalled core works are marked [BLOCKED: full text required] instead of faking readings; author, ORCID, and grant fields stay explicit placeholders.",
        active: true,
      },
      {
        title: "Locked to DRAFT — PENDING HUMAN REVIEW",
        desc: "check.py blocks --mode submission automatically until every placeholder is replaced by real human data.",
        active: false,
      },
    ],
  };

  const paceBtns = Array.from(document.querySelectorAll(".pace-card"));
  const cpRail = document.getElementById("checkpoint-rail");

  paceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const pace = btn.dataset.pace;
      paceBtns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      const items = PACE_DATA[pace] || PACE_DATA.guided;
      if (cpRail) {
        cpRail.innerHTML = items
          .map(
            (item, i) => `
          <div class="cp-item ${item.active ? "is-active" : ""}">
            <div class="cp-node">${i + 1}</div>
            <div>
              <h4>${item.title}</h4>
              <p>${item.desc}</p>
            </div>
          </div>`
          )
          .join("");
      }
    });
  });

  // =========================================================================
  // Section 3: Linter Scenario Switcher (Authentic check.py output)
  // =========================================================================
  const LINTER_DATA = {
    anachronism: {
      title: "check.py audit — P1 (Quantitative Science Studies)",
      status: "3 BLOCKING ERRORS",
      pass: false,
      cmd: "python3 skills/research-route/scripts/check.py audit ./p1 --mode draft --live",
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
      title: "check.py audit — P2 (Revista Española de Sociología)",
      status: "6 BLOCKING ERRORS",
      pass: false,
      cmd: "python3 skills/research-route/scripts/check.py audit ./p2 --mode draft",
      issues: [
        {
          sev: "error",
          code: "abstract-core-interlocutor",
          loc: "SOURCES.md",
          msg: "@fricker2007 is marked core_interlocutor with access_level=abstract_only. Full text required.",
        },
        {
          sev: "error",
          code: "abstract-quotation / abstract-locator",
          loc: "manuscript/paper.md",
          msg: "Verbatim quote and page locator 'p. 155' cited on an abstract_only source (@fricker2007).",
        },
        {
          sev: "error",
          code: "dummy-orcid",
          loc: "manuscript/paper.md",
          msg: "Blocked known test ORCID 0000-0002-1825-0097 (Josiah Carberry).",
        },
        {
          sev: "warn",
          code: "abstract-limit-exceeded / keywords-too-many",
          loc: "VENUE.json",
          msg: "Abstract exceeds venue cap; 6 keywords supplied (venue max: 5).",
        },
      ],
    },
    venue: {
      title: "check.py audit — P4 (Revista Internacional de Sociología)",
      status: "4 BLOCKING ERRORS",
      pass: false,
      cmd: "python3 skills/research-route/scripts/check.py audit ./p4 --mode draft",
      issues: [
        {
          sev: "error",
          code: "word-limit-exceeded",
          loc: "VENUE.json (all_inclusive)",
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
      title: "check.py export & audit — Blind Submission Artifact",
      status: "READY · 0 ERRORS",
      pass: true,
      cmd: "python3 skills/research-route/scripts/check.py export ./study --blind --to docx,tex && check.py audit ./study --artifact release/manuscript.docx --mode submission",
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
          msg: "Zero unresolved placeholders, valid venue compliance, clean BibTeX & citations.",
        },
      ],
    },
  };

  const termTitle = document.getElementById("term-title");
  const termStatus = document.getElementById("term-status");
  const termBody = document.getElementById("term-body");
  const scenarioBtns = Array.from(document.querySelectorAll(".scenario-btn"));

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
          const cls = it.sev === "ok" ? "is-ok" : it.sev === "warn" ? "is-warn" : "";
          const sevCls = it.sev === "ok" ? "term-sev-ok" : it.sev === "warn" ? "term-sev-warn" : "term-sev-err";
          const label = it.sev === "ok" ? "PASS" : it.sev === "warn" ? "WARN" : "ERROR";
          return `
            <div class="term-issue ${cls}">
              <div class="term-issue-head">
                <span class="${sevCls}">[${label}] ${it.code}</span>
                <span>${it.loc}</span>
              </div>
              <div class="term-issue-msg">${it.msg}</div>
            </div>`;
        })
        .join("");

      termBody.innerHTML = `<p class="term-cmd"><b>$</b> ${data.cmd}</p>${blocks}`;
    }
  }

  scenarioBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      scenarioBtns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      renderScenario(btn.dataset.scenario);
    });
  });

  renderScenario("anachronism");

  // =========================================================================
  // Section 5: Install Method Switcher
  // =========================================================================
  const INSTALL_SNIPPETS = {
    cli: "npx skills add nestorfernando3/research-route",
    global: "npx skills add nestorfernando3/research-route -g",
    manual: `git clone https://github.com/nestorfernando3/research-route.git ~/.local/share/research-route
ln -s ~/.local/share/research-route/skills/research-route ~/.agents/skills/research-route`,
    quickstart: `python3 skills/research-route/scripts/check.py init ./my-paper --title "Working Title" --language es --mode guided
python3 skills/research-route/scripts/check.py audit ./my-paper --mode draft --live
python3 skills/research-route/scripts/check.py export ./my-paper --blind --to docx,tex`,
  };

  const harnessBtns = Array.from(document.querySelectorAll(".harness-btn"));
  const installCode = document.getElementById("install-code");
  const installCopyBtn = document.getElementById("install-copy-btn");

  harnessBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      harnessBtns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      if (installCode) {
        installCode.textContent = INSTALL_SNIPPETS[btn.dataset.harness] || INSTALL_SNIPPETS.cli;
      }
    });
  });

  installCopyBtn?.addEventListener("click", async () => {
    const text = installCode?.textContent || INSTALL_SNIPPETS.cli;
    await copyText(text);
    const orig = installCopyBtn.textContent;
    installCopyBtn.textContent = "Copied!";
    window.setTimeout(() => {
      installCopyBtn.textContent = orig;
    }, 1800);
  });
})();
