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
Hello-cube test page only (checks GitHub Pages and WebGL). No anatomy yet.

## Run locally
ES modules do not load from `file://`, so use a small web server:

    python3 -m http.server 8000

then open http://localhost:8000/
