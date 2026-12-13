#!/usr/bin/env python3
"""Build the detailed heart from BodyParts3D v4.0, plus a schematic conduction system.

Usage:  python3 tools/build_heart.py --zip raw/isa_BP3D_4.0_obj_99.zip --parts raw/isa_element_parts.txt

Needs:  pip install numpy scipy trimesh fast-simplification

What it does
  1. Reads the heart's element meshes straight from the official v4.0 zip.
  2. Moves them +10.2 mm up (z). Measured: v4.0's heart is v3.0's heart re-cut into pieces and
     raised 10.2 mm (vena cava / coronary sinus match to 0.1 mm; ventricle wall to 0.1 mm median).
     After the shift the detailed heart sits exactly where the body's (v3.0) heart is.
  3. Trims the great vessels to a box around the heart, shrinks each group, writes models/heart/*.glb.
  4. Computes schematic positions for the SA node, AV node, His bundle and bundle branches from
     landmarks (vena cava, coronary sinus, aortic valve, ventricle cavities) and stores them in
     models/manifest.json as editable numbers. Set "locked": true on an entry to keep your own edits.
  5. Creates an empty content template for every heart part that has none.
All coordinates stored in the manifest are BodyParts3D v3.0 millimetres (x = patient's left,
y = posterior, z = up). Anatomy data: BodyParts3D, CC BY-SA 2.1 Japan (see CREDITS.md).
"""
import argparse, collections, json, os, sys, zipfile
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(__file__))
from build_body import shrink, to_viewer

SHIFT = np.array([0.0, 0.0, 10.2])   # v4.0 -> v3.0 frame, heart region only (see docstring)
ROOT = os.path.join(os.path.dirname(__file__), '..')

