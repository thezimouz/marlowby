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

// 6. Cities map: a real, zoomable map (Leaflet with OpenStreetMap's map tiles; no API key needed).
//    Choosing a city (pin, button or arrows) zooms out, draws a path from the last city to the new one,
//    then flies in on it and shows its card. x or Escape zooms back out to the whole country.
const mapEl = document.getElementById("realMap");
if (mapEl && window.L) {
  const buttons = [...document.querySelectorAll(".city-chips .map-pin")];
  const CITIES = buttons.map((b) => ({ name: b.dataset.name, state: b.dataset.state, when: b.dataset.when, ll: [+b.dataset.lat, +b.dataset.lng] }));
  const unsplash = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=70&w=${w}`;
  const unsplashSet = (id) => [480, 800, 1200, 1800].map((w) => `${unsplash(id, w)} ${w}w`).join(", ");
  const card = document.getElementById("mapCard"), panel = document.getElementById("cityPanel");
  const US = L.latLngBounds([[25, -124], [49, -67]]);
  const CITY_ZOOM = 11;
  const map = L.map(mapEl, { zoomControl: true, scrollWheelZoom: false, attributionControl: true, zoomSnap: 0.25 });
  // OpenStreetMap's own map tiles: free, no API key needed
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, keepBuffer: 6, updateWhenZooming: false,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  map.fitBounds(US, { padding: [20, 20] });
  // one round pin per city, with its name beside it
  const pins = CITIES.map((c, i) => {
    const m = L.marker(c.ll, { icon: L.divIcon({ className: "city-pin", html: `<span class="city-pin-dot"></span><span class="city-pin-name">${c.name}</span>`, iconSize: [18, 18], iconAnchor: [9, 9] }), keyboard: true, title: c.name }).addTo(map);
    m.on("click", () => zoomTo(i));
    return m;
  });
  // The gold paths are drawn on their own canvas laid over the map and redrawn on every frame of a
  // zoom or pan, so the line keeps the same thickness and dash size at every zoom level.
  const tripCanvas = document.createElement("canvas");
  tripCanvas.className = "trip-canvas";
  mapEl.appendChild(tripCanvas);
  const trips = [];   // { pts, shown } where shown is how much of the path is drawn (0 to 1)
  let current = -1, busy = 0;
  function renderTrips() {
    const w = mapEl.clientWidth, h = mapEl.clientHeight, dpr = window.devicePixelRatio || 1;
    if (tripCanvas.width !== Math.round(w * dpr) || tripCanvas.height !== Math.round(h * dpr)) {
      tripCanvas.width = Math.round(w * dpr); tripCanvas.height = Math.round(h * dpr);
    }
    const ctx = tripCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    trips.forEach((t, k) => {
      const latest = k === trips.length - 1;
      const n = Math.max(2, Math.round(t.shown * (t.pts.length - 1)) + 1);
      ctx.beginPath();
      t.pts.slice(0, n).forEach((ll, j) => {
        const p = map.latLngToContainerPoint(ll);
        j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
      });
      ctx.strokeStyle = latest ? "rgba(222, 181, 84, 1)" : "rgba(222, 181, 84, .4)";
      ctx.lineWidth = latest ? 4 : 3;
      ctx.lineCap = "round";
      ctx.setLineDash([8, 9]);
      ctx.stroke();
    });
  }
  map.on("move zoom resize viewreset", renderTrips);

  // a gentle curve between two places, as a list of points (drawn bit by bit)
  function curve(a, b, n = 80) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ctrl = [mid[0] + d * 0.25, mid[1]];
    return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * ctrl[0] + t * t * b[0], u * u * a[1] + 2 * u * t * ctrl[1] + t * t * b[1]]; });
  }
  function drawLine(pts, ms, done) {
    const trip = { pts, shown: reduceMotion ? 1 : 0 };
    trips.push(trip);
    if (reduceMotion) { renderTrips(); done(); return; }
    const start = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - start) / ms);
      trip.shown = 1 - Math.pow(1 - t, 3);   // ease out
      renderTrips();
      if (t < 1) requestAnimationFrame(step); else done();
    })(start);
  }

  function fillPanel(i) {
    const c = CITIES[i];
    document.getElementById("cityTag").textContent = c.when;
    document.getElementById("cityName").textContent = c.name + ", " + c.state;
    const desc = document.getElementById("cityDesc");
    desc.textContent = buttons[i].dataset.desc;
    document.getElementById("itemTrack").scrollLeft = 0;
    document.querySelectorAll("#itemTrack .track-item").forEach((t) => { t.hidden = t.dataset.city !== c.name; });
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
    pins.forEach((m, j) => m.getElement() && m.getElement().classList.toggle("is-active", j === i));
  }
  function showCard(i) {
    const c = CITIES[i];
    document.getElementById("mapTag").textContent = c.when;
    document.getElementById("mapName").textContent = c.name;
    document.getElementById("mapDesc").textContent = buttons[i].dataset.short;
    const mp = document.getElementById("mapPhoto");
    mp.src = unsplash(buttons[i].dataset.photo, 640); mp.alt = buttons[i].dataset.alt;
    card.hidden = false; card.classList.add("is-hidden-anim");
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove("is-hidden-anim")));
  }
  // the city sits a little left of center so the card on the right doesn't cover it
  const centerFor = (ll, z) => { const p = map.project(ll, z).add([map.getSize().x * 0.18, 0]); return map.unproject(p, z); };

  function zoomTo(i) {
    i = (i + CITIES.length) % CITIES.length;
    if (i === current) return;
    const from = current; current = i; const run = ++busy;
    setActive(i); fillPanel(i); card.hidden = true;
    const c = CITIES[i];
    if (reduceMotion) { map.setView(centerFor(c.ll, CITY_ZOOM), CITY_ZOOM); showCard(i); return; }
    if (from < 0) {
      map.flyTo(centerFor(c.ll, CITY_ZOOM), CITY_ZOOM, { duration: 1.3, easeLinearity: 0.2 });
      map.once("moveend", () => run === busy && showCard(i));
      return;
    }
    // One smooth flight: Leaflet's flyTo pulls back and swoops in on the new city,
    // while the gold path draws itself from the last city at the same time.
    drawLine(curve(CITIES[from].ll, c.ll), 1000, () => {});
    map.flyTo(centerFor(c.ll, CITY_ZOOM), CITY_ZOOM, { duration: 1.5, easeLinearity: 0.2 });
    map.once("moveend", () => run === busy && showCard(i));
  }
  function zoomOut() {
    current = -1; busy++; setActive(-1); card.hidden = true;
    map.flyToBounds(US, { duration: reduceMotion ? 0 : 1.1, easeLinearity: 0.2, padding: [20, 20] });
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
  fillPanel(0);   // start zoomed out on the whole country; the panel below shows this month's city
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
    tabs.forEach((t) => { const on = Number(t.dataset.reel) === i; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", String(on));
      if (on) t.parentElement.scrollTo({ left: t.offsetLeft - t.parentElement.clientWidth / 2 + t.offsetWidth / 2, behavior: "smooth" }); });   // keep the active tab in view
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
      L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", { maxZoom: 18, subdomains: "abcd",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(map);
    }
    if (layer) layer.remove();
    layer = L.layerGroup().addTo(map);
    L.circleMarker([here.lat, here.lon], { radius: 7, color: "#fff", weight: 2, fillColor: "#ffd77a", fillOpacity: 1 }).addTo(layer).bindTooltip("You");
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

// 5. Promotions cart: "Add to cart" puts a deal in the cart that slides in from the right.
//    Change amounts, remove items, send the order as a gift, see the total. Saved in this browser.
const cartList = document.getElementById("cartList");
if (cartList) {
  const KEY = "marlowby-cart";
  const money = (n) => "$" + n.toLocaleString("en-US");
  const $ = (id) => document.getElementById(id);
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { cart = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* still works on the page */ } };

  function render() {
    cartList.innerHTML = "";
    let total = 0, count = 0;
    cart.forEach((item, i) => {
      total += item.price * item.qty; count += item.qty;
      const li = document.createElement("li");
      li.className = "cart-item";
      li.innerHTML = `<div class="cart-item-info"><strong></strong><span></span></div>
        <div class="qty" role="group"><button type="button" class="qty-btn" aria-label="One fewer">&minus;</button><span class="qty-n"></span><button type="button" class="qty-btn" aria-label="One more">+</button></div>
        <button type="button" class="cart-remove">Remove</button>`;
      li.querySelector("strong").textContent = item.name;
      li.querySelector(".cart-item-info span").textContent = money(item.price) + (item.id === "bogo" ? " · includes a free box for a friend" : "");
      li.querySelector(".qty-n").textContent = item.qty;
      const [minus, plus] = li.querySelectorAll(".qty-btn");
      minus.addEventListener("click", () => { item.qty--; if (item.qty < 1) cart.splice(i, 1); save(); render(); });
      plus.addEventListener("click", () => { item.qty = Math.min(item.qty + 1, 10); save(); render(); });
      li.querySelector(".cart-remove").addEventListener("click", () => { cart.splice(i, 1); save(); render(); });
      cartList.appendChild(li);
    });
    $("cartEmpty").hidden = cart.length > 0;
    $("cartTotals").hidden = $("cartGiftBox").hidden = cart.length === 0;
    $("cartSub").textContent = $("cartTotal").textContent = money(total);
    $("checkoutBtn").disabled = cart.length === 0;
    $("cartBtn").textContent = "Cart (" + count + ")";
  }

  const cartPanel = window.bootstrap ? bootstrap.Offcanvas.getOrCreateInstance($("cart")) : null;
  document.querySelectorAll(".promo .add-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = cart.find((x) => x.id === btn.dataset.id);
      if (found) found.qty = Math.min(found.qty + 1, 10);
      else cart.push({ id: btn.dataset.id, name: btn.dataset.name, price: Number(btn.dataset.price), qty: 1 });
      save(); render();
      $("checkoutMsg").textContent = "";
      if (cartPanel) cartPanel.show();
    });
  });
  $("cartGift").addEventListener("change", () => ($("cartGiftFields").hidden = !$("cartGift").checked));
  $("checkoutBtn").addEventListener("click", () => {
    if ($("cartGift").checked && !$("cartGiftName").value.trim()) { $("checkoutMsg").textContent = "Add the name of the person you're sending it to."; return; }
    const who = $("cartGift").checked ? " It will go to " + $("cartGiftName").value.trim() + " as a gift." : "";
    $("checkoutMsg").textContent = "Order placed (this is a student project, so nothing is charged or shipped)." + who;
    cart = []; save(); render();
  });
  render();
}

// 8. Reviews, shared online through the team's Google Form and Google Sheet.
//    Posting sends the review to the Google Form. The page reads the form's Sheet (published as CSV)
//    and shows only rows the team has marked "Yes" in its Approved column, so spam never appears.
//    Fill in REVIEWS_SETUP once the form and sheet exist; until then reviews stay in this browser only.
const REVIEWS_SETUP = {
  form: "https://docs.google.com/forms/d/e/1FAIpQLSdX9o8m8pbTSuoyNDUS52ydD06e6kdkfWQXfEPFWwtxd17aYA/formResponse",
  fields: { name: "entry.2058578363", plan: "entry.152799344", city: "entry.1115089893", rating: "entry.1173052804", text: "entry.539551948" },
  // the team Sheet, readable by anyone with the link; only rows marked "yes" in Approved appear
  sheetCsv: "https://docs.google.com/spreadsheets/d/1mAwuPc206xM3dPd9nSvCGMwCJlJRzjVLZMQkyCCzsqE/gviz/tq?tqx=out:csv&headers=1&gid=1075383197"
};
const reviewList = document.getElementById("reviewList");
const spotlights = [...document.querySelectorAll("[data-review-spotlight]")];
const online = !!(REVIEWS_SETUP.form && REVIEWS_SETUP.sheetCsv);
const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

function reviewItem(r, isNew) {
  const li = document.createElement("li");
  li.className = "review is-visible" + (isNew ? " is-new" : "");
  li.dataset.rating = r.rating;
  const st = document.createElement("p"); st.className = "stars"; st.textContent = stars(r.rating);
  st.setAttribute("aria-label", r.rating + " out of 5 stars");
  const bq = document.createElement("blockquote"); bq.className = "mb-3";
  const q = document.createElement("p"); q.className = "mb-0"; q.textContent = r.text; bq.appendChild(q);
  const who = document.createElement("p"); who.className = "who mb-0";
  const nm = document.createElement("strong"); nm.textContent = r.name;
  const meta = document.createElement("span"); meta.textContent = [r.plan, r.city && r.city + " box", r.date].filter(Boolean).join(" · ");
  who.append(nm, meta);
  li.append(st, bq, who);
  return li;
}

// a small CSV reader (handles quotes, commas and line breaks inside a review)
function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
function rowsToReviews(rows) {
  const head = (rows.shift() || []).map((h) => h.toLowerCase());
  const col = (...words) => head.findIndex((h) => words.some((w) => h.includes(w)));
  const c = { time: col("timestamp"), name: col("name"), plan: col("plan"), city: col("box", "city"), rating: col("rating", "star"), text: col("review"), ok: col("approved") };
  return rows.filter((r) => c.ok >= 0 && /^(yes|y|true|approved|x)$/i.test((r[c.ok] || "").trim()))
    .map((r) => {
      const when = new Date(r[c.time]);
      return {
        name: (r[c.name] || "").trim(), plan: (r[c.plan] || "").trim(), city: (r[c.city] || "").trim(),
        rating: Math.max(1, Math.min(5, parseInt(r[c.rating], 10) || 5)), text: (r[c.text] || "").trim(),
        when: isNaN(when) ? 0 : when.getTime(),
        date: isNaN(when) ? "" : when.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      };
    })
    .filter((r) => r.name && r.text)
    .sort((x, y) => y.when - x.when);
}

// SPOTLIGHT: one good review at a time (4 or 5 stars), fading to the next every 7 seconds
function startSpotlight(all) {
  const good = all.filter((r) => r.rating >= 4);
  spotlights.forEach((el) => {
    const section = el.closest(".review-home");
    if (!good.length) { el.hidden = true; if (section) section.hidden = true; return; }
    el.hidden = false; if (section) section.hidden = false;
    el.innerHTML = '<p class="stars" aria-hidden="true"></p><blockquote><p></p></blockquote><figcaption><strong></strong><span></span></figcaption><div class="spot-dots" role="group" aria-label="Choose a review"></div>';
    const [st, q, nm, meta, dots] = ["p.stars", "blockquote p", "figcaption strong", "figcaption span", ".spot-dots"].map((sel) => el.querySelector(sel));
    let i = 0, timer = null;
    function show(k) {
      i = (k + good.length) % good.length; const r = good[i];
      el.classList.add("is-fading");
      setTimeout(() => {
        st.textContent = stars(r.rating); q.textContent = "“" + r.text + "”"; nm.textContent = r.name;
        meta.textContent = [r.plan, r.city && r.city + " box"].filter(Boolean).join(" · ");
        [...dots.children].forEach((d, j) => d.setAttribute("aria-current", String(j === i)));
        el.classList.remove("is-fading");
      }, reduceMotion ? 0 : 350);
    }
    if (good.length > 1) good.forEach((_, j) => {
      const d = document.createElement("button"); d.type = "button"; d.setAttribute("aria-label", "Review " + (j + 1));
      d.addEventListener("click", () => { show(j); restart(); }); dots.appendChild(d);
    });
    const restart = () => { clearInterval(timer); if (good.length > 1 && !reduceMotion) timer = setInterval(() => show(i + 1), 7000); };
    el.addEventListener("mouseenter", () => clearInterval(timer)); el.addEventListener("mouseleave", restart);
    show(0); restart();
  });
}

function updateSummary(all) {
  const out = document.getElementById("reviewSummary");
  if (!out) return;
  if (!all.length) { out.textContent = "No reviews yet. Be the first."; return; }
  const avg = all.reduce((a, r) => a + r.rating, 0) / all.length;
  out.innerHTML = "";
  const st = document.createElement("span"); st.className = "stars-inline"; st.textContent = stars(Math.round(avg)) + " ";
  out.append(st, document.createTextNode(avg.toFixed(1) + " out of 5 from " + all.length + (all.length === 1 ? " review" : " reviews")));
}

const LOCAL_KEY = "marlowby-reviews";
function localReviews() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); } catch (e) { return []; } }
let allReviews = [];
function showAll(list) {
  allReviews = list;
  if (reviewList) { reviewList.innerHTML = ""; list.forEach((r) => reviewList.appendChild(reviewItem(r, false))); updateSummary(list); }
  startSpotlight(list);
}
if (reviewList || spotlights.length) {
  if (online) {
    fetch(REVIEWS_SETUP.sheetCsv, { cache: "no-store" })
      .then((res) => res.text()).then((t) => showAll(rowsToReviews(parseCsv(t))))
      .catch(() => { const out = document.getElementById("reviewSummary"); if (out) out.textContent = "Reviews couldn't load right now. Try again in a minute."; startSpotlight([]); });
  } else {
    showAll(localReviews());
  }
}

const reviewForm = document.getElementById("reviewForm");
if (reviewForm) {
  const name = document.getElementById("rvName"), text = document.getElementById("rvText");
  const count = document.getElementById("rvCount");
  if (!online) document.getElementById("rvNote").textContent = "Reviews are saved in this browser until the team's review sheet is connected.";
  text.addEventListener("input", () => (count.textContent = text.value.length + " / 500"));
  reviewForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const rating = reviewForm.querySelector("input[name=rating]:checked");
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
    const done = document.getElementById("rvDone");
    const finish = (msg) => { reviewForm.reset(); count.textContent = "0 / 500"; done.textContent = msg; };
    if (online) {
      const f = REVIEWS_SETUP.fields, body = new URLSearchParams();
      body.append(f.name, r.name); body.append(f.plan, r.plan); body.append(f.city, r.city);
      body.append(f.rating, String(r.rating)); body.append(f.text, r.text);
      done.textContent = "Sending…";
      // Google Forms doesn't answer cross-site requests, so the reply can't be read; a network error still lands in catch
      fetch(REVIEWS_SETUP.form, { method: "POST", mode: "no-cors", body })
        .then(() => finish("Thanks! Your review will show up for everyone once our team approves it."))
        .catch(() => { done.textContent = "That didn't send. Check your connection and try again."; });
    } else {
      const saved = localReviews(); saved.unshift(r);
      try { localStorage.setItem(LOCAL_KEY, JSON.stringify(saved)); } catch (err) { /* still shown below */ }
      showAll(saved);
      finish("Thanks. Your review is at the top of the list.");
      reviewList.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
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
function setLogo() {
  document.body.classList.add("logo-open");   // the full logo always shows in the header
  const up = document.getElementById("toTop");
  if (up) up.classList.toggle("is-shown", window.scrollY > 600);
}
document.getElementById("toTop")?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));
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
  if (!(window.gsap && window.ScrollTrigger)) box3d.classList.add("is-opening");   // no animation library: show the open box
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add({
      motion: "(prefers-reduced-motion: no-preference)",
      phone: "(max-width: 640px)",
      tablet: "(min-width: 641px) and (max-width: 1024px)"
    }, (ctx) => {
      const { motion, phone, tablet } = ctx.conditions;
      if (!motion) { box3d.classList.add("is-opening"); return; }   // reduced motion: the open box, nothing moves

      // Closed: a massive box running off the edge of the screen. Open: settled, tipped toward you.
      const vw = window.innerWidth, vh = window.innerHeight;
      const CLOSED = phone ? { scale: 1.7, x: vw * 0.12, y: vh * 0.06 }
                   : tablet ? { scale: 1.9, x: vw * 0.18, y: vh * 0.08 }
                   : { scale: 1.45, x: vw * 0.26, y: vh * 0.24 };
      const OPEN = phone ? { scale: 1, x: 0, y: 0 } : { scale: 1, x: vw * 0.17, y: vh * 0.12 };

      gsap.set(".t-closed", { autoAlpha: 1 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: intro, start: "top top",
          end: phone ? "+=90%" : "+=110%",
          pin: true, scrub: 0.6, invalidateOnRefresh: true,
          snap: { snapTo: [0, 1], directional: true, delay: 0.1, duration: { min: 0.3, max: 0.8 }, ease: "power2.inOut" }
        }
      });
      tl.eventCallback("onUpdate", () => box3d.classList.toggle("is-opening", tl.progress() > 0.1));
      tl.fromTo(".t-closed", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.1 }, 0)
        // the camera: the box comes in from huge, tips toward you and turns a little
        .fromTo(stage, { scale: CLOSED.scale, x: CLOSED.x, y: CLOSED.y }, { scale: OPEN.scale, x: OPEN.x, y: OPEN.y, duration: 0.42, ease: "power2.inOut" }, 0)
        .fromTo(box3d, { "--rx": "-50deg", "--ry": "-6deg" }, { "--rx": "-70deg", "--ry": "-10deg", duration: 0.6, ease: "power1.inOut" }, 0)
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

// 9. Subscribe: four steps (plan, length, details, review) with a live order summary.
//    Longer plans cost less per month. Nothing is charged: this is a student project.
const subForm = document.getElementById("subForm");
if (subForm) {
  const PRICES = JSON.parse(subForm.dataset.prices);   // plan -> [monthly, 3-month, 6-month, 12-month] price per month
  const LEN = { "1": 0, "3": 1, "6": 2, "12": 3 };
  const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const stepsEls = [...subForm.querySelectorAll(".sub-step")];
  const marks = [...subForm.querySelectorAll(".steps li")];
  const back = document.getElementById("subBack"), next = document.getElementById("subNext");
  const $ = (id) => document.getElementById(id);
  let step = 0;

  // A plan picked on the Plans page comes in the address: subscribe.html?plan=Insider&months=6
  const params = new URLSearchParams(location.search);
  const presetPlan = subForm.querySelector(`input[name=plan][value="${params.get("plan")}"]`);
  if (presetPlan) presetPlan.checked = true;
  const presetLen = subForm.querySelector(`input[name=months][value="${params.get("months")}"]`);
  if (presetLen) presetLen.checked = true;

  const plan = () => subForm.querySelector("input[name=plan]:checked").value;
  const months = () => subForm.querySelector("input[name=months]:checked").value;

  function summary() {
    const p = plan(), m = Number(months()), per = PRICES[p][LEN[m]], monthly = PRICES[p][0];
    $("osPlan").textContent = p;
    $("osPrice").innerHTML = money(per) + "<small> /month</small>";
    $("osLen").textContent = m === 1 ? "Monthly" : m + " months";
    const save = (monthly - per) * m;
    $("osSaveRow").hidden = save === 0;
    $("osSave").textContent = money(save);
    $("osTotalLabel").textContent = m === 1 ? "Due each month" : "Due today";
    $("osTotal").textContent = money(per * m);
    $("osGift").hidden = !$("isGift").checked;
    // length step: price per month and savings for this plan
    subForm.querySelectorAll(".len-price").forEach((el) => {
      const mm = Number(el.dataset.months), pp = PRICES[p][LEN[mm]];
      el.innerHTML = money(pp) + "<small>/mo</small>";
    });
    subForm.querySelectorAll(".len-note").forEach((el) => {
      const mm = Number(el.dataset.months), pp = PRICES[p][LEN[mm]];
      el.textContent = mm === 1 ? "Skip or cancel anytime" : money(pp * mm) + " up front · save " + money((monthly - pp) * mm);
    });
  }

  function show(i) {
    step = i;
    stepsEls.forEach((el) => (el.hidden = Number(el.dataset.step) !== i));
    marks.forEach((li) => { const n = Number(li.dataset.step); li.classList.toggle("is-current", n === i); li.classList.toggle("is-done", n < i); });
    back.disabled = i === 0;
    next.textContent = i === 3 ? "Confirm subscription" : "Continue";
    $("subNav").hidden = i === 4;
    if (i === 3) review();
    const top = subForm.getBoundingClientRect().top + scrollY - 100;
    if (scrollY > top) window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
    const h = stepsEls[i].querySelector("h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }

  function err(id, msg) { $(id + "Err").textContent = msg; $(id).classList.toggle("is-bad", !!msg); return !msg; }
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  function valid(i) {
    if (i === 1 && $("isGift").checked) {
      const a = err("gName", $("gName").value.trim() ? "" : "Enter their name.");
      const b = err("gEmail", emailOk($("gEmail").value.trim()) ? "" : "Enter a valid email.");
      return a && b;
    }
    if (i === 2) {
      const a = err("sName", $("sName").value.trim() ? "" : "Enter your name.");
      const b = err("sEmail", emailOk($("sEmail").value.trim()) ? "" : "Enter a valid email.");
      const c = err("sZip", /^\d{5}$/.test($("sZip").value.trim()) ? "" : "Enter a 5-digit ZIP code.");
      return a && b && c;
    }
    if (i === 3) { $("sAgreeErr").textContent = $("sAgree").checked ? "" : "Please agree to the terms."; return $("sAgree").checked; }
    return true;
  }

  function review() {
    const p = plan(), m = Number(months()), per = PRICES[p][LEN[m]];
    const rows = [["Plan", p], ["Length", m === 1 ? "Monthly, skip or cancel anytime" : m + " months"], ["Price", money(per) + " a month"],
      [m === 1 ? "Due each month" : "Due today", money(per * m)], ["First box", $("sStart").value], ["Name", $("sName").value.trim()],
      ["Email", $("sEmail").value.trim()], ["Ships to ZIP", $("sZip").value.trim()]];
    if ($("isGift").checked) rows.push(["Gift for", $("gName").value.trim() + " (" + $("gEmail").value.trim() + ")"]);
    const dl = $("subReview"); dl.innerHTML = "";
    rows.forEach(([k, v]) => { const d = document.createElement("div"); const dt = document.createElement("dt"); const dd = document.createElement("dd"); dt.textContent = k; dd.textContent = v; d.append(dt, dd); dl.appendChild(d); });
  }

  subForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!valid(step)) return;
    if (step < 3) { show(step + 1); return; }
    const order = { id: "MB-" + Math.random().toString(36).slice(2, 8).toUpperCase(), plan: plan(), months: months(), name: $("sName").value.trim(), date: new Date().toISOString() };
    try { localStorage.setItem("marlowby-subscription", JSON.stringify(order)); } catch (er) { /* fine */ }
    $("doneMsg").textContent = ($("isGift").checked ? "Your gift of " : "Your ") + order.plan + " plan is set, " + order.name.split(" ")[0] + ". Order " + order.id + ". Your first box is " + $("sStart").value + ".";
    show(4);
  });
  back.addEventListener("click", () => show(Math.max(0, step - 1)));
  $("isGift").addEventListener("change", () => { $("giftFields").hidden = !$("isGift").checked; summary(); });
  subForm.addEventListener("change", summary);
  summary();
}

// 9a. Plans page: picking a length changes every plan's price per month, shows the savings,
//     and makes each "Choose" button carry the plan and length to the sign-up page.
const planCards = document.getElementById("planCards");
if (planCards) {
  const PRICES = JSON.parse(planCards.dataset.prices);
  const LEN = { "1": 0, "3": 1, "6": 2, "12": 3 };
  const money = (n) => "$" + n.toLocaleString("en-US");
  function update() {
    const m = document.querySelector("input[name=planLength]:checked").value;
    planCards.querySelectorAll(".plan-price").forEach((el) => {
      const p = el.dataset.plan, per = PRICES[p][LEN[m]];
      // the total for the whole length, very big; monthly plans show the monthly price
      el.innerHTML = money(per * Number(m)) + "<small>" + (m === "1" ? " /month" : " for " + m + " months") + "</small>";
      el.classList.remove("is-bump"); void el.offsetWidth; el.classList.add("is-bump");
    });
    planCards.querySelectorAll(".plan-save").forEach((el) => {
      const p = el.dataset.plan, per = PRICES[p][LEN[m]], save = (PRICES[p][0] - per) * Number(m);
      el.textContent = m === "1" ? "Billed monthly, cancel anytime" : money(per) + " a month · save " + money(save) + " vs. monthly";
    });
    planCards.querySelectorAll(".plan-choose").forEach((a) => (a.href = "subscribe.html?plan=" + a.dataset.plan + "&months=" + m));
  }
  document.querySelectorAll("input[name=planLength]").forEach((r) => r.addEventListener("change", update));
  update();
}

// 10. Makers page: filter the makers by city (the tray of city buttons above the grid)
const makerFilter = document.querySelector(".maker-filter");
if (makerFilter) {
  const cards = [...document.querySelectorAll("#makerGrid .maker-col, .maker-feature")];
  makerFilter.addEventListener("change", (e) => {
    const city = e.target.value;
    cards.forEach((c) => { c.hidden = city !== "All" && c.dataset.city !== city; });
  });
}
