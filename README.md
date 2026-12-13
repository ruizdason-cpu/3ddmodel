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
Simplified whole body (BodyParts3D v3.0, 31 parts, about 375k triangles, 6.8 MB): see-through skin, skeleton,
organs, major vessels, brain and spinal cord. Layer toggles, tap a part to select it. The heart here is only a
simplified outline; the detailed heart (v3.0 + v4.0) and the study tabs come next. Muscles are not included yet.

## Rebuilding the body models
Raw data goes in `raw/` (not committed). Then:

    pip install numpy trimesh fast-simplification
    python3 tools/build_body.py --data raw/<path to>/BodyParts3D_data

This rewrites `models/body/*.glb` and the body entries in `models/manifest.json`.

## Run locally
ES modules do not load from `file://`, so use a small web server:

    python3 -m http.server 8000

then open http://localhost:8000/
