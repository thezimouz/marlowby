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

// 6. Cities map (Leaflet, a free map library, with OpenStreetMap data).
//    Choose a city (pin or button) and the map flies to it with an info card on top;
//    "See the full box" goes to the details below; arrows move between cities; x or Escape zooms out.
const mapEl = document.getElementById("leafletMap");
if (mapEl) {
  const CITIES = [   // same order as the city buttons under the map
    { name: "Ann Arbor", state: "Michigan", when: "This month" },
    { name: "Seattle", state: "Washington", when: "Coming next" },
    { name: "Portland", state: "Maine", when: "Last month" },
    { name: "Austin", state: "Texas", when: "Earlier box" },
    { name: "Santa Fe", state: "New Mexico", when: "Earlier box" }
  ];
  const unsplash = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=70&w=${w}`;
  const unsplashSet = (id) => [480, 800, 1200, 1800].map((w) => `${unsplash(id, w)} ${w}w`).join(", ");
  const buttons = [...document.querySelectorAll(".city-chips .map-pin")];
  buttons.forEach((b, i) => { CITIES[i].lat = Number(b.dataset.lat); CITIES[i].lng = Number(b.dataset.lng); });
  const card = document.getElementById("mapCard");
  const panel = document.getElementById("cityPanel");
  let current = -1;   // -1 means zoomed out, showing every city
  let map = null, markers = [], allBounds = null;

  if (window.L) {
    mapEl.innerHTML = "";
    map = L.map(mapEl, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
    // Light map style that matches the site (CARTO basemap, OpenStreetMap data)
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 18, subdomains: "abcd",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(map);
    markers = CITIES.map((c, i) => {
      const icon = L.divIcon({ className: "lf-pin", html: `<span class="pin-dot"></span><span class="lf-label">${c.name}</span>`, iconSize: null, iconAnchor: [9, 9] });
      return L.marker([c.lat, c.lng], { icon, title: c.name, keyboard: true }).addTo(map).on("click", () => zoomTo(i));
    });
    allBounds = L.latLngBounds(CITIES.map((c) => [c.lat, c.lng])).pad(0.18);
    map.fitBounds(allBounds);
    window.addEventListener("resize", () => current < 0 && map.fitBounds(allBounds));
  } else {
    mapEl.innerHTML = '<p class="map-note note">The map could not load. Use the city buttons below.</p>';
  }

  // Fill the full-details panel below the map
  function fillPanel(i) {
    const c = CITIES[i];
    document.getElementById("cityTag").textContent = c.when;
    document.getElementById("cityName").textContent = c.name + ", " + c.state;
    document.getElementById("cityDesc").textContent = "[Description of " + c.name + ".]";
    document.getElementById("itemTrack").scrollLeft = 0;
    const photo = document.getElementById("cityPhoto");
    if (photo && buttons[i].dataset.photo) {
      photo.classList.add("is-swapping");
      setTimeout(() => {
        photo.srcset = unsplashSet(buttons[i].dataset.photo);
        photo.src = unsplash(buttons[i].dataset.photo, 1200);
        photo.alt = buttons[i].dataset.alt;
        photo.classList.remove("is-swapping");
      }, 200);
    }
  }

  function setActive(i) {
    buttons.forEach((b, j) => { b.classList.toggle("is-active", j === i); b.setAttribute("aria-pressed", String(j === i)); });
    markers.forEach((m, j) => m.getElement() && m.getElement().classList.toggle("is-active", j === i));
  }

  function zoomTo(i) {
    i = (i + CITIES.length) % CITIES.length;
    current = i;
    const c = CITIES[i];
    if (map) map.flyTo([c.lat, c.lng], 11, { duration: reduceMotion ? 0 : 1.4 });
    setActive(i);
    document.getElementById("mapTag").textContent = c.when;
    document.getElementById("mapName").textContent = c.name;
    document.getElementById("mapDesc").textContent = "[One-line description of " + c.name + "'s box.]";
    const mp = document.getElementById("mapPhoto");
    mp.src = unsplash(buttons[i].dataset.photo, 640);
    mp.alt = buttons[i].dataset.alt;
    card.hidden = false;
    card.classList.add("is-hidden-anim");
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove("is-hidden-anim")));
    fillPanel(i);
  }

  function zoomOut() {
    current = -1;
    if (map) map.flyToBounds(allBounds, { duration: reduceMotion ? 0 : 1.2 });
    setActive(-1);
    card.hidden = true;
  }

  buttons.forEach((b, i) => b.addEventListener("click", () => zoomTo(i)));
  document.getElementById("cityPrev").addEventListener("click", () => zoomTo(current < 0 ? CITIES.length - 1 : current - 1));
  document.getElementById("cityNext").addEventListener("click", () => zoomTo(current < 0 ? 0 : current + 1));
  document.getElementById("mapClose").addEventListener("click", zoomOut);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && current >= 0) zoomOut(); });
  document.getElementById("mapMore").addEventListener("click", (e) => {
    e.preventDefault();
    panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });
  fillPanel(0);   // start zoomed out; the panel below shows this month's city
}

// 6a. Homepage city slider: the middle city is full size and the others peek in at the sides.
//     Swipe, drag with the mouse, use the arrows or tabs; every move glides with an ease.
const reel = document.getElementById("reelTrack");
if (reel) {
  const slides = [...reel.children];
  const tabs = [...document.querySelectorAll(".reel-tab")];
  let at = 0, anim = 0;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // slow, fast, slow
  const targetFor = (i) => slides[i].offsetLeft - (reel.clientWidth - slides[i].offsetWidth) / 2;

  // Glide to a slide (our own animation, smoother than the browser's default)
  function go(i) {
    at = (i + slides.length) % slides.length;
    mark(at);
    const from = reel.scrollLeft, to = targetFor(at);
    cancelAnimationFrame(anim);
    if (reduceMotion) { reel.scrollLeft = to; return; }
    const dur = 750, t0 = performance.now();
    reel.classList.add("is-dragging");   // turns snapping off while we glide
    const step = (now) => {
      const t = Math.min((now - t0) / dur, 1);
      reel.scrollLeft = from + (to - from) * ease(t);
      if (t < 1) anim = requestAnimationFrame(step);
      else { anim = 0; reel.classList.remove("is-dragging"); }
    };
    anim = requestAnimationFrame(step);
  }
  function mark(i) {
    at = i;
    tabs.forEach((t, j) => { t.classList.toggle("is-active", j === i); t.setAttribute("aria-selected", String(j === i)); });
  }

  // Side cards shrink and fade a little; the closer to the middle, the bigger
  let ticking = false;
  function paint() {
    ticking = false;
    const mid = reel.scrollLeft + reel.clientWidth / 2;
    let best = 0, bestD = Infinity;
    slides.forEach((s, i) => {
      const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid) / s.offsetWidth;   // 0 in the middle, 1 one card away
      if (d < bestD) { bestD = d; best = i; }
      const k = Math.min(d, 1);
      s.style.setProperty("--s", (1 - 0.08 * k).toFixed(3));
      s.style.setProperty("--o", (1 - 0.45 * k).toFixed(3));
    });
    if (best !== at && !reel.classList.contains("is-dragging")) mark(best);
  }
  reel.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  window.addEventListener("resize", () => { reel.scrollLeft = targetFor(at); paint(); });

  // Mouse drag (touch screens already swipe on their own)
  let down = false, startX = 0, startLeft = 0, moved = 0;
  reel.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    down = true; moved = 0; startX = e.clientX; startLeft = reel.scrollLeft;
    cancelAnimationFrame(anim);
  });
  window.addEventListener("pointermove", (e) => {
    if (!down) return;
    moved = e.clientX - startX;
    if (Math.abs(moved) > 4) reel.classList.add("is-dragging");
    reel.scrollLeft = startLeft - moved;
  });
  window.addEventListener("pointerup", () => {
    if (!down) return;
    down = false;
    if (Math.abs(moved) > 4) {
      // a quick flick moves one city; otherwise settle on the nearest
      const mid = reel.scrollLeft + reel.clientWidth / 2;
      let near = 0, nd = Infinity;
      slides.forEach((s, i) => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (d < nd) { nd = d; near = i; } });
      if (near === at && Math.abs(moved) > 60) near = at + (moved < 0 ? 1 : -1);
      go(Math.max(0, Math.min(slides.length - 1, near)));
    } else reel.classList.remove("is-dragging");
  });
  // A drag should not count as a click on the link inside a card
  reel.addEventListener("click", (e) => { if (Math.abs(moved) > 4) { e.preventDefault(); moved = 0; } }, true);

  tabs.forEach((t, i) => t.addEventListener("click", () => go(i)));
  document.getElementById("reelPrev").addEventListener("click", () => go(at - 1));
  document.getElementById("reelNext").addEventListener("click", () => go(at + 1));
  reel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
  });
  reel.scrollLeft = targetFor(0);
  paint();
}

// 5. Promotions: copy a deal code with one click.
document.querySelectorAll(".copy-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(btn.dataset.code); btn.textContent = "Copied"; }
    catch (e) { btn.textContent = btn.dataset.code; }   // clipboard blocked: show the code to copy by hand
    setTimeout(() => (btn.textContent = "Copy code"), 1600);
  });
});

// 5a. Holiday calendar: 24 doors. In December, a door opens on its own day (Dec 1 = door 1).
//     The rest of the year it's a preview, so every door can be opened. Opened doors are remembered.
const calendar = document.getElementById("calendar");
if (calendar) {
  const KEY = "marlowby-calendar";
  const now = new Date();
  const isDecember = now.getMonth() === 11;
  const today = isDecember ? now.getDate() : 24;
  let opened = [];
  try { opened = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { opened = []; }
  const note = document.getElementById("calendarNote");
  const msg = document.getElementById("calendarMsg");
  note.textContent = isDecember ? "Door " + Math.min(today, 24) + " opens today." : "Preview: in December, one door opens each day.";

  calendar.querySelectorAll(".door").forEach((door) => {
    const day = Number(door.dataset.day);
    if (day <= today) door.classList.add("is-ready");
    if (opened.includes(day)) { door.classList.add("is-open"); door.setAttribute("aria-pressed", "true"); }
    door.addEventListener("click", () => {
      if (day > today) {
        msg.textContent = "Door " + day + " opens on December " + day + ".";
        door.classList.remove("is-shake"); void door.offsetWidth; door.classList.add("is-shake");
        return;
      }
      const open = door.classList.toggle("is-open");
      door.setAttribute("aria-pressed", String(open));
      opened = open ? [...new Set([...opened, day])] : opened.filter((d) => d !== day);
      try { localStorage.setItem(KEY, JSON.stringify(opened)); } catch (e) { /* still works on the page */ }
      msg.textContent = open ? "Day " + day + ": [treat from a maker]." : "";
    });
  });
}

// 8. Reviews: average rating, plus a form that adds a review to the top of the list.
const reviewList = document.getElementById("reviewList");
if (reviewList) {
  const KEY = "marlowby-reviews";
  const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

  function addReview(r, isNew) {
    const li = document.createElement("li");
    li.className = "review is-visible" + (isNew ? " is-new" : "");
    li.dataset.rating = r.rating;
    const st = document.createElement("p"); st.className = "stars"; st.textContent = stars(r.rating);
    st.setAttribute("aria-label", r.rating + " out of 5 stars");
    const bq = document.createElement("blockquote"); bq.className = "mb-3";
    const q = document.createElement("p"); q.className = "mb-0"; q.textContent = r.text; bq.appendChild(q);
    const who = document.createElement("p"); who.className = "who mb-0";
    const nm = document.createElement("strong"); nm.textContent = r.name;
    const meta = document.createElement("span"); meta.textContent = r.plan + " · " + r.city + " box · " + r.date;
    who.append(nm, meta);
    li.append(st, bq, who);
    reviewList.prepend(li);
  }

  function updateSummary() {
    const rated = [...reviewList.querySelectorAll("[data-rating]")].map((li) => Number(li.dataset.rating));
    const out = document.getElementById("reviewSummary");
    if (!rated.length) { out.textContent = "No reviews yet. Be the first."; return; }
    const avg = rated.reduce((a, b) => a + b, 0) / rated.length;
    out.innerHTML = "";
    const st = document.createElement("span"); st.className = "stars-inline"; st.textContent = stars(Math.round(avg)) + " ";
    out.append(st, document.createTextNode(avg.toFixed(1) + " out of 5 from " + rated.length + (rated.length === 1 ? " review" : " reviews")));
  }

  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { saved = []; }
  saved.forEach((r) => addReview(r, false));
  updateSummary();

  const form = document.getElementById("reviewForm");
  const name = document.getElementById("rvName"), text = document.getElementById("rvText");
  const count = document.getElementById("rvCount");
  text.addEventListener("input", () => (count.textContent = text.value.length + " / 500"));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const rating = form.querySelector("input[name=rating]:checked");
    const errs = {
      rvNameErr: name.value.trim() ? "" : "Enter your name.",
      rvRatingErr: rating ? "" : "Choose a star rating.",
      rvTextErr: text.value.trim().length >= 20 ? "" : "Write at least 20 characters."
    };
    for (const [id, msg] of Object.entries(errs)) document.getElementById(id).textContent = msg;
    name.classList.toggle("is-bad", !!errs.rvNameErr);
    text.classList.toggle("is-bad", !!errs.rvTextErr);
    if (Object.values(errs).some(Boolean)) return;

    const r = {
      name: name.value.trim(), rating: Number(rating.value), text: text.value.trim(),
      plan: document.getElementById("rvPlan").value, city: document.getElementById("rvCity").value,
      date: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })
    };
    addReview(r, true);
    saved.unshift(r);
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (err) { /* still shown on the page */ }
    updateSummary();
    form.reset(); count.textContent = "0 / 500";
    document.getElementById("rvDone").textContent = "Thanks. Your review is at the top of the list.";
    reviewList.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });
}

// 7. Item carousel arrows: move by most of a screen of items.
document.querySelectorAll("[data-track]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const track = document.getElementById("itemTrack");
    track.scrollBy({ left: Number(btn.dataset.track) * track.clientWidth * 0.8, behavior: reduceMotion ? "auto" : "smooth" });
  });
});

// 3a. Logo: the name expands out of the seal once the page has drawn, tucks away after
//     you scroll 120px down, and comes back near the top (hover or focus also opens it).
function setLogo() { document.body.classList.toggle("logo-open", window.scrollY < 120); }
requestAnimationFrame(() => requestAnimationFrame(setLogo));   // wait one frame so the expand plays
window.addEventListener("scroll", setLogo, { passive: true });

// 3b. Homepage: show the nav only once the box intro has scrolled out of view.
if (document.body.classList.contains("nav-overlay")) {
  const introEl = document.querySelector(".intro");
  if (introEl && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      document.body.classList.toggle("nav-shown", !entry.isIntersecting);
    }, { rootMargin: "-64px 0px 0px 0px" }).observe(introEl);
  } else {
    document.body.classList.add("nav-shown");
  }
}

// 4. Homepage intro: a huge sealed box. Scrolling opens it in stages:
//    the two long flaps swing out (the band splits), then the two short flaps,
//    light comes up from inside, and the items rise until they peek out of the top.
//    Uses GSAP + ScrollTrigger (loaded on index.html only). Scrolling up closes it again.
const intro = document.querySelector(".intro");
const box3d = document.querySelector(".b3-box");

if (intro && box3d) {
  const stage = document.querySelector(".b3-stage");
  const items = [...document.querySelectorAll(".b3-item")];
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add({
      motion: "(prefers-reduced-motion: no-preference)",
      phone: "(max-width: 640px)",
      tablet: "(min-width: 641px) and (max-width: 1024px)"
    }, (ctx) => {
      const { motion, phone, tablet } = ctx.conditions;
      if (!motion) return;   // reduced motion: the CSS already shows the open box, nothing moves

      const CLOSED = phone ? { scale: 1.25, x: 0, y: 0 }
                   : tablet ? { scale: 1.35, x: 0, y: 0 }
                   : { scale: 1.35, x: window.innerWidth * 0.27, y: window.innerHeight * 0.05 };
      const OPEN = phone ? { scale: 1, x: 0, y: 0 } : { scale: 1.05, x: window.innerWidth * 0.12, y: window.innerHeight * 0.02 };

      gsap.set(".t-closed", { autoAlpha: 1 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: intro, start: "top top",
          end: phone ? "+=200%" : "+=320%",
          pin: true, scrub: 1, invalidateOnRefresh: true,
          snap: { snapTo: [0, 1], directional: true, delay: 0.15, duration: { min: 0.4, max: 1.2 }, ease: "power2.inOut" }
        }
      });
      tl.fromTo(".t-closed", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.12 }, 0.02)
        // the camera: the box settles from huge to its place, tips toward you and turns slowly the whole way
        .fromTo(stage, { scale: CLOSED.scale, x: CLOSED.x, y: CLOSED.y }, { scale: OPEN.scale, x: OPEN.x, y: OPEN.y, duration: 0.5, ease: "power2.inOut" }, 0)
        .fromTo(box3d, { "--rx": "-16deg", "--ry": "-30deg" }, { "--rx": "-34deg", "--ry": "-44deg", duration: 0.9, ease: "power1.inOut" }, 0)
        // 1) the long side flaps swing open; the band splits down the middle
        .fromTo(box3d, { "--o1": 0 }, { "--o1": 1, duration: 0.24, ease: "power2.inOut" }, 0.18)
        // 2) then the short flaps
        .fromTo(box3d, { "--o2": 0 }, { "--o2": 1, duration: 0.2, ease: "power2.inOut" }, 0.38)
        // 3) warm light from inside
        .fromTo(box3d, { "--glow": 0 }, { "--glow": 1, duration: 0.25 }, 0.44)
        // 4) the items rise one after another, but stay partly inside
        .fromTo(items, { "--rise": 0 }, { "--rise": 1, duration: 0.26, stagger: 0.05, ease: "back.out(1.4)" }, 0.5)
        .fromTo(".t-open", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.14 }, 0.74)
        .to({}, { duration: 0.25 });   // hold the open box before the page moves on
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}
