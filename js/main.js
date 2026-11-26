// Marlowby: shared JavaScript for every page.
document.documentElement.classList.add("js");

// 1. Highlight the current page in the nav bar.
const currentPage = location.pathname.split("/").pop() || "index.html";
document.querySelectorAll(".site-nav .nav-link").forEach((link) => {
  if (link.getAttribute("href") === currentPage) {
    link.classList.add("active");
    link.setAttribute("aria-current", "page");
  }
});

// 2. Scroll reveals. Elements rise into place as they come into view.
//    class="reveal": one element. data-stagger: its children, one after another.
const revealTargets = [
  ...document.querySelectorAll(".reveal"),
  ...document.querySelectorAll("[data-stagger] > *")
];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduceMotion || !("IntersectionObserver" in window)) {
  revealTargets.forEach((el) => el.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    // Items that come into view together rise one after another, 90ms apart
    const showing = entries.filter((e) => e.isIntersecting).map((e) => e.target);
    showing.forEach((el, i) => {
      el.style.transitionDelay = Math.min(i, 6) * 90 + "ms";
      el.classList.add("is-visible");
      revealObserver.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revealTargets.forEach((el) => revealObserver.observe(el));
}

// 3. Keep the footer year current.
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// 5. Shop: search, filter by city and category, sort by price.
const grid = document.getElementById("productGrid");
if (grid) {
  const search = document.getElementById("fSearch");
  const city = document.getElementById("fCity");
  const cat = document.getElementById("fCat");
  const sort = document.getElementById("fSort");
  const count = document.getElementById("shopCount");
  const empty = document.getElementById("shopEmpty");
  const products = [...grid.querySelectorAll(".product")];
  products.forEach((el, i) => (el.dataset.order = i));   // remember "Featured" order

  function applyFilters() {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    products.forEach((el) => {
      const match = (!city.value || el.dataset.city === city.value) &&
                    (!cat.value || el.dataset.cat === cat.value) &&
                    (!q || el.textContent.toLowerCase().includes(q));
      el.hidden = !match;
      if (match) { shown++; el.classList.add("is-visible"); }
    });
    const by = sort.value;
    [...products]
      .sort((a, b) => by === "low" ? a.dataset.price - b.dataset.price
                    : by === "high" ? b.dataset.price - a.dataset.price
                    : a.dataset.order - b.dataset.order)
      .forEach((el) => grid.appendChild(el));
    count.textContent = shown + (shown === 1 ? " product" : " products");
    empty.hidden = shown !== 0;
  }
  [search, city, cat, sort].forEach((el) => el.addEventListener("input", applyFilters));
  document.getElementById("shopFilters").addEventListener("submit", (e) => e.preventDefault());
  document.getElementById("shopClear").addEventListener("click", () => {
    search.value = ""; city.value = ""; cat.value = ""; sort.value = "featured"; applyFilters();
  });
  applyFilters();
}

// 6. Cities map: choose a city and the map zooms into it with an info card on top;
//    "See the full box" goes to the details below; arrows glide between cities; x or Escape zooms out.
const mapLayer = document.getElementById("mapLayer");
if (mapLayer) {
  const CITIES = [   // same order as the pins on the map
    { name: "Ann Arbor", state: "Michigan", when: "This month" },
    { name: "Seattle", state: "Washington", when: "Coming next" },
    { name: "Portland", state: "Maine", when: "Last month" },
    { name: "Austin", state: "Texas", when: "Earlier box" },
    { name: "Santa Fe", state: "New Mexico", when: "Earlier box" }
  ];
  const ZOOM = 2.4;
  const pins = [...document.querySelectorAll(".map-pin")];
  const card = document.getElementById("mapCard");
  const panel = document.getElementById("cityPanel");
  let current = -1;   // -1 means zoomed out, showing every city

  // Fill the full-details panel below the map
  function fillPanel(i) {
    const c = CITIES[i];
    document.getElementById("cityTag").textContent = c.when;
    document.getElementById("cityName").textContent = c.name + ", " + c.state;
    document.getElementById("cityDesc").textContent = "[Description of " + c.name + ".]";
    document.getElementById("itemTrack").scrollLeft = 0;
  }

  function zoomTo(i) {
    i = (i + CITIES.length) % CITIES.length;
    current = i;
    const pin = pins[i];
    const x = parseFloat(pin.style.left), y = parseFloat(pin.style.top);
    // Scale up, then shift so the chosen city lands in the middle of the map
    mapLayer.style.transform = `translate(${50 - x * ZOOM}%, ${50 - y * ZOOM}%) scale(${ZOOM})`;
    mapLayer.style.setProperty("--pin-scale", String(1 / ZOOM));
    mapLayer.classList.add("is-zoomed");
    pins.forEach((p, j) => { p.classList.toggle("is-active", j === i); p.setAttribute("aria-pressed", String(j === i)); });

    const c = CITIES[i];
    document.getElementById("mapTag").textContent = c.when;
    document.getElementById("mapName").textContent = c.name;
    document.getElementById("mapDesc").textContent = "[One-line description of " + c.name + "'s box.]";
    card.hidden = false;
    card.classList.add("is-hidden-anim");
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove("is-hidden-anim")));
    fillPanel(i);
  }

  function zoomOut() {
    current = -1;
    mapLayer.style.transform = "";
    mapLayer.style.removeProperty("--pin-scale");
    mapLayer.classList.remove("is-zoomed");
    pins.forEach((p) => { p.classList.remove("is-active"); p.setAttribute("aria-pressed", "false"); });
    card.hidden = true;
  }

  pins.forEach((p) => p.addEventListener("click", () => zoomTo(Number(p.dataset.cityIndex))));
  document.getElementById("cityPrev").addEventListener("click", () => zoomTo(current < 0 ? CITIES.length - 1 : current - 1));
  document.getElementById("cityNext").addEventListener("click", () => zoomTo(current < 0 ? 0 : current + 1));
  document.getElementById("mapClose").addEventListener("click", zoomOut);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && current >= 0) zoomOut(); });
  document.getElementById("mapMore").addEventListener("click", (e) => {
    e.preventDefault();
    panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });

  // Start zoomed out; the panel below shows this month's city
  pins.forEach((p) => { p.classList.remove("is-active"); p.setAttribute("aria-pressed", "false"); });
  fillPanel(0);
}