# id, name, layer, colour, triangle budget (None = keep), FJ element ids, options
H = lambda id, name, layer, color, tris, fj, **kw: dict(id=id, name=name, layer=layer, color=color, tris=tris, fj=fj, **kw)
GROUPS = [
    # walls (see-through by default in the viewer)
    H('wall-ventricles', 'Ventricular wall (both ventricles and septum)', 'walls', '#b8574f', 22000, ['FJ2428'], opacity=0.35),
    H('wall-right-atrium', 'Right atrial wall', 'walls', '#b8574f', 9000, ['FJ2439'], opacity=0.35),
    H('wall-left-atrium', 'Left atrial wall', 'walls', '#b8574f', 6000, ['FJ2438'], opacity=0.35),
    # chamber cavities (the blood inside each chamber)
    H('cavity-right-atrium', 'Right atrium (cavity)', 'chambers', '#4a6fc2', None, ['FJ2424']),
    H('cavity-right-ventricle', 'Right ventricle (cavity)', 'chambers', '#3d5db0', None, ['FJ2423']),
    H('cavity-left-atrium', 'Left atrium (cavity)', 'chambers', '#d0453c', None, ['FJ2425']),
    H('cavity-left-ventricle', 'Left ventricle (cavity)', 'chambers', '#c0392b', None, ['FJ2422']),
    # valves and papillary muscles
    H('valve-tricuspid', 'Tricuspid valve (anterior, posterior, septal leaflets)', 'valves', '#f2e6c9', 7000, ['FJ2421', 'FJ2433', 'FJ2436']),
    H('valve-pulmonary', 'Pulmonary valve (three cusps)', 'valves', '#f2e6c9', None, ['FJ2417', 'FJ2427', 'FJ2434']),
    H('valve-mitral', 'Mitral valve (anterior and posterior leaflets)', 'valves', '#f2e6c9', 5000, ['FJ2420', 'FJ2432']),
    H('valve-aortic', 'Aortic valve (right, left and non-coronary cusps)', 'valves', '#f2e6c9', None, ['FJ2435', 'FJ2426', 'FJ2431']),
    H('papillary-right', 'Papillary muscles of right ventricle', 'valves', '#a0453c', None, ['FJ2419', 'FJ2430', 'FJ2437']),
    H('papillary-left', 'Papillary muscles of left ventricle', 'valves', '#a0453c', None, ['FJ2418', 'FJ2429']),
    # coronary arteries
    H('coronary-left-main', 'Left main coronary artery', 'coronary', '#e8433a', None, ['FJ2737']),
    H('coronary-lad', 'Left anterior descending artery (with diagonal and septal branches)', 'coronary', '#e8433a', None,
      ['FJ2631', 'FJ2633', 'FJ2634', 'FJ2635', 'FJ2636', 'FJ2637', 'FJ2638', 'FJ2639', 'FJ2640', 'FJ2642', 'FJ2648',
       'FJ2643', 'FJ2644', 'FJ2632', 'FJ2645', 'FJ2646', 'FJ2647', 'FJ2641', 'FJ2732', 'FJ2733', 'FJ2734']),
    H('coronary-circumflex', 'Circumflex artery', 'coronary', '#e8433a', None, ['FJ2649', 'FJ2650', 'FJ2651', 'FJ2652', 'FJ2653', 'FJ2654']),
    H('coronary-rca', 'Right coronary artery (with marginal, conus and ventricular branches)', 'coronary', '#e8433a', None,
      ['FJ2723', 'FJ2667', 'FJ2668', 'FJ2672', 'FJ2674', 'FJ2675', 'FJ2670', 'FJ2676', 'FJ2671', 'FJ2673', 'FJ2677',
       'FJ2714', 'FJ2716', 'FJ2717', 'FJ2718', 'FJ2719', 'FJ2720', 'FJ2721', 'FJ2722']),
    H('coronary-pda', 'Posterior descending (interventricular) artery', 'coronary', '#e8433a', None,
      ['FJ2692', 'FJ2693', 'FJ2694', 'FJ2695', 'FJ2696', 'FJ2697', 'FJ2698', 'FJ2699', 'FJ2700', 'FJ2735', 'FJ2736']),
    # cardiac veins
    H('vein-coronary-sinus', 'Coronary sinus', 'veins', '#4b6fd1', None, ['FJ2655']),
    H('vein-great-cardiac', 'Great cardiac vein (with anterior interventricular vein)', 'veins', '#4b6fd1', None,
      ['FJ2656', 'FJ2657', 'FJ2658', 'FJ2659', 'FJ2660', 'FJ2661', 'FJ2662', 'FJ2663', 'FJ2664', 'FJ2665']),
    H('vein-middle-cardiac', 'Middle cardiac vein', 'veins', '#4b6fd1', None, 'name:middle cardiac vein'),
    H('vein-small-cardiac', 'Small cardiac vein', 'veins', '#4b6fd1', None, ['FJ2724', 'FJ2731']),
    H('vein-other-cardiac', 'Other cardiac veins (posterior LV, marginal, anterior cardiac)', 'veins', '#4b6fd1', None,
      ['FJ2701', 'FJ2706', 'FJ2707', 'FJ2708', 'FJ2709', 'FJ2710', 'FJ2711', 'FJ2712', 'FJ2713', 'FJ2703', 'FJ2704', 'FJ2705',
       'FJ2727', 'FJ2728', 'FJ2729', 'FJ2725', 'FJ2730']),
    # great vessels (trimmed to a box around the heart)
    H('great-aorta', 'Aorta (ascending part and arch)', 'great', '#d9534f', 4000, ['FJ3413', 'FJ3411'], clip=True),
    H('great-pulmonary-arteries', 'Pulmonary trunk and pulmonary arteries', 'great', '#8e6bbf', 4000, ['FJ2966', 'FJ2924', 'FJ3019'], clip=True),
    H('great-svc', 'Superior vena cava', 'great', '#5b7bd5', None, ['FJ3645'], clip=True),
    H('great-ivc', 'Inferior vena cava (end near the heart)', 'great', '#5b7bd5', 3000, ['FJ3441', 'FJ3659'], clip=True),
    H('great-pulmonary-veins', 'Pulmonary veins', 'great', '#b07ad6', None,
      ['FJ2944', 'FJ2950', 'FJ2955', 'FJ2925', 'FJ2933', 'FJ3040', 'FJ3020', 'FJ3031'], clip=True),
]

