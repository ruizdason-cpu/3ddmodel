# 3ddmodel

A 3D body map web app for studying medicine (work in progress).
Target: Windows laptop (mouse/trackpad), also iPhone Safari. Light graphics.

## Folders

| Folder | What goes in it |
|---|---|
| `index.html`, `src/` | The app code only (Three.js scene, tabs, tag linking). `src/ui/` for screens. |
| `vendor/three/` | Three.js copied in, so no build step and no outside servers. |
| `models/` | Small optimised 3D files the browser loads (`body/`, `heart/`) and `manifest.json`, the list of every part. |
| `content/` | Your study notes as JSON: shared study topics with five tabs (`topics/`), one small file per part, and `tags.json`. See `content/README.md`. |
| `tools/` | Scripts that shrink raw meshes into `models/`. Run on your computer; not part of the site. |
| `raw/` | Original big downloads. Ignored by git. Never published. |
| `CREDITS.md` | Required attribution for BodyParts3D, plus other credits. |

## How a part is wired together
`models/manifest.json` gives each part an `id`, its `parent`, its 3D `file` and its `content` file.
To add detail: add the model file, add one manifest entry, add one content file. No code change.

## Current state
- **Whole body** (BodyParts3D v3.0, 31 parts, ~375k triangles, 6.8 MB): see-through skin, skeleton, organs, major
  vessels, brain and spinal cord. Layer toggles, tap a part to select it. Muscles are not included yet.
- **Detailed heart** (tap the heart, then "Open detailed heart"; or open `?view=heart`): BodyParts3D v4.0, 28 parts,
  ~122k triangles, 2.4 MB, loaded only when opened. Walls (with a see-through slider), chamber cavities, all four
  valves, papillary muscles, coronary arteries, cardiac veins, great vessels.
- **Ten detailed heart views**, each opened from the heart (tap a part, then "Open detailed view"):
  mitral, tricuspid, aortic and pulmonary valves; ventricles; atria; coronary arteries; cardiac veins; great vessels;
  conduction system. Every leaflet, cusp, papillary muscle, named coronary branch, cardiac vein and great vessel is
  its own selectable part with a name label. Landmarks that BodyParts3D does not model (annulus, commissures, nodules,
  sinuses, coronary ostia, chamber openings, auricles, crista terminalis, outflow tracts, triangle of Koch, tendon of
  Todaro, ligamentum arteriosum) are computed from the geometry and marked approximate (yellow labels).
  Each view has an "About this view" card; main parts have a short draft summary.
- **Conduction system (schematic)**: SA node, AV node, bundle of His, right and left bundle branches. BodyParts3D has no
  conduction tissue, so these are drawn by this project from anatomical landmarks. Positions are approximate and are
  stored as editable numbers in `models/manifest.json`.
- **Study tabs**: every part's card has five tabs – Anatomy, Histology, Biochem, Physiology, Pharm – filled from a
  shared study topic (20 draft topics in `content/topics/`, e.g. *Mitral valve*, *AV node*, *Coronary arteries*).
  The chosen tab stays open as you tap other parts. **Tags** (chips at the bottom) list every topic that shares them,
  and underlined links jump to another topic in its 3D view. All notes are drafts: check against your textbook.
  How to edit them: `content/README.md`.
- **Full-page reading**: the "⤢ Page" button on a card opens the same notes as a full-screen page with bigger
  text and wide tables. "◂ 3D model" (or the phone's back swipe / browser Back) returns to the model.
- **Detailed Anatomy tabs from Moore** (*Anatomía con orientación clínica*, 8.ª ed., ch. 4 Thorax): all 20 topics,
  paraphrased with PDF page references ("Source:" line at the end of each tab).
- **Detailed Histology tabs from Ross** (*Histología: Texto y Atlas*, 8.ª ed., ch. 11 cardiac muscle and ch. 13
  cardiovascular system): all 20 topics, paraphrased with book page references.
- **Detailed Physiology tabs from Guyton** (*Tratado de Fisiología Médica*, 15.ª ed.: heart, ECG, vessels, cardiac
  output, coronary, valve and congenital disease, pulmonary and fetal circulation): all 20 topics, paraphrased with
  PDF page references.
- **Detailed Pharm tabs from Katzung** (*Farmacología básica y clínica*, 15.ª ed.: antiarrhythmics, heart failure,
  angina, antihypertensives, anticoagulants and antiplatelets, endocarditis antibiotics, drugs for the newborn's
  ductus): all 20 topics, paraphrased with PDF page references. A few points marked "standard practice; not in
  Katzung" come from general practice, and newer advice than the 2021 edition (e.g. SGLT2 inhibitors in heart
  failure) is marked as such. The Biochem tab is still our own draft.
- **English / Spanish**: the EN | ES button (or `?lang=es`) switches names, panel, cards and all five study tabs.
- Not in the data, so not shown: pectinate muscles, trabeculae carneae, moderator band, fossa ovalis (as a shape),
  SA/AV nodal arteries, Thebesian veins. Chordae tendineae are part of each leaflet's mesh and are pointed to by labels.

## Why v3.0 for the body and v4.0 for the heart
v4.0's heart is the v3.0 heart cut into proper pieces (chambers, leaflets, named coronary branches) and moved 10.2 mm
up. After moving it back it matches the v3.0 heart to about 0.1 mm, so it fits the v3.0 body exactly. Other v4.0
organs (kidney, trachea, stomach) were remodelled and moved by different amounts, so the body stays on v3.0.

## Rebuilding the models
Raw data goes in `raw/` (not committed). Then:

    pip install numpy scipy trimesh fast-simplification
    python3 tools/build_body.py  --data raw/<path to>/BodyParts3D_data
    python3 tools/build_heart.py   --zip raw/isa_BP3D_4.0_obj_99.zip --parts raw/isa_element_parts.txt
    python3 tools/build_details.py --zip raw/isa_BP3D_4.0_obj_99.zip --parts raw/isa_element_parts.txt

v3.0 data: a GitHub mirror (Kevin-Mattheus-Moerman/BodyParts3D). v4.0 data: the official archive,
https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/
These rewrite `models/body/`, `models/heart/` (and its detail-view folders) and their entries in `models/manifest.json`. A conduction entry
with `"locked": true` keeps your own hand-edited position.

## Run locally
ES modules do not load from `file://`, so use a small web server:

    python3 -m http.server 8000

then open http://localhost:8000/
