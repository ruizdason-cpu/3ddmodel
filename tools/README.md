# tools/

Scripts that turn raw downloads into the small files the website loads. They run on
your computer, not in the browser, and are not published as part of the app.

Written:
- `build_body.py` (+ `bp3d_common.py`): picks parts from BodyParts3D v3.0, shrinks them to a triangle budget, writes `.glb` files into `models/body/` and updates the manifest.
- `build_heart.py`: reads the official v4.0 zip, moves the heart +10.2 mm into the v3.0 body frame, trims the great vessels, writes `models/heart/*.glb`, computes schematic conduction-system positions and creates empty notes files.
- `build_details.py`: builds the ten detailed heart views (one folder each in `models/heart/`), computes named landmarks, sets each view's camera, and links the heart's parts to their detail view.

Planned (not written yet):
- check that every manifest entry has its file and its content file
