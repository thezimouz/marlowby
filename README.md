# Marlowby

BPA Website Design & Development Team project. Live site (when the repository is public): https://thezimouz.github.io/marlowby/

## Two versions

- The main folder is the **photo version** (full-screen photos from Unsplash).
- `no-images/` is the **earlier version** without the Unsplash photos (from before the photo redesign). Open `no-images/index.html`, or online add `no-images/` to the end of the site address.
- Edit the generator or the files in one version only; changes do not copy across.

## Pages

| File | What it is |
| --- | --- |
| `box-intro.html` | Saved copy of the homepage with the 3D box intro (not linked; swap back in later) |
| `index.html` | Homepage: scroll intro (the box opens as you scroll), then a preview of every part of the site |
| `cities.html` | Real interactive map (Leaflet + OpenStreetMap); click a pin or city button, or use the arrows |
| `makers.html` | The independent makers behind each box, filtered by city |
| `promotions.html` | Deals: holiday calendar (24 clickable doors), buy one gift one, Mystery City Week, copyable codes |
| `plans.html` | Plan length selector, three plan cards, full comparison table |
| `about.html` | Story, mission, team, contact |
| `subscribe.html` | Step-by-step sign-up form with a live order summary |
| `policies.html` | FAQ, shipping and returns, privacy, terms, credits |
| `css/style.css` | All styling. Colors, fonts and spacing are at the top. |
| `js/main.js` | Shared JavaScript: active nav link, scroll fade-ins, homepage box animation |

## Look

- Cream base with deep blue-teal text, pastel cyan-blue bands and footer, orange accents; colors are tokens at the top of `css/style.css`.
- Photo-led layout: split sections with edge-to-edge photos, photo cards with frosted labels, a city ticker, full-width photo bands.
- Headings: Big Shoulders Display, uppercase. Text: DM Sans. Small labels: IBM Plex Mono.
- Sharp corners (1–3px), signage-style uppercase buttons, no shadows except the box illustration.

## How to edit

- Dashed gray boxes (class `slot`) are stand-ins. Replace each with real content, then delete it.
- Text in [square brackets] is a note about what to write there.
- Comments marked "JavaScript later" show where interactive features still need to be built.
- The nav bar and footer are copied on every page. If you change one, change all eight.
- Full decisions (plans, cities, voice, layout) are in the BPA project doc `marlowby-decisions.md`.

## Credits (add to Works Cited)

- `images/items/`: box items and crinkle paper modeled and rendered by our team in Blender 4.2 (script: generator folder, `blender/items.py`)
- Anton font (Google Fonts, SIL Open Font License)
- Place search: OpenStreetMap data via the Overpass API and Nominatim (ODbL)

- Bootstrap 5.3 (MIT License), https://getbootstrap.com
- Leaflet 1.9.4 map library (BSD-2-Clause), https://leafletjs.com; map data OpenStreetMap contributors (ODbL); map style CARTO basemaps
- GSAP 3.12 and ScrollTrigger (GreenSock standard license, free), https://gsap.com
- Fonts: Big Shoulders Display, DM Sans, IBM Plex Mono, from Google Fonts (SIL Open Font License)
- Photos (check each source and license before submitting, and cite the photographer):
  - `images/photos/map-flatlay-wide`: Freepik, "globe-tourist-supplies-map" (author name needed; Freepik requires credit)
  - `images/photos/globe-flatlay`: Freepik, "globe-travel-set" (author name needed; Freepik requires credit)
  - `images/photos/scratch-map-flatlay`: source needed
- Unsplash photos (Unsplash License; linked from Unsplash, not stored here). The list lives in the generator and on policies.html#credits:
  - aa-campus: photo by Peggy Paulson, https://unsplash.com/photos/1WHrO4LbFLE
  - aa-tower: photo by Peggy Paulson, https://unsplash.com/photos/1ZpjYnLymEE
  - aa-river: photo by Justin Hu, https://unsplash.com/photos/HdagxAUpJzQ
  - sea-skyline: photo by Thom Milkovic, https://unsplash.com/photos/skUTVJi8-jc
  - sea-dusk: photo by Stephen Plopper, https://unsplash.com/photos/UmEYn_GYqFo
  - pdx-light: photo by Michael Denning, https://unsplash.com/photos/LXomcUwf4vQ
  - pdx-buoys: photo by Kristina Delp, https://unsplash.com/photos/61tsK1EyH7o
  - pdx-harbor: photo by Gary Deetz, https://unsplash.com/photos/-mPRU36AD4E
  - atx-river: photo by MJ Tangonan, https://unsplash.com/photos/wKfTNWaDYgs
  - atx-flowers: photo by Roberta Guillen, https://unsplash.com/photos/YPLx5eOy49M
  - sf-adobe: photo by Dan Dennis, https://unsplash.com/photos/CDH00ePmQ2M
  - sf-window: photo by Imitat, https://unsplash.com/photos/4ZKGdy6Zv5U
  - honey: photo by Art Rachen, https://unsplash.com/photos/Asj5DFw8UAw
  - coffee: photo by Tina Guina, https://unsplash.com/photos/obV_LM0KjxY
  - coffee-bag: photo by With Mahdy, https://unsplash.com/photos/wizWrRZJXSg
  - candle: photo by Olga Serjantu, https://unsplash.com/photos/v8EYM-SERfc
  - mugs: photo by Mona Jain, https://unsplash.com/photos/bYhDRxDBlSM
  - chocolate: photo by D. Stoyanova, https://unsplash.com/photos/h9C9GLb_gyU
  - cocoa: photo by Ilya Mashkov, https://unsplash.com/photos/PgMvZm1IoGM
  - potter: photo by Quino Al, https://unsplash.com/photos/xEy9QNUCdRI
  - clay-bowl: photo by Anne Nygård, https://unsplash.com/photos/G4IB-r6nsJI
  - carving: photo by Dominik Scythe, https://unsplash.com/photos/3cIvvzjE6Lk
  - tools: photo by Dominik Scythe, https://unsplash.com/photos/v8vz-Roj8zo
  - parcel: photo by Raymond Petrik, https://unsplash.com/photos/gQeug9a4eUA
  - parcels: photo by Raymond Petrik, https://unsplash.com/photos/gjI05nnZgrQ
  - market-crate: photo by Shelley Pauls, https://unsplash.com/photos/kuR1Kwo4my4
  - market-veg: photo by Shelley Pauls, https://unsplash.com/photos/Zaiuy5dKeCk