// 7. Item carousel arrows: move by most of a screen of items.
document.querySelectorAll("[data-track]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const track = document.getElementById("itemTrack");
    track.scrollBy({ left: Number(btn.dataset.track) * track.clientWidth * 0.8, behavior: reduceMotion ? "auto" : "smooth" });
  });
});

// 4. Homepage intro: the box opens as you scroll (uses the GSAP library, loaded on index.html only).
const intro = document.querySelector(".intro");
const lid = document.getElementById("lid");
const OPEN_LID_ATTR = "translate(-8 -48) rotate(-9 56 188)";   // finished lid position

if (intro && lid) {
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add({
      motion: "(prefers-reduced-motion: no-preference)",
      phone: "(max-width: 640px)",
      tablet: "(min-width: 641px) and (max-width: 1024px)"
    }, (ctx) => {
      const { motion, phone, tablet } = ctx.conditions;

      // Reduced motion: no animation, just the finished open box
      if (!motion) {
        lid.setAttribute("transform", OPEN_LID_ATTR);
        return () => lid.removeAttribute("transform");
      }

      // Items fly out of the mouth of the box. Measure the wrapper, which never scales.
      const wrap = intro.querySelector(".box-wrap");
      const mouth = () => { const r = wrap.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.35 }; };
      const delta = (inner, axis) => {
        const r = inner.parentNode.getBoundingClientRect(), m = mouth();
        return axis === "x" ? m.x - (r.left + r.width / 2) : m.y - (r.top + r.height / 2);
      };
      const navH = () => (document.querySelector(".site-nav") || { offsetHeight: 0 }).offsetHeight;
      const CLOSED_SCALE = phone ? 2.6 : tablet ? 2.5 : 2.1;   // how big the box starts

      gsap.set(".t-closed", { autoAlpha: 1 });

      // Scrolling drives the animation both ways (down opens, up closes).
      // fromTo is used everywhere so the end states survive page refreshes.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: intro, start: () => "top " + navH() + "px",
          end: phone ? "+=150%" : tablet ? "+=200%" : "+=260%",
          pin: true, scrub: 0.6, invalidateOnRefresh: true
        }
      });
      tl.fromTo(".t-closed", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24, duration: 0.15 }, 0.02)
        .fromTo(".box", { scale: CLOSED_SCALE, transformOrigin: "50% 100%" }, { scale: 1, duration: 0.3, ease: "power1.inOut" }, 0.04)
        .fromTo(lid, { x: 0, y: 0, rotation: 0, transformOrigin: "0% 100%" },
                     { x: -8, y: -48, rotation: -9, transformOrigin: "0% 100%", duration: 0.22, ease: "power2.out" }, 0.22)
        .fromTo(".intro .item-inner",
          { x: (i, el) => delta(el, "x"), y: (i, el) => delta(el, "y"), scale: 0.25, rotation: (i) => (i % 2 ? 18 : -18), autoAlpha: 0 },
          { x: 0, y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 0.33, stagger: 0.07, ease: "power2.out" }, 0.36)
        .fromTo(".t-open", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.14 }, 0.6)
        .to({}, { duration: 0.3 });   // hold the open state before the page moves on
    });

    // The headline font changes the layout once it loads, so measure again
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  } else {
    // Library didn't load: show the finished state
    lid.setAttribute("transform", OPEN_LID_ATTR);
  }
}
