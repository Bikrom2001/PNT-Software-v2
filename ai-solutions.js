/* ==========================================================
   PeopleNTech Software – AI Solutions page behaviour
   Vanilla JS, no dependencies. Loaded after script.js.
   ----------------------------------------------------------
   1. Utilities            7. Integration blueprint highlight
   2. Scroll reveal        8. Process timeline progress
   3. Business AI switch   9. Tech stack layers
   4. Hero AI crew         10. FAQ accordion
   5. Tabs (services)      11. Parallax, images
   6. Industries orbit
   ========================================================== */
(() => {
  "use strict";

  /* ---------- 1. Utilities ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const prefersReducedMotion = () => reduceMotionQuery.matches;
  const hasIO = "IntersectionObserver" in window;

  /** Runs `cb(isVisible)` whenever `el` enters/leaves the viewport. */
  const watchVisibility = (el, cb, rootMargin = "0px") => {
    if (!el) return;
    if (!hasIO) {
      cb(true);
      return;
    }
    new IntersectionObserver(
      (entries) => entries.forEach((e) => cb(e.isIntersecting)),
      { rootMargin }
    ).observe(el);
  };

  /** rAF-throttled scroll/resize handler. */
  const onScrollFrame = (fn) => {
    let ticking = false;
    const run = () => {
      ticking = false;
      fn();
    };
    const request = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(run);
      }
    };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    fn();
  };

  /* ---------- 2. Scroll reveal ---------- */
  const initReveal = () => {
    const targets = $$("[data-reveal], .ai-case");
    if (!hasIO || prefersReducedMotion()) {
      targets.forEach((el) => el.classList.add("is-revealed"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => io.observe(el));
  };

  /* ---------- 4. Hero "AI crew" characters ----------
     Eyes follow the pointer (or glance around when idle / on touch).
     Clicking a character makes it jump, then opens its service tab. */
  const initCrew = () => {
    const wrap = $(".ai-crew-wrap");
    if (!wrap) return;
    const items = $$(".ai-crew__item", wrap);
    const pupils = $$(".cr-pupil").map((el) => ({
      el,
      lid: el.parentElement,
      max: parseFloat(el.dataset.max) || 4,
    }));

    let target = null;
    let lastMove = 0;
    let visible = true;
    let pending = false;

    const look = () => {
      pending = false;
      if (!visible) return;
      const vh = window.innerHeight;
      pupils.forEach((p) => {
        const r = p.lid.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return; // off screen: skip
        let ox = 0, oy = 0;
        if (target) {
          const dx = target.x - (r.left + r.width / 2);
          const dy = target.y - (r.top + r.height / 2);
          const d = Math.hypot(dx, dy) || 1;
          const reach = Math.min(d / 260, 1) * p.max; // SVG units
          ox = (dx / d) * reach;
          oy = (dy / d) * reach;
        }
        p.el.setAttribute("transform", `translate(${ox.toFixed(2)} ${oy.toFixed(2)})`);
      });
    };
    const request = () => {
      if (!pending) {
        pending = true;
        requestAnimationFrame(look);
      }
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        target = { x: e.clientX, y: e.clientY };
        lastMove = performance.now();
        request();
      },
      { passive: true }
    );
    window.addEventListener("scroll", request, { passive: true });

    // Idle glances: every few seconds look at a random spot (also covers touch screens)
    if (!prefersReducedMotion()) {
      setInterval(() => {
        if (!visible || document.hidden || performance.now() - lastMove < 2500) return;
        target = Math.random() < 0.25
          ? null
          : { x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight };
        request();
      }, 2200);
    }

    items.forEach((item) => {
      item.addEventListener("click", (e) => {
        const tab = document.getElementById(item.dataset.service);
        const services = $("#services");
        if (!tab || !services) return;
        e.preventDefault();
        item.classList.remove("is-jump");
        void item.offsetWidth;
        item.classList.add("is-jump");
        const go = () => {
          tab.click();
          services.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
          history.replaceState(null, "", "#services");
        };
        prefersReducedMotion() ? go() : setTimeout(go, 420);
      });
      // everyone looks at the character being hovered
      item.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse") return;
        const r = item.getBoundingClientRect();
        target = { x: r.left + r.width / 2, y: r.top };
        lastMove = performance.now();
        request();
      });
    });
    request();
  };

  /* ---------- 3. Business "Without AI / With AI" switch ----------
     Flips every card from its challenge to its AI solution. Turns itself
     on once when the grid scrolls into view, unless the visitor got there first. */
  const initBizSwitch = () => {
    const btn = $("#aiBizSwitch");
    const grid = $("#aiFlipGrid");
    if (!btn || !grid) return;
    const bar = btn.closest(".ai-switchbar");
    let touched = false;
    const set = (on) => {
      btn.setAttribute("aria-checked", String(on));
      btn.setAttribute("aria-label", on ? "Show business without AI" : "Show business with AI");
      grid.classList.toggle("is-on", on);
      bar?.classList.toggle("is-on", on);
    };
    btn.addEventListener("click", () => {
      touched = true;
      set(btn.getAttribute("aria-checked") !== "true");
    });
    $$(".ai-switchbar__label", bar).forEach((label) =>
      label.addEventListener("click", () => {
        touched = true;
        set(label.classList.contains("ai-switchbar__label--on"));
      })
    );
    if (!hasIO) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        setTimeout(() => !touched && set(true), prefersReducedMotion() ? 0 : 1600);
      },
      { threshold: 0.35 }
    );
    io.observe(grid);
  };

  /* ---------- 5. Accessible tabs (shared) ---------- */
  const initTabs = (tablist, { onChange } = {}) => {
    if (!tablist) return null;
    const tabs = $$('[role="tab"]', tablist);
    const panelFor = (tab) => document.getElementById(tab.getAttribute("aria-controls"));

    const select = (tab, { focus = false } = {}) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle("is-active", on);
        const p = panelFor(t);
        if (p) {
          p.hidden = !on;
          p.classList.toggle("is-active", on);
        }
      });
      if (focus) tab.focus();
      // keep the selected tab visible in horizontally scrolling lists
      if (tablist.scrollWidth > tablist.clientWidth) {
        const left = tab.offsetLeft - tablist.clientWidth / 2 + tab.clientWidth / 2;
        tablist.scrollTo({ left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
      onChange?.(tabs.indexOf(tab), tab);
    };

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (e) => {
        const i = tabs.indexOf(tab);
        let next = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          select(next, { focus: true });
        }
      });
    });
    return { tabs, select };
  };

  const initServices = () => {
    const spot = $(".ai-explorer__spot");
    initTabs($(".ai-explorer__tabs"), {
      onChange: (i) => {
        if (!spot) return;
        const angle = (i / 8) * Math.PI * 2;
        spot.style.transform = `translate(${Math.cos(angle) * -60}px, ${Math.sin(angle) * 60 + i * 12}px)`;
      },
    });
  };

  /* ---------- 6. Industries orbit ---------- */
  const initIndustries = () => {
    const orbit = $(".ai-orbit");
    if (!orbit) return;
    const nodes = $$(".ai-orbit__node", orbit);
    const spokes = $(".ai-orbit__spokes", orbit);
    const svgNS = "http://www.w3.org/2000/svg";
    const supportsTrig = window.CSS && CSS.supports("left", "calc(50% + cos(30deg) * 10%)");

    const lines = nodes.map((node) => {
      const deg = parseFloat(getComputedStyle(node).getPropertyValue("--a")) || 0;
      const rad = (deg * Math.PI) / 180;
      if (!supportsTrig) {
        node.style.left = `${50 + Math.cos(rad) * 41}%`;
        node.style.top = `${50 + Math.sin(rad) * 41}%`;
      }
      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", "250");
      line.setAttribute("y1", "250");
      line.setAttribute("x2", (250 + Math.cos(rad) * 205).toFixed(1));
      line.setAttribute("y2", (250 + Math.sin(rad) * 205).toFixed(1));
      spokes.appendChild(line);
      return line;
    });

    const tabsApi = initTabs($(".ai-orbit__nodes", orbit), {
      onChange: (i) => lines.forEach((l, k) => l.classList.toggle("is-active", k === i)),
    });
    lines[0]?.classList.add("is-active");
    if (!tabsApi || prefersReducedMotion()) return;

    // Gentle auto-advance while in view, until the visitor interacts.
    let visible = false;
    let userTookOver = false;
    let hovering = false;
    const section = $("#industries");
    watchVisibility(section, (v) => (visible = v), "-20% 0px");
    section.addEventListener("pointerenter", () => (hovering = true));
    section.addEventListener("pointerleave", () => (hovering = false));
    nodes.forEach((n) => {
      n.addEventListener("click", () => (userTookOver = true));
      n.addEventListener("keydown", () => (userTookOver = true));
    });
    setInterval(() => {
      if (!visible || userTookOver || hovering || document.hidden) return;
      const current = nodes.findIndex((n) => n.getAttribute("aria-selected") === "true");
      tabsApi.select(nodes[(current + 1) % nodes.length]);
    }, 4200);
  };

  /* ---------- 7. Integration blueprint highlight ---------- */
  const initIntegration = () => {
    const blueprint = $(".ai-blueprint");
    if (!blueprint) return;
    const items = $$(".ai-integrations__item");

    const clear = () => {
      blueprint.classList.remove("is-focusing");
      $$(".is-lit", blueprint).forEach((el) => el.classList.remove("is-lit"));
      items.forEach((i) => i.classList.remove("is-lit"));
    };
    const light = (item) => {
      clear();
      item.classList.add("is-lit");
      blueprint.classList.add("is-focusing");
      const targets = (item.dataset.target || "").split(/\s+/).concat("out");
      targets.forEach((name) => {
        $$(`[data-node="${name}"]`, blueprint).forEach((el) => el.classList.add("is-lit"));
      });
    };

    items.forEach((item) => {
      item.addEventListener("mouseenter", () => light(item));
      item.addEventListener("focus", () => light(item));
      item.addEventListener("mouseleave", clear);
      item.addEventListener("blur", clear);
      item.addEventListener("click", () => (item.classList.contains("is-lit") ? clear() : light(item)));
    });
  };

  /* ---------- 8. Process timeline progress ---------- */
  const initTimeline = () => {
    const list = $("#aiTimeline");
    const fill = $("#aiTimelineFill");
    if (!list || !fill) return;
    const line = fill.parentElement;
    const steps = $$(".ai-step", list);
    onScrollFrame(() => {
      const vh = window.innerHeight;
      const trigger = vh * 0.62;
      const rect = line.getBoundingClientRect();
      const progress = clamp((trigger - rect.top) / rect.height, 0, 1);
      line.style.setProperty("--progress", progress.toFixed(4));
      steps.forEach((step) => {
        const dot = $(".ai-step__dot", step);
        step.classList.toggle("is-reached", dot.getBoundingClientRect().top < trigger);
      });
    });
  };

  /* ---------- 9. Technology stack layers (tabs) ---------- */
  const initTechStack = () => initTabs($(".ai-stackpanel__layers"));

  /* ---------- 10. FAQ accordion (single open, animated height) ---------- */
  const initFaq = () => {
    const items = $$(".ai-faq__item");
    if (!items.length) return;
    const canAnimate = "animate" in Element.prototype;

    const animate = (item, open) => {
      const body = $(".ai-faq__answer", item);
      if (prefersReducedMotion() || !canAnimate) {
        item.open = open;
        return;
      }
      if (open) {
        item.open = true;
        const h = body.scrollHeight;
        body.animate([{ height: "0px", opacity: 0 }, { height: `${h}px`, opacity: 1 }], {
          duration: 380,
          easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
        });
      } else {
        const h = body.scrollHeight;
        const anim = body.animate([{ height: `${h}px`, opacity: 1 }, { height: "0px", opacity: 0 }], {
          duration: 300,
          easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
        });
        anim.onfinish = () => (item.open = false);
      }
    };

    items.forEach((item) => {
      $("summary", item).addEventListener("click", (e) => {
        e.preventDefault();
        const willOpen = !item.open;
        if (willOpen) items.forEach((other) => other !== item && other.open && animate(other, false));
        animate(item, willOpen);
      });
    });
  };

  /* ---------- 11. Parallax, image fallback ---------- */
  const initParallax = () => {
    if (prefersReducedMotion()) return;
    const layers = $$("[data-parallax]");
    if (!layers.length) return;
    let active = true;
    watchVisibility($("#ai-hero"), (v) => (active = v));
    onScrollFrame(() => {
      if (!active) return;
      const y = window.scrollY;
      layers.forEach((el) => {
        el.style.transform = `translate3d(0, ${(y * parseFloat(el.dataset.parallax)).toFixed(1)}px, 0)`;
      });
    });
  };

  const initImageFallbacks = () => {
    $$("img[data-fallback]").forEach((img) => {
      const fail = () => img.classList.add("ai-img-failed");
      if (img.complete && img.naturalWidth === 0 && img.currentSrc) fail();
      img.addEventListener("error", fail, { once: true });
    });
  };

  /* ---------- Boot ---------- */
  const boot = () => {
    initImageFallbacks();
    initReveal();
    initCrew();
    initBizSwitch();
    initServices();
    initIndustries();
    initIntegration();
    initTimeline();
    initTechStack();
    initFaq();
    initParallax();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
