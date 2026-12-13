#!/usr/bin/env python3
"""Build the simplified whole-body models from BodyParts3D v3.0 (STL).

Usage:  python3 tools/build_body.py --data <.../BodyParts3D_data> [--out models/body] [--report]

Needs:  pip install numpy trimesh fast-simplification

For each group below: pick parts -> merge -> shrink to a triangle budget -> rotate to the
viewer's axes (y up, front toward +z, metres) -> write one small .glb. Also updates
models/manifest.json with one entry per group (other entries are left alone).
Anatomy data: BodyParts3D, CC BY-SA 2.1 Japan (see CREDITS.md). Outputs stay under that licence.
"""
import argparse, json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from bp3d_common import load_names, load_tree, leaves, read_stl

# ---- what to build ------------------------------------------------------------------------
# id, display name, layer, colour, triangle budget, selector.  Selectors are tree roots
# (FMA ids, every STL under them is included) or extra ids/rules handled in pick().
G = lambda id, name, layer, color, tris, roots=(), rule=None, opacity=1.0: dict(
    id=id, name=name, layer=layer, color=color, tris=tris, roots=list(roots), rule=rule, opacity=opacity)

GROUPS = [
    G('skin', 'Skin', 'skin', '#e0b8a0', 22000, ['FMA7163'], opacity=0.13),
    # skeleton
    G('skull', 'Skull', 'skeleton', '#e8e2d0', 26000, ['FMA46565']),
    G('spine', 'Vertebral column', 'skeleton', '#ddd5bd', 22000, ['FMA13478']),
    G('ribcage', 'Rib cage and sternum', 'skeleton', '#e8e2d0', 32000, ['FMA7480'], rule='costal'),
    G('pelvis', 'Pelvis', 'skeleton', '#ddd5bd', 12000, rule='pelvis'),
    G('arm-right', 'Right arm bones', 'skeleton', '#e8e2d0', 16000, rule='arm-right'),
    G('arm-left', 'Left arm bones', 'skeleton', '#e8e2d0', 16000, rule='arm-left'),
    G('leg-right', 'Right leg bones', 'skeleton', '#e8e2d0', 20000, rule='leg-right'),
    G('leg-left', 'Left leg bones', 'skeleton', '#e8e2d0', 20000, rule='leg-left'),
    # organs
    G('heart', 'Heart (simplified outline)', 'organs', '#b3262d', 24000, ['FMA7274']),
    G('lung-right', 'Right lung', 'organs', '#e59aa6', 13000, ['FMA7309']),
    G('lung-left', 'Left lung', 'organs', '#e59aa6', 11000, ['FMA7310']),
    G('liver', 'Liver', 'organs', '#8c3b2a', 9000, ['FMA7197']),
    G('stomach', 'Stomach', 'organs', '#d98a7a', 5000, ['FMA7148']),
    G('spleen', 'Spleen', 'organs', '#7a2a3a', 3000, ['FMA7196']),
    G('pancreas', 'Pancreas', 'organs', '#e8b86a', 4000, ['FMA7198']),
    G('gallbladder', 'Gallbladder', 'organs', '#5a8f3c', 1500, ['FMA7202']),
    G('kidney-right', 'Right kidney', 'organs', '#9b3a3a', 3500, ['FMA7204']),
    G('kidney-left', 'Left kidney', 'organs', '#9b3a3a', 3500, ['FMA7205']),
    G('bladder', 'Urinary bladder', 'organs', '#d9b36a', 2500, ['FMA15900']),
    G('small-intestine', 'Small intestine', 'organs', '#e0a07a', 16000, ['FMA7200']),
    G('large-intestine', 'Large intestine', 'organs', '#c98a6a', 20000, ['FMA7201', 'FMA14544', 'FMA14542']),
    G('esophagus', 'Esophagus', 'organs', '#d98a7a', 2500, ['FMA7131']),
    G('trachea', 'Trachea', 'organs', '#a9c7d9', 5000, ['FMA7394']),
    G('diaphragm', 'Diaphragm', 'organs', '#b5503c', 9000, ['FMA13295']),
    G('thymus', 'Thymus', 'organs', '#e6c98f', 4000, ['FMA9607']),
    # nervous system
    G('brain', 'Brain', 'nervous', '#d9b8c4', 30000, ['FMA50801']),
    G('spinal-cord', 'Spinal cord', 'nervous', '#e6d36a', 3000, ['FMA7647']),
    # vessels
    G('aorta', 'Aorta', 'vessels', '#c0392b', 6000, ['FMA3736', 'FMA3768', 'FMA3784']),
    G('venae-cavae', 'Superior and inferior vena cava', 'vessels', '#3b5fa8', 4000, ['FMA4720', 'FMA10951']),
    G('pulmonary-vessels', 'Pulmonary arteries and veins', 'vessels', '#7a5fa8', 8000, ['FMA66326', 'FMA66643']),
]

