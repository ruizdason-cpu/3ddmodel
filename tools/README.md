# tools/

Scripts that turn raw downloads into the small files the website loads. They run on
your computer, not in the browser, and are not published as part of the app.

Written:
- `build_body.py` (+ `bp3d_common.py`): picks parts from BodyParts3D v3.0, shrinks them to a triangle budget, writes `.glb` files into `models/body/` and updates the manifest.

Planned (not written yet):
- shift/align the v4.0 heart onto the v3.0 body (about +10 mm vertically, to be verified by eye)
- check that every manifest entry has its file and its content file