CONDUCTION_COLORS = {'sa-node': '#ffd23f', 'av-node': '#ff9f1c', 'his-bundle': '#ffb347',
                     'right-bundle-branch': '#ffc46b', 'left-bundle-branch': '#ffc46b'}


class V4:
    def __init__(self, zpath, parts_path):
        self.z = zipfile.ZipFile(zpath)
        self.prefix = [n for n in self.z.namelist() if n.endswith('/')][0]
        self.by_name = collections.defaultdict(list)
        for l in open(parts_path, encoding='utf-8').read().splitlines()[1:]:
            c, n, f = l.split('\t')
            self.by_name[n].append(f)
        self.cache = {}

    def mesh(self, fj):
        if fj not in self.cache:
            V, F = [], []
            for l in self.z.read(self.prefix + fj + '.obj').decode().splitlines():
                if l.startswith('v '):
                    V.append([float(x) for x in l.split()[1:4]])
                elif l.startswith('f '):
                    F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:4]])
            self.cache[fj] = (np.array(V) + SHIFT, np.array(F))
        return self.cache[fj]

    def ids(self, fj):
        if isinstance(fj, str) and fj.startswith('name:'):
            return sorted(set(self.by_name[fj[5:]]))
        return fj


def clip(v, f, lo, hi):
    keep = np.all((v[f] >= lo) & (v[f] <= hi), axis=(1, 2))
    f = f[keep]
    used = np.unique(f)
    remap = -np.ones(len(v), int); remap[used] = np.arange(len(used))
    return v[used], remap[f]


def unit(a):
    return a / np.linalg.norm(a)


def surface_path(a, b, pts, n=8):
    """Path from a to b whose inner points are snapped onto a point cloud (a chamber's inner surface)."""
    tree = cKDTree(pts)
    path = [a + (b - a) * k / n for k in range(n + 1)]
    for _ in range(3):   # snap, then smooth, a few times
        path = [path[0]] + [pts[tree.query(p)[1]] for p in path[1:-1]] + [path[-1]]
        path = [path[0]] + [(path[i - 1] + 2 * path[i] + path[i + 1]) / 4 for i in range(1, len(path) - 1)] + [path[-1]]
    return path


