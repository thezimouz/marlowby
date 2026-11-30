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
// Every heading and paragraph that isn't already animated gets a soft entrance too
document.querySelectorAll("main h2, main h3, main .lede, main .big-sentence, main .bleed-text > p, main .promo-text > *, main .nearby-head > *")
  .forEach((el) => { if (!el.closest(".reveal, [data-stagger], .intro, .reel-track, .nearby-results, .map-card")) el.classList.add("soft"); });
const revealTargets = [
  ...document.querySelectorAll(".soft"),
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

// 2b. Smooth page changes: in browsers without view transitions, fade the page out before
//     following a link to another page of the site (the next page then rises in).
if (!reduceMotion && !("startViewTransition" in document)) {
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !url.pathname.endsWith(".html") || url.pathname === location.pathname) return;
    e.preventDefault();
    document.body.classList.add("is-leaving");
    setTimeout(() => (location.href = url.href), 220);
  });
  window.addEventListener("pageshow", () => document.body.classList.remove("is-leaving"));   // coming back with the Back button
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
    { name: "Seattle", state: "Washington", when: "Next month" },
    { name: "Portland", state: "Maine", when: "In two months" },
    { name: "Austin", state: "Texas", when: "Two months ago" },
    { name: "Santa Fe", state: "New Mexico", when: "Last month" }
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

// 6a. Homepage city slider: this month's city starts in the middle; earlier cities sit to the left,
//     upcoming ones to the right, and a "See all cities" card waits at each end.
//     Swipe, drag with the mouse, use the arrows or tabs; every move glides with an ease.
const reel = document.getElementById("reelTrack");
if (reel) {
  const slides = [...reel.children];
  const tabs = [...document.querySelectorAll(".reel-tab")];
  const start = Math.max(0, slides.findIndex((s) => s.classList.contains("is-now")));
  let at = start, anim = 0;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // slow, fast, slow
  const targetFor = (i) => slides[i].offsetLeft - (reel.clientWidth - slides[i].offsetWidth) / 2;
  const clamp = (i) => Math.max(0, Math.min(slides.length - 1, i));

  function mark(i) {
    at = i;
    tabs.forEach((t) => { const on = Number(t.dataset.reel) === i; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", String(on)); });
  }
  function go(i) {
    at = clamp(i); mark(at);
    const from = reel.scrollLeft, to = targetFor(at);
    cancelAnimationFrame(anim);
    if (reduceMotion) { reel.scrollLeft = to; return; }
    const dur = 700, t0 = performance.now();
    reel.classList.add("is-dragging");
    const step = (now) => {
      const t = Math.min((now - t0) / dur, 1);
      reel.scrollLeft = from + (to - from) * ease(t);
      if (t < 1) anim = requestAnimationFrame(step);
      else { anim = 0; reel.classList.remove("is-dragging"); }
    };
    anim = requestAnimationFrame(step);
  }

  // Cards away from the middle shrink a little and fade slightly
  let ticking = false;
  function paint() {
    ticking = false;
    const mid = reel.scrollLeft + reel.clientWidth / 2;
    let best = 0, bestD = Infinity;
    slides.forEach((s, i) => {
      const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid) / s.offsetWidth;
      if (d < bestD) { bestD = d; best = i; }
      const k = Math.min(d, 1.5) / 1.5;
      s.style.setProperty("--s", (1 - 0.1 * k).toFixed(3));
      s.style.setProperty("--o", (1 - 0.3 * k).toFixed(3));
    });
    if (best !== at && !reel.classList.contains("is-dragging")) mark(best);
  }
  reel.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  window.addEventListener("resize", () => { reel.scrollLeft = targetFor(at); paint(); });

  // Mouse drag (touch screens already swipe on their own)
  let down = false, startX = 0, startLeft = 0, moved = 0;
  reel.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    down = true; moved = 0; startX = e.clientX; startLeft = reel.scrollLeft; cancelAnimationFrame(anim);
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
      const mid = reel.scrollLeft + reel.clientWidth / 2;
      let near = 0, nd = Infinity;
      slides.forEach((s, i) => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (d < nd) { nd = d; near = i; } });
      if (near === at && Math.abs(moved) > 60) near = at + (moved < 0 ? 1 : -1);
      go(near);
    } else reel.classList.remove("is-dragging");
  });
  reel.addEventListener("click", (e) => { if (Math.abs(moved) > 4) { e.preventDefault(); moved = 0; } }, true);

  tabs.forEach((t) => t.addEventListener("click", () => go(Number(t.dataset.reel))));
  document.getElementById("reelPrev").addEventListener("click", () => go(at - 1));
  document.getElementById("reelNext").addEventListener("click", () => go(at + 1));
  reel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
  });
  // Start on this month's city, in the middle
  const settle = () => { reel.scrollLeft = targetFor(start); mark(start); paint(); };
  settle();
  window.addEventListener("load", settle);
}