def pick(g, ctx):
    names, have, ch = ctx['names'], ctx['have'], ctx['ch']
    L = lambda r: set(leaves(ch, have, r))
    ids = set()
    for r in g['roots']:
        ids |= L(r)
    rule = g['rule']
    if rule == 'costal':
        ids |= {i for i in have if 'costal cartilage' in names.get(i, '')}
    elif rule:
        skel = L('FMA23881') - L('FMA46565') - L('FMA13478') - L('FMA7480') \
               - {i for i in have if 'costal cartilage' in names.get(i, '')}
        for i in skel:
            n = names.get(i, '')
            c = ctx['centroid'](i)
            if 'hip bone' in n or 'sacrum' in n or 'coccyx' in n:
                reg = 'pelvis'
            else:
                side = 'left' if c[0] > 0 else 'right'      # BodyParts3D: left side is x > 0
                is_arm = ('scapula' in n or 'clavicle' in n) or (abs(c[0]) > 170 and c[2] > 650)
                reg = ('arm-' if is_arm else 'leg-') + side
            if reg == rule:
                ids.add(i)
    return sorted(ids)

def shrink(v, f, target_frac):
    import fast_simplification
    if len(f) < 300 or target_frac >= 1:
        return v, f
    v2, f2 = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=1 - target_frac)
    return v2.astype(np.float64), f2

def to_viewer(v):
    """BodyParts3D (mm; x=patient left, y=posterior, z=up) -> viewer (m; x right-of-screen, y up, z toward viewer)."""
    return np.column_stack([v[:, 0], v[:, 2], -v[:, 1]]) * 0.001

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', required=True, help='.../BodyParts3D_data (folder holding stl/)')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', 'models', 'body'))
    ap.add_argument('--manifest', default=os.path.join(os.path.dirname(__file__), '..', 'models', 'manifest.json'))
    ap.add_argument('--only', help='comma-separated group ids')
    ap.add_argument('--report', action='store_true', help='print what would be built, write nothing')
    a = ap.parse_args()

    import trimesh
    names = load_names(a.data); have = {f[:-4] for f in os.listdir(os.path.join(a.data, 'stl'))}; ch = load_tree(a.data)
    cache = {}
    def mesh(i):
        if i not in cache:
            cache[i] = read_stl(os.path.join(a.data, 'stl', i + '.stl'))
        return cache[i]
    ctx = dict(names=names, have=have, ch=ch, centroid=lambda i: mesh(i)[0].mean(0))
    only = set(a.only.split(',')) if a.only else None
    os.makedirs(a.out, exist_ok=True)
    manifest = json.load(open(a.manifest))
    entries = {p['id']: p for p in manifest['parts']}
    total_b = total_t = 0
    for g in GROUPS:
        if only and g['id'] not in only:
            continue
        ids = pick(g, ctx)
        if not ids:
            print('!! nothing found for', g['id']); continue
        raw = sum(len(mesh(i)[1]) for i in ids)
        if a.report:
            print(f"{g['id']:18s} {len(ids):3d} parts {raw:8d} tris -> {g['tris']}"); continue
        frac = g['tris'] / raw
        vs, fs, off = [], [], 0
        for i in ids:
            v, f = shrink(*mesh(i), frac)
            vs.append(v); fs.append(f + off); off += len(v)
        v = to_viewer(np.vstack(vs)); f = np.vstack(fs)
        m = trimesh.Trimesh(vertices=v.astype(np.float32), faces=f, process=False)
        path = os.path.join(a.out, g['id'] + '.glb')
        m.export(path, file_type='glb', include_normals=False)
        size = os.path.getsize(path); total_b += size; total_t += len(f)
        print(f"{g['id']:18s} {len(ids):3d} parts {raw:8d} -> {len(f):6d} tris  {size/1e6:5.2f} MB")
        e = entries.get(g['id'], {'id': g['id']})
        e.update(name=g['name'], parent='body', file='models/body/%s.glb' % g['id'],
                 source='bodyparts3d-3.0', layer=g['layer'], color=g['color'], opacity=g['opacity'],
                 fma=[i for i in ids if i.startswith('FMA')][:12], content=e.get('content'), status='draft')
        entries[g['id']] = e
    if not a.report:
        # keep manifest order: body first, then existing planned parts, then built parts
        order = [p['id'] for p in manifest['parts']] + [g['id'] for g in GROUPS if g['id'] not in {p['id'] for p in manifest['parts']}]
        manifest['parts'] = [entries[i] for i in order if i in entries]
        json.dump(manifest, open(a.manifest, 'w'), indent=2); open(a.manifest, 'a').write('\n')
        print(f'TOTAL {total_t} tris, {total_b/1e6:.1f} MB')

if __name__ == '__main__':
    main()
