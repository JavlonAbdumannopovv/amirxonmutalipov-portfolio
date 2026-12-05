(function () {
  "use strict";

  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  function prefersReducedMotion() {
    var q = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    return Boolean(q && q.matches);
  }

  /* --------------------------------------------------------------------------
   * 1. Bidirectional Scroll Reveal
   * -------------------------------------------------------------------------- */
  function initBidirectionalScrollReveal() {
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      return;
    }

    var targets = [];
    var seen = typeof Set !== "undefined" ? new Set() : null;

    function addTarget(el, delayMs) {
      if (!el) {
        return;
      }
      if (seen) {
        if (seen.has(el)) {
          return;
        }
        seen.add(el);
      }
      targets.push({ el: el, delay: delayMs || 0 });
    }

    var heroCols = document.querySelectorAll("#home .grid > div");
    for (var h = 0; h < heroCols.length; h++) {
      addTarget(heroCols[h], h * 110);
    }

    var sectionHeaders = [
      document.querySelector("#projects > div:first-child"),
      document.querySelector("#skills > div:first-child"),
      document.querySelector("#services > div:first-child")
    ];
    for (var sh = 0; sh < sectionHeaders.length; sh++) {
      addTarget(sectionHeaders[sh], 0);
    }

    var projectCards = document.querySelectorAll("#projects article");
    for (var p = 0; p < projectCards.length; p++) {
      addTarget(projectCards[p], (p % 3) * 90);
    }

    addTarget(document.querySelector("#skills .tech-marquee-wrapper"), 90);

    var serviceCards = document.querySelectorAll("#services article");
    for (var sv = 0; sv < serviceCards.length; sv++) {
      addTarget(serviceCards[sv], (sv % 3) * 85);
    }

    addTarget(document.querySelector("#contact > div"), 60);
    addTarget(document.querySelector("main + footer > div"), 40);

    if (targets.length === 0) {
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        var el = entry.target;

        if (entry.isIntersecting && entry.intersectionRatio >= 0.05) {
          el.classList.remove("is-hidden-bottom", "is-hidden-top");
          el.classList.add("is-visible");
        } else if (!entry.isIntersecting) {
          el.classList.remove("is-visible");
          if (entry.boundingClientRect.top < 0) {
            el.classList.remove("is-hidden-bottom");
            el.classList.add("is-hidden-top");
          } else {
            el.classList.remove("is-hidden-top");
            el.classList.add("is-hidden-bottom");
          }
        }
      }
    }, { threshold: [0, 0.08] });

    var viewportH = window.innerHeight || document.documentElement.clientHeight || 800;
    var initialVisible = [];

    for (var t = 0; t < targets.length; t++) {
      var item = targets[t];
      var node = item.el;
      node.classList.add("reveal-item");
      node.style.setProperty("--reveal-delay", item.delay + "ms");

      var rect = node.getBoundingClientRect();
      if (rect.top >= viewportH * 0.96) {
        node.classList.add("is-hidden-bottom");
        observer.observe(node);
      } else if (rect.bottom <= 0) {
        node.classList.add("is-hidden-top");
        observer.observe(node);
      } else {
        node.classList.add("is-hidden-bottom");
        initialVisible.push(node);
      }
    }

    if (initialVisible.length > 0) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          for (var k = 0; k < initialVisible.length; k++) {
            var vNode = initialVisible[k];
            vNode.classList.remove("is-hidden-bottom");
            vNode.classList.add("is-visible");
            observer.observe(vNode);
          }
        });
      });
    }
  }

  /* --------------------------------------------------------------------------
   * 2. Lightweight Wispy Cursor Smoke Trail (Canvas 2D)
   * -------------------------------------------------------------------------- */
  function initCursorSmoke() {
    if (prefersReducedMotion()) {
      return;
    }

    var canvas = document.getElementById("cursor-smoke-canvas");
    if (!canvas || !canvas.getContext) {
      return;
    }

    var ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    var darkTints = [[176, 160, 218], [145, 178, 214], [206, 191, 241]];
    var lightTints = [[144, 126, 190], [118, 122, 164], [169, 155, 203]];

    function buildSmokeSprite(rgb) {
      var size = 128;
      var off = document.createElement("canvas");
      off.width = size;
      off.height = size;
      var octx = off.getContext("2d");
      if (!octx) {
        return off;
      }

      var lobes = [
        { x: 64, y: 64, r: 58 },
        { x: 54, y: 58, r: 46 },
        { x: 74, y: 68, r: 44 }
      ];

      for (var i = 0; i < lobes.length; i++) {
        var lobe = lobes[i];
        var grad = octx.createRadialGradient(lobe.x, lobe.y, 0, lobe.x, lobe.y, lobe.r);
        grad.addColorStop(0, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.16)");
        grad.addColorStop(0.28, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.12)");
        grad.addColorStop(0.56, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.055)");
        grad.addColorStop(0.82, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.014)");
        grad.addColorStop(1, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0)");
        octx.fillStyle = grad;
        octx.beginPath();
        octx.arc(lobe.x, lobe.y, lobe.r, 0, Math.PI * 2);
        octx.fill();
      }

      return off;
    }

    var darkSprites = [
      buildSmokeSprite(darkTints[0]),
      buildSmokeSprite(darkTints[1]),
      buildSmokeSprite(darkTints[2])
    ];
    var lightSprites = [
      buildSmokeSprite(lightTints[0]),
      buildSmokeSprite(lightTints[1]),
      buildSmokeSprite(lightTints[2])
    ];

    var initialTheme = document.documentElement.getAttribute("data-theme") || canvas.getAttribute("data-smoke-theme") || "dark";
    var isLight = initialTheme === "light";
    var sprites = isLight ? lightSprites : darkSprites;
    canvas.setAttribute("data-smoke-theme", isLight ? "light" : "dark");
    canvas.style.mixBlendMode = isLight ? "normal" : "screen";

    var viewW = window.innerWidth || 1280;
    var viewH = window.innerHeight || 800;

    function resizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      viewW = window.innerWidth || document.documentElement.clientWidth || 1280;
      viewH = window.innerHeight || document.documentElement.clientHeight || 800;
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas, { passive: true });

    var puffs = [];
    var MAX_PUFFS = 140;
    var lastX = null;
    var lastY = null;
    var lastFrameTime = 0;
    var rafId = null;

    function spawnPuff(x, y, vx, vy) {
      if (puffs.length >= MAX_PUFFS) {
        puffs.shift();
      }

      var sprite = sprites[(Math.random() * sprites.length) | 0];
      puffs.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: vx * (0.14 + Math.random() * 0.1) + (Math.random() - 0.5) * 0.24,
        vy: vy * (0.14 + Math.random() * 0.1) - (0.12 + Math.random() * 0.22),
        startSize: 30 + Math.random() * 12,
        endSize: 66 + Math.random() * 30,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.018,
        curlAmp: 0.14 + Math.random() * 0.24,
        curlFreq: 0.004 + Math.random() * 0.004,
        curlPhase: Math.random() * Math.PI * 2,
        age: 0,
        life: 760 + Math.random() * 380,
        peakAlpha: isLight ? (0.15 + Math.random() * 0.07) : (0.21 + Math.random() * 0.09),
        sprite: sprite
      });
    }

    function startLoop() {
      if (rafId !== null) {
        return;
      }
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    }

    function renderFrame(now) {
      var rawDt = now - lastFrameTime;
      lastFrameTime = now;
      var dt = Math.min(Math.max(rawDt, 8), 40);
      var dtScale = dt / 16.667;

      ctx.clearRect(0, 0, viewW, viewH);

      for (var i = puffs.length - 1; i >= 0; i--) {
        var p = puffs[i];
        p.age += dt;
        var t = p.age / p.life;
        if (t >= 1) {
          puffs.splice(i, 1);
          continue;
        }

        var curl = Math.sin(p.age * p.curlFreq + p.curlPhase) * p.curlAmp * dtScale;
        p.x += p.vx * dtScale + curl;
        p.y += p.vy * dtScale;
        p.vx *= Math.pow(0.96, dtScale);
        p.vy *= Math.pow(0.97, dtScale);
        p.rotation += p.rotSpeed * dtScale;

        var fadeIn = t < 0.1 ? t / 0.1 : 1;
        var fadeOut = Math.pow(1 - t, 2.1);
        var alpha = p.peakAlpha * fadeIn * fadeOut;

        if (alpha <= 0.004) {
          continue;
        }

        var expand = 1 - Math.pow(1 - t, 1.8);
        var size = p.startSize + (p.endSize - p.startSize) * expand;
        var half = size * 0.5;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.drawImage(p.sprite, -half, -half, size, size);
        ctx.restore();
      }

      if (puffs.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        ctx.clearRect(0, 0, viewW, viewH);
        rafId = null;
      }
    }

    function clampVelocity(v) {
      if (v > 24) {
        return 24;
      }
      if (v < -24) {
        return -24;
      }
      return v;
    }

    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") {
        return;
      }

      var x = e.clientX;
      var y = e.clientY;

      if (lastX === null || lastY === null) {
        lastX = x;
        lastY = y;
        spawnPuff(x, y, 0, 0);
        startLoop();
        return;
      }

      var dx = x - lastX;
      var dy = y - lastY;
      var dist = Math.hypot(dx, dy);

      if (dist < 2) {
        return;
      }

      var steps = Math.min(18, Math.max(1, Math.floor(dist / 5)));
      var vx = clampVelocity(dx * 0.28);
      var vy = clampVelocity(dy * 0.28);

      for (var s = 1; s <= steps; s++) {
        var ratio = s / steps;
        spawnPuff(lastX + dx * ratio, lastY + dy * ratio, vx, vy);
      }

      lastX = x;
      lastY = y;
      startLoop();
    }, { passive: true });

    function resetCursorTrack() {
      lastX = null;
      lastY = null;
    }

    function applySmokeTheme(theme) {
      isLight = theme === "light";
      sprites = isLight ? lightSprites : darkSprites;
      canvas.setAttribute("data-smoke-theme", isLight ? "light" : "dark");
      canvas.style.mixBlendMode = isLight ? "normal" : "screen";
      puffs.length = 0;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      ctx.clearRect(0, 0, viewW, viewH);
    }

    window.addEventListener("blur", resetCursorTrack);
    document.addEventListener("mouseleave", resetCursorTrack);
    window.addEventListener("portfolio-theme-change", function (e) {
      if (e && e.detail && e.detail.theme) {
        applySmokeTheme(e.detail.theme);
      }
    });
  }

  /* --------------------------------------------------------------------------
   * 3. Dark / Light Theme Toggle & Persistence
   * -------------------------------------------------------------------------- */
  function initThemeToggle() {
    var root = document.documentElement;
    var storageKey = "portfolio-theme:" + (window.location.pathname || "/");

    function getSavedTheme() {
      try {
        var val = window.localStorage.getItem(storageKey);
        if (val === "light" || val === "dark") {
          return val;
        }
      } catch (e) {
        // Ignore storage access errors.
      }
      return null;
    }

    function saveTheme(theme) {
      try {
        window.localStorage.setItem(storageKey, theme);
      } catch (e) {
        // Ignore storage write errors.
      }
    }

    function updateToggleUi(theme) {
      var btn = document.getElementById("theme-toggle");
      var icon = document.getElementById("theme-toggle-icon");
      var isLight = theme === "light";
      var isRu = root.lang === "ru";
      var label = isLight
        ? (isRu ? "Переключить на тёмную тему" : "Qora fonga o‘tish")
        : (isRu ? "Переключить на светлую тему" : "Oq fonga o‘tish");

      if (btn) {
        btn.setAttribute("aria-pressed", isLight ? "true" : "false");
        btn.setAttribute("aria-label", label);
        btn.setAttribute("title", label);
      }
      if (icon) {
        icon.textContent = isLight ? "dark_mode" : "light_mode";
      }
    }

    function applyTheme(theme, persist) {
      var normalized = theme === "light" ? "light" : "dark";
      root.setAttribute("data-theme", normalized);

      var themeImgs = document.querySelectorAll("img[data-theme-src-dark][data-theme-src-light]");
      for (var i = 0; i < themeImgs.length; i++) {
        var img = themeImgs[i];
        var nextSrc = normalized === "light"
          ? img.getAttribute("data-theme-src-light")
          : img.getAttribute("data-theme-src-dark");
        if (nextSrc && img.getAttribute("src") !== nextSrc) {
          img.setAttribute("src", nextSrc);
        }
      }

      updateToggleUi(normalized);

      if (typeof window.CustomEvent === "function") {
        window.dispatchEvent(new window.CustomEvent("portfolio-theme-change", {
          detail: { theme: normalized }
        }));
      }

      if (persist) {
        saveTheme(normalized);
      }
    }

    var defaultTheme = root.getAttribute("data-default-theme") === "light" ? "light" : "dark";
    var initialTheme = getSavedTheme() || defaultTheme;
    applyTheme(initialTheme, false);

    var toggleBtn = document.getElementById("theme-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        var current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
        var next = current === "light" ? "dark" : "light";
        applyTheme(next, true);
      });
    }

    var btnUz = document.getElementById("lang-uz");
    var btnRu = document.getElementById("lang-ru");
    if (btnUz) {
      btnUz.addEventListener("click", function () {
        updateToggleUi(root.getAttribute("data-theme") === "light" ? "light" : "dark");
      });
    }
    if (btnRu) {
      btnRu.addEventListener("click", function () {
        updateToggleUi(root.getAttribute("data-theme") === "light" ? "light" : "dark");
      });
    }
  }

  function bootstrap() {
    initBidirectionalScrollReveal();
    initCursorSmoke();
    initThemeToggle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();