// 5b. "What's near you": historic sites, restaurants and hotels within 40 miles.
//     Uses the browser's location (or a typed city/ZIP), rounded to about 1 km, and free OpenStreetMap services:
//     Nominatim to look up a typed place, Overpass to find places. Leaflet draws the map (loaded only when needed).
const nearby = document.getElementById("nearby");
if (nearby) {
  const RADIUS = 64374;   // 40 miles in meters
  const statusEl = document.getElementById("nearbyStatus");
  const results = document.getElementById("nearbyResults");
  const list = document.getElementById("nearbyList");
  const tabs = [...nearby.querySelectorAll(".nearby-tab")];
  let places = { history: [], food: [], stay: [] }, kind = "history", map = null, layer = null, here = null;

  const say = (t) => (statusEl.textContent = t);
  const miles = (a, b) => {   // distance between two points, in miles
    const R = 3958.8, r = (d) => d * Math.PI / 180;
    const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };
  const loadLeaflet = () => window.L ? Promise.resolve() : new Promise((ok, fail) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; document.head.appendChild(css);
    const js = document.createElement("script"); js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"; js.onload = ok; js.onerror = fail; document.head.appendChild(js);
  });

  async function overpass(filter, limit) {
    const q = `[out:json][timeout:25];(${filter});out center ${limit};`;
    const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
    if (!res.ok) throw new Error("search failed");
    return (await res.json()).elements.map((e) => ({
      name: e.tags && e.tags.name, lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, tags: e.tags || {}
    })).filter((p) => p.name && p.lat);
  }

  async function search(lat, lon, label) {
    here = { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 };   // about 1 km
    const at = `(around:${RADIUS},${here.lat},${here.lon})`;
    say("Searching within 40 miles of " + label + "…");
    try {
      const [history, food, stay] = await Promise.all([
        overpass(`nwr["historic"]["name"]${at};nwr["tourism"~"museum|monument|attraction"]["name"]${at};`, 150),
        overpass(`nwr["amenity"="restaurant"]["name"]${at};`, 150),
        overpass(`nwr["tourism"~"hotel|guest_house"]["name"]${at};`, 80)
      ]);
      const prep = (arr) => arr.map((p) => ({ ...p, mi: miles(here, p) }))
        .sort((a, b) => (b.tags.wikipedia || b.tags.wikidata ? 1 : 0) - (a.tags.wikipedia || a.tags.wikidata ? 1 : 0) || a.mi - b.mi)
        .slice(0, 12);
      places = { history: prep(history), food: prep(food), stay: prep(stay) };
      tabs.forEach((t) => (t.querySelector("span").textContent = places[t.dataset.kind].length));
      say("");
      results.hidden = false;
      await loadLeaflet().catch(() => null);
      show(kind);
    } catch (e) {
      say("The place search isn't answering right now. Try again in a minute.");
    }
  }

  function show(k) {
    kind = k;
    tabs.forEach((t) => { const on = t.dataset.kind === k; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", String(on)); });
    list.innerHTML = "";
    const items = places[k];
    if (!items.length) { list.innerHTML = "<li class='nearby-empty'>Nothing found within 40 miles.</li>"; }
    items.forEach((p, i) => {
      const li = document.createElement("li");
      const story = p.tags.wikipedia || p.tags.wikidata;
      const type = (p.tags.historic || p.tags.tourism || p.tags.cuisine || p.tags.amenity || "").replace(/_/g, " ").split(";")[0];
      li.innerHTML = `<button type="button"><span class="n-num">${i + 1}</span><span class="n-body"><strong></strong><span class="n-meta"></span></span>${story ? '<span class="n-story">Has a story</span>' : ""}</button>`;
      li.querySelector("strong").textContent = p.name;
      li.querySelector(".n-meta").textContent = (type ? type + " · " : "") + p.mi.toFixed(1) + " mi";
      li.querySelector("button").addEventListener("click", () => map && map.flyTo([p.lat, p.lon], 15, { duration: reduceMotion ? 0 : 1 }));
      list.appendChild(li);
    });
    if (!window.L) return;
    if (!map) {
      map = L.map("nearbyMap", { scrollWheelZoom: false });
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { maxZoom: 18, subdomains: "abcd",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(map);
    }
    if (layer) layer.remove();
    layer = L.layerGroup().addTo(map);
    L.circleMarker([here.lat, here.lon], { radius: 7, color: "#fff", weight: 2, fillColor: "#c9a86a", fillOpacity: 1 }).addTo(layer).bindTooltip("You");
    items.forEach((p, i) => L.marker([p.lat, p.lon], { icon: L.divIcon({ className: "n-pin", html: String(i + 1), iconSize: [26, 26] }) }).addTo(layer).bindTooltip(p.name));
    const pts = items.map((p) => [p.lat, p.lon]).concat([[here.lat, here.lon]]);
    map.fitBounds(L.latLngBounds(pts).pad(0.15));
    setTimeout(() => map.invalidateSize(), 50);
  }
  tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.kind)));

  document.getElementById("nearbyGo").addEventListener("click", () => {
    if (!navigator.geolocation) { say("This browser can't share its location. Type a city or ZIP code instead."); return; }
    say("Asking your browser for your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => search(pos.coords.latitude, pos.coords.longitude, "you"),
      () => say("No location shared. Type a city or ZIP code instead."),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  });
  document.getElementById("nearbyForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = document.getElementById("nearbyPlace").value.trim();
    if (!q) return;
    say("Looking up " + q + "…");
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=" + encodeURIComponent(q));
      const [hit] = await r.json();
      if (!hit) { say("Couldn't find " + q + ". Try a city name or ZIP code."); return; }
      search(Number(hit.lat), Number(hit.lon), hit.display_name.split(",").slice(0, 2).join(","));
    } catch (err) { say("The place search isn't answering right now. Try again in a minute."); }
  });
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

      // Closed: a massive box running off the edge of the screen. Open: settled, tipped toward you.
      const vw = window.innerWidth, vh = window.innerHeight;
      const CLOSED = phone ? { scale: 1.7, x: vw * 0.12, y: vh * 0.06 }
                   : tablet ? { scale: 1.9, x: vw * 0.18, y: vh * 0.08 }
                   : { scale: 2.1, x: vw * 0.32, y: vh * 0.22 };
      const OPEN = phone ? { scale: 1, x: 0, y: 0 } : { scale: 1.05, x: vw * 0.13, y: vh * 0.02 };

      gsap.set(".t-closed", { autoAlpha: 1 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: intro, start: "top top",
          end: phone ? "+=130%" : "+=180%",
          pin: true, scrub: 0.6, invalidateOnRefresh: true,
          snap: { snapTo: [0, 1], directional: true, delay: 0.1, duration: { min: 0.3, max: 0.8 }, ease: "power2.inOut" }
        }
      });
      tl.fromTo(".t-closed", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.1 }, 0)
        // the camera: the box comes in from huge, tips toward you and turns a little
        .fromTo(stage, { scale: CLOSED.scale, x: CLOSED.x, y: CLOSED.y }, { scale: OPEN.scale, x: OPEN.x, y: OPEN.y, duration: 0.42, ease: "power2.inOut" }, 0)
        .fromTo(box3d, { "--rx": "-12deg", "--ry": "-16deg" }, { "--rx": "-36deg", "--ry": "-26deg", duration: 0.6, ease: "power1.inOut" }, 0)
        // 1) the long front and back flaps swing open; the band splits
        .fromTo(box3d, { "--o1": 0 }, { "--o1": 1, duration: 0.18, ease: "power2.inOut" }, 0.12)
        // 2) then the short side flaps
        .fromTo(box3d, { "--o2": 0 }, { "--o2": 1, duration: 0.15, ease: "power2.inOut" }, 0.26)
        // 3) warm light from inside
        .fromTo(box3d, { "--glow": 0 }, { "--glow": 1, duration: 0.2 }, 0.3)
        // 4) everything inside lifts out of the paper, but stays in the box
        .fromTo(items, { "--rise": 0 }, { "--rise": 1, duration: 0.2, stagger: 0.025, ease: "back.out(1.5)" }, 0.34)
        .fromTo(".t-open", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.5)
        .to({}, { duration: 0.12 });   // short hold on the open box
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}
