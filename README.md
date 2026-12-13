# 3ddmodel

A 3D body map web app for studying medicine (work in progress).

**Current state:** hello-cube test page, used to check that GitHub Pages and Three.js work on a laptop and an iPhone.

Open `index.html` through a web server (ES modules do not load from `file://`), for example:

    python3 -m http.server 8000

then visit http://localhost:8000/

Three.js (MIT) is bundled in `vendor/three/`. Anatomy models (BodyParts3D, CC BY-SA 2.1 Japan) will be added later with their own credit and licence files.
