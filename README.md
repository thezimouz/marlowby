# Marlowby

BPA Website Design & Development Team project. Live site (when the repository is public): https://thezimouz.github.io/marlowby/

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Homepage: scroll intro (the box opens as you scroll), then a preview of every part of the site |
| `cities.html` | Interactive U.S. map; click a city or use the arrows to open it |
| `makers.html` | The independent makers behind each box, filtered by city |
| `shop.html` | Members-only maker shop: seasonal calendar, filters, products, slide-out cart |
| `plans.html` | Plan length selector, three plan cards, full comparison table |
| `about.html` | Story, mission, team, contact |
| `subscribe.html` | Step-by-step sign-up form with a live order summary |
| `policies.html` | FAQ, shipping and returns, privacy, terms, credits |
| `css/style.css` | All styling. Colors, fonts and spacing are at the top. |
| `js/main.js` | Shared JavaScript: active nav link, scroll fade-ins, homepage box animation |

## Look

- Navy base with cream text and brass accents; colors are tokens at the top of `css/style.css`.
- Headings: Big Shoulders Display, uppercase. Text: DM Sans. Small labels: IBM Plex Mono.
- Sharp corners (1–3px), signage-style uppercase buttons, no shadows except the box illustration.

## How to edit

- Dashed gray boxes (class `slot`) are stand-ins. Replace each with real content, then delete it.
- Text in [square brackets] is a note about what to write there.
- Comments marked "JavaScript later" show where interactive features still need to be built.
- The nav bar and footer are copied on every page. If you change one, change all eight.
- Full decisions (plans, cities, voice, layout) are in the BPA project doc `marlowby-decisions.md`.

## Credits (add to Works Cited)

- Bootstrap 5.3 (MIT License), https://getbootstrap.com
- GSAP 3.12 and ScrollTrigger (GreenSock standard license, free), https://gsap.com
- Fonts: Big Shoulders Display, DM Sans, IBM Plex Mono, from Google Fonts (SIL Open Font License)
- Photos (check each source and license before submitting, and cite the photographer):
  - `images/photos/map-flatlay-wide`: Freepik, "globe-tourist-supplies-map" (author name needed; Freepik requires credit)
  - `images/photos/globe-flatlay`: Freepik, "globe-travel-set" (author name needed; Freepik requires credit)
  - `images/photos/scratch-map-flatlay`: source needed
