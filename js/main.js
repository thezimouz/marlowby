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

// 2. Fade sections in as they scroll into view (add class="reveal" to use it).
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));
} else {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
}

// 3. Keep the footer year current.
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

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