def conduction(v4):
    """Schematic positions (mm, v3 frame). Anatomical rules, not traced from tissue."""
    M = lambda fjs: np.vstack([v4.mesh(f)[0] for f in fjs])
    ra_cav, rv_cav, lv_cav = M(['FJ2424']), M(['FJ2423']), M(['FJ2422'])
    ra_wall, svc, ivc, cs = M(['FJ2439']), M(['FJ3645']), M(['FJ3441', 'FJ3659']), M(['FJ2655'])
    noncoronary_cusp = M(['FJ2431'])
    ra_c = ra_cav.mean(0)

    # SA node: subepicardial, where the superior vena cava meets the right atrium, on its anterolateral side,
    # at the top of the crista terminalis.
    svc_low = svc[svc[:, 2] < np.percentile(svc[:, 2], 12)].mean(0)
    near = ra_wall[np.linalg.norm(ra_wall - svc_low, axis=1) < 22]
    score = -0.65 * (near[:, 0] - ra_c[0]) - 0.35 * (near[:, 1] - ra_c[1]) + 0.3 * np.linalg.norm(near - ra_c, axis=1)
    sa = near[np.argmax(score)]
    sa = sa + unit(ra_c - sa) * 1.5
    ivc_top = ivc[ivc[:, 2] > np.percentile(ivc[ivc[:, 2] < ra_c[2]][:, 2], 90)].mean(0) if np.any(ivc[:, 2] < ra_c[2]) else ra_c
    sa_axis = unit(ivc_top - svc_low)

    # AV node: apex of the triangle of Koch, in the atrial septum between the coronary sinus opening and
    # the non-coronary aortic cusp, just above the septal leaflet of the tricuspid valve.
    d, _ = cKDTree(ra_cav).query(cs)
    ostium = cs[d <= np.percentile(d, 5)].mean(0)
    target = ostium + 0.55 * (noncoronary_cusp.mean(0) - ostium)
    av = ra_cav[cKDTree(ra_cav).query(target)[1]]
    av = av + unit(av - ra_c) * 1.5
    av_axis = unit(noncoronary_cusp.mean(0) - ostium)

    # Septum: points of each ventricular cavity that face the other ventricle.
    dl, il = cKDTree(lv_cav).query(rv_cav)
    rv_sept = rv_cav[dl < 14]
    dr, _ = cKDTree(rv_cav).query(lv_cav)
    lv_sept = lv_cav[dr < 14]
    mid_sept = (rv_cav[dl < 14] + lv_cav[il[dl < 14]]) / 2
    wall_v = M(['FJ2428'])
    base = M(['FJ2420', 'FJ2432', 'FJ2421', 'FJ2433', 'FJ2436']).mean(0)
    apex = wall_v[np.argmax(np.linalg.norm(wall_v - base, axis=1))]

    # His bundle: from the AV node through the central fibrous body to the crest of the muscular septum.
    crest = mid_sept[cKDTree(mid_sept).query(av)[1]]
    his = [av, (av + crest) / 2, crest]

    # Right bundle branch: down the right side of the septum, then by the moderator band to the anterior papillary muscle.
    ant_pap = M(['FJ2419'])
    u = unit(apex - base)
    pap_base = ant_pap[np.argmax((ant_pap - base) @ u)]
    mid_r = rv_sept[cKDTree(rv_sept).query(crest + 0.55 * (apex - crest))[1]]
    rbb = [crest] + surface_path(crest, mid_r, rv_sept, 5)[1:] + surface_path(mid_r, pap_base, rv_cav, 4)[1:]

    # Left bundle branch: onto the left side of the septum, then anterior and posterior fascicles
    # toward the two left-ventricular papillary muscles.
    start_l = lv_sept[cKDTree(lv_sept).query(crest + 0.15 * (apex - crest))[1]]
    lbb_main = [crest, start_l]
    fascicles = []
    for fj in ['FJ2418', 'FJ2429']:
        pm = M([fj])
        end = pm[np.argmax((pm - base) @ u)]
        fascicles.append(surface_path(start_l, end, lv_cav, 7))

    r = lambda p: [round(float(x), 1) for x in p]
    return {
        'sa-node': dict(shape=dict(type='ellipsoid', center_mm=r(sa), axis_mm=r(sa_axis), radii_mm=[2.5, 2.5, 7.0])),
        'av-node': dict(shape=dict(type='ellipsoid', center_mm=r(av), axis_mm=r(av_axis), radii_mm=[2.0, 2.0, 4.0])),
        'his-bundle': dict(shape=dict(type='tubes', radius_mm=1.2, paths_mm=[[r(p) for p in his]])),
        'right-bundle-branch': dict(shape=dict(type='tubes', radius_mm=0.9, paths_mm=[[r(p) for p in rbb]])),
        'left-bundle-branch': dict(shape=dict(type='tubes', radius_mm=0.9,
                                              paths_mm=[[r(p) for p in lbb_main + f[1:]] for f in fascicles])),
    }


CONDUCTION_NAMES = {
    'sa-node': 'Sinoatrial (SA) node', 'av-node': 'Atrioventricular (AV) node', 'his-bundle': 'Bundle of His',
    'right-bundle-branch': 'Right bundle branch', 'left-bundle-branch': 'Left bundle branch (anterior and posterior fascicles)',
}

TAGS = {'walls': ['myocardium'], 'chambers': ['cardiac-cycle'], 'valves': ['cardiac-valves', 'cardiac-cycle'],
        'coronary': ['coronary-circulation'], 'veins': ['coronary-circulation'], 'great': ['great-vessels'],
        'conduction': ['conduction']}


