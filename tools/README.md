# tools/

Scripts that turn raw downloads into the small files the website loads. They run on
your computer, not in the browser, and are not published as part of the app.

Planned (not written yet):
- pick parts from `raw/` by their anatomy ID
- shrink them (fewer triangles) and save as compressed `.glb` into `models/`
- shift/align the v4.0 heart onto the v3.0 body (about +10 mm vertically, to be verified by eye)
- check that every manifest entry has its file and its content file
