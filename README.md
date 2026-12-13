# 3ddmodel

A 3D body map web app for studying medicine (work in progress).
Target: Windows laptop (mouse/trackpad), also iPhone Safari. Light graphics.

## Folders

| Folder | What goes in it |
|---|---|
| `index.html`, `src/` | The app code only (Three.js scene, tabs, tag linking). `src/ui/` for screens. |
| `vendor/three/` | Three.js copied in, so no build step and no outside servers. |
| `models/` | Small optimised 3D files the browser loads (`body/`, `heart/`) and `manifest.json`, the list of every part. |
| `content/` | Your study notes as JSON: one file per part with four tabs (histology, physiology, pharmacology, biochemistry) and `tags.json` for shared tags. |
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
- **Conduction system (schematic)**: SA node, AV node, bundle of His, right and left bundle branches. BodyParts3D has no
  conduction tissue, so these are drawn by this project from anatomical landmarks. Positions are approximate and are
  stored as editable numbers in `models/manifest.json`.
- The study tabs (histology, physiology, pharmacology, biochemistry) are not built yet; every part already has an
  empty notes file in `content/`.

## Why v3.0 for the body and v4.0 for the heart
v4.0's heart is the v3.0 heart cut into proper pieces (chambers, leaflets, named coronary branches) and moved 10.2 mm
up. After moving it back it matches the v3.0 heart to about 0.1 mm, so it fits the v3.0 body exactly. Other v4.0
organs (kidney, trachea, stomach) were remodelled and moved by different amounts, so the body stays on v3.0.

## Rebuilding the models
Raw data goes in `raw/` (not committed). Then:

    pip install numpy scipy trimesh fast-simplification
    python3 tools/build_body.py  --data raw/<path to>/BodyParts3D_data
    python3 tools/build_heart.py --zip raw/isa_BP3D_4.0_obj_99.zip --parts raw/isa_element_parts.txt

v3.0 data: a GitHub mirror (Kevin-Mattheus-Moerman/BodyParts3D). v4.0 data: the official archive,
https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/
These rewrite `models/body/`, `models/heart/` and their entries in `models/manifest.json`. A conduction entry
with `"locked": true` keeps your own hand-edited position.

## Run locally
ES modules do not load from `file://`, so use a small web server:

    python3 -m http.server 8000

then open http://localhost:8000/