def content_template(path, pid, title, tags):
    full = os.path.join(ROOT, path)
    if os.path.exists(full):
        return
    os.makedirs(os.path.dirname(full), exist_ok=True)
    json.dump({'_readme': 'Template / placeholder. See content/heart/sa-node.json.', 'id': pid, 'title': title, 'tags': tags,
               'tabs': {t: {'blocks': []} for t in ['histology', 'physiology', 'pharmacology', 'biochemistry']}},
              open(full, 'w'), indent=2)
    open(full, 'a').write('\n')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--zip', required=True, help='isa_BP3D_4.0_obj_99.zip')
    ap.add_argument('--parts', required=True, help='isa_element_parts.txt (from the same download page)')
    ap.add_argument('--out', default=os.path.join(ROOT, 'models', 'heart'))
    ap.add_argument('--manifest', default=os.path.join(ROOT, 'models', 'manifest.json'))
    a = ap.parse_args()
    import trimesh

    v4 = V4(a.zip, a.parts)
    wall = np.vstack([v4.mesh(f)[0] for f in ['FJ2428', 'FJ2439', 'FJ2438']])
    lo, hi = wall.min(0) - 22, wall.max(0) + 22
    hi[2] += 12   # a little more room upward for the arch and the vena cava
    os.makedirs(a.out, exist_ok=True)
    manifest = json.load(open(a.manifest))
    entries = {p['id']: p for p in manifest['parts']}
    order = [p['id'] for p in manifest['parts']]
    tot_t = tot_b = 0
    for g in GROUPS:
        vs, fs, off, raw = [], [], 0, 0
        for fj in v4.ids(g['fj']):
            v, f = v4.mesh(fj)
            if g.get('clip'):
                v, f = clip(v, f, lo, hi)
            if len(f) == 0:
                continue
            vs.append(v); fs.append(f + off); off += len(v); raw += len(f)
        v, f = np.vstack(vs), np.vstack(fs)
        if g['tris'] and raw > g['tris']:
            v, f = shrink(v, f, g['tris'] / raw)
        m = trimesh.Trimesh(vertices=to_viewer(v).astype(np.float32), faces=f, process=False)
        path = os.path.join(a.out, g['id'] + '.glb')
        m.export(path, file_type='glb', include_normals=False)
        size = os.path.getsize(path); tot_t += len(f); tot_b += size
        print(f"{g['id']:26s} {raw:6d} -> {len(f):6d} tris {size / 1e6:5.2f} MB")
        e = entries.get(g['id'], {'id': g['id']})
        content = e.get('content') or f"content/heart/{g['id']}.json"
        e.update(name=g['name'], parent='heart', file=f"models/heart/{g['id']}.glb", source='bodyparts3d-4.0',
                 layer=g['layer'], color=g['color'], opacity=g.get('opacity', 1.0), content=content, status='draft',
                 v4_elements=v4.ids(g['fj']))
        content_template(content, g['id'], g['name'], TAGS[g['layer']])
        entries[g['id']] = e
        if g['id'] not in order:
            order.append(g['id'])

    for cid, data in conduction(v4).items():
        e = entries.get(cid, {'id': cid})
        content = e.get('content') or f'content/heart/{cid}.json'
        e.update(name=CONDUCTION_NAMES[cid], parent='heart', file=None, source='own-schematic', schematic=True,
                 layer='conduction', color=CONDUCTION_COLORS[cid], opacity=1.0, content=content, status='draft')
        e.pop('position_mm', None)
        if not e.get('locked'):
            e['shape'] = data['shape']
        content_template(content, cid, CONDUCTION_NAMES[cid], TAGS['conduction'])
        entries[cid] = e
        if cid not in order:
            order.append(cid)
        print(f'{cid:26s} schematic: {json.dumps(e["shape"])[:90]}…')

    if 'heart' in entries:
        entries['heart']['opens'] = 'heart'
    manifest['parts'] = [entries[i] for i in order]
    json.dump(manifest, open(a.manifest, 'w'), indent=2)
    open(a.manifest, 'a').write('\n')
    print(f'TOTAL {tot_t} tris, {tot_b / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
