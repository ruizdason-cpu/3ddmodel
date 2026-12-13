#!/usr/bin/env python3
"""Build the detailed heart sub-views (valves, ventricles, atria, coronaries, veins, great vessels, conduction).

Usage:  python3 tools/build_details.py --zip raw/isa_BP3D_4.0_obj_99.zip --parts raw/isa_element_parts.txt [--only aortic-valve,...]

Needs:  pip install numpy scipy trimesh fast-simplification   (run tools/build_heart.py first)

Each view gets its own folder models/heart/<view>/ with one .glb per named part (full v4.0 detail), plus
"landmarks": named points, rings and lines that BodyParts3D does not model (annulus, commissures, coronary
ostia, chamber openings, triangle of Koch ...). Landmarks are computed from the geometry by simple anatomical
rules, stored in models/manifest.json as editable numbers and marked schematic/approximate.
Parts and landmarks get a label_mm anchor so the viewer can show their names.
Coordinates: BodyParts3D v3.0 millimetres (x = patient's left, y = posterior, z = up).
"""
import argparse, json, os, sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(__file__))
from build_body import shrink, to_viewer
from build_heart import V4, clip, unit, surface_path

ROOT = os.path.join(os.path.dirname(__file__), '..')
r1 = lambda p: [round(float(x), 1) for x in p]

# ---------------------------------------------------------------------------------------------
class Ctx:
    """Collects the parts and landmarks of one view."""
    def __init__(self, v4, view):
        self.v4, self.view, self.items, self.camera, self.caption = v4, view, [], None, None

    def M(self, fjs):
        return np.vstack([self.v4.mesh(f)[0] for f in fjs])

    def part(self, pid, name, layer, color, fjs, opacity=1.0, label=True, aka=None, clip_box=None, tris=None, mesh=None):
        self.items.append(dict(kind='mesh', id=pid, name=name, layer=layer, color=color, fjs=fjs, opacity=opacity,
                               label=label, aka=aka, clip_box=clip_box, tris=tris, mesh=mesh))

    def marker(self, pid, name, layer, color, p, r=1.6):
        self.items.append(dict(kind='shape', id=pid, name=name, layer=layer, color=color, label=True,
                               shape=dict(type='ellipsoid', center_mm=r1(p), axis_mm=[0, 0, 1], radii_mm=[r, r, r]), anchor=p))

    def tube(self, pid, name, layer, color, paths, radius=0.7, closed=False, anchor=None, label=True):
        sh = dict(type='tubes', radius_mm=radius, paths_mm=[[r1(p) for p in path] for path in paths])
        if closed:
            sh['closed'] = True
        a = anchor if anchor is not None else paths[0][len(paths[0]) // 2]
        self.items.append(dict(kind='shape', id=pid, name=name, layer=layer, color=color, label=label, shape=sh, anchor=a))

    def label(self, pid, name, layer, p, hint=False):
        self.items.append(dict(kind='shape', id=pid, name=name, layer=layer, color='#ffffff', label=True, hint=hint,
                               shape=dict(type='label'), anchor=p))


def anchor_of(v):
    """A point on the surface near the middle of a part: where its name label is pinned."""
    return v[np.argmin(np.linalg.norm(v - v.mean(0), axis=1))]


def ring_and_owners(leaflets, u, nb=48, pick='min', outer=False):
    """Ring around a valve axis: per angle bin, the leaflet vertex most toward one end (annulus),
    and which leaflet owns that bin. leaflets: list of (id, verts)."""
    allv = np.vstack([v for _, v in leaflets]); c = allv.mean(0)
    a = unit(np.cross(u, [1, 0, 0] if abs(u[0]) < 0.9 else [0, 1, 0])); b = np.cross(u, a)
    pts, own = [], []
    for k in range(nb):
        lo, hi = -np.pi + 2 * np.pi * k / nb, -np.pi + 2 * np.pi * (k + 1) / nb
        best = None
        for lid, v in leaflets:
            d = v - c; ang = np.arctan2(d @ b, d @ a)
            sel = v[(ang >= lo) & (ang < hi)]
            if len(sel) == 0:
                continue
            if outer:   # only the part of the cusp that meets the vessel wall
                rad = np.linalg.norm((sel - c) - ((sel - c) @ u)[:, None] * u, axis=1)
                sel = sel[rad >= 0.85 * rad.max()]
            s = sel @ u
            i = np.argmin(s) if pick == 'min' else np.argmax(s)
            cand = (s[i] if pick == 'min' else -s[i], sel[i], lid)
            if best is None or cand[0] < best[0]:
                best = cand
        if best is not None:
            pts.append(best[1]); own.append(best[2])
    pts = np.array(pts)
    sm = [(pts[i - 1] + 2 * pts[i] + pts[(i + 1) % len(pts)]) / 4 for i in range(len(pts))]
    # clean owner flicker: a run shorter than 2 bins takes its neighbour's owner
    own = list(own)
    for i in range(len(own)):
        if own[i - 1] == own[(i + 1) % len(own)] != own[i]:
            own[i] = own[i - 1]
    return np.array(sm), own, c


def transitions(pts, own):
    out = []
    for i in range(len(own)):
        j = (i + 1) % len(own)
        if own[i] != own[j]:
            out.append(((pts[i] + pts[j]) / 2, frozenset((own[i], own[j]))))
    return out


def opening(vessel, cavity, tol=4.0):
    d, _ = cKDTree(cavity).query(vessel)
    sel = vessel[d <= max(tol, d.min() + 2.0)]
    return sel.mean(0)


def chordae_point(v, u):
    s = v @ u; lo, hi = s.min(), s.max()
    sel = v[(s > lo + 0.6 * (hi - lo)) & (s < lo + 0.8 * (hi - lo))]
    return sel[np.argmin(np.linalg.norm(sel - sel.mean(0), axis=1))]

# ---------------------------------------------------------------------------------------------
LEAFLET = '#efe2c4'; PAP = '#a0453c'; LMK = '#7fd1ff'; CTX = '#b8574f'
CTX_OP = 0.12

def av_valve(ctx, which):
    if which == 'mitral':
        leaflets = [('mv-anterior-leaflet', 'Anterior (aortic) leaflet', 'FJ2420', 'anterior leaflet of mitral valve'),
                    ('mv-posterior-leaflet', 'Posterior (mural) leaflet', 'FJ2432', 'posterior leaflet of mitral valve')]
        paps = ['FJ2418', 'FJ2429']; side = 'left'
    else:
        leaflets = [('tv-anterior-leaflet', 'Anterior leaflet', 'FJ2421', None),
                    ('tv-posterior-leaflet', 'Posterior leaflet', 'FJ2433', None),
                    ('tv-septal-leaflet', 'Septal leaflet', 'FJ2436', None)]
        paps = ['FJ2419', 'FJ2430', 'FJ2437']; side = 'right'
    LV = [(fj, ctx.M([fj])) for _, _, fj, _ in leaflets]
    u = unit(ctx.M(paps).mean(0) - np.vstack([v for _, v in LV]).mean(0))
    for (pid, name, fj, aka), (_, v) in zip(leaflets, LV):
        ctx.part(pid, name + ' (with its chordae tendineae)', 'leaflets', LEAFLET, [fj], aka=aka)
        ctx.label(pid + '-chordae', 'Chordae tendineae', 'leaflets', chordae_point(v, u))
    papillary_muscles(ctx, side, layer='papillary')
    pts, own, c = ring_and_owners([(fj, v) for fj, v in LV], u)
    pfx = 'mv' if which == 'mitral' else 'tv'
    ctx.tube(pfx + '-annulus', 'Annulus (approximate)', 'landmarks', LMK, [list(pts)], radius=0.6, closed=True)
    fj2name = {fj: name.split(' ')[0].lower() for _, name, fj, _ in leaflets}
    tr = transitions(pts, own)
    if which == 'mitral':
        tr = sorted(tr, key=lambda t: t[0][0] - t[0][1])   # larger (left + anterior) = anterolateral
        names = ['Posteromedial commissure', 'Anterolateral commissure']
        for k, (p, _) in enumerate(tr[-2:] if len(tr) >= 2 else tr):
            ctx.marker(f'mv-commissure-{k}', names[k] if len(tr) >= 2 else 'Commissure', 'landmarks', LMK, p, 1.4)
    else:
        nm = {frozenset(('anterior', 'septal')): 'Anteroseptal commissure', frozenset(('anterior', 'posterior')): 'Anteroposterior commissure',
              frozenset(('posterior', 'septal')): 'Posteroseptal commissure'}
        seen = set()
        for p, pair in tr:
            key = frozenset(fj2name[f] for f in pair)
            if key in seen or key not in nm:
                continue
            seen.add(key)
            ctx.marker('tv-commissure-' + '-'.join(sorted(key)), nm[key], 'landmarks', LMK, p, 1.4)
    ctx.camera = dict(dir_mm=r1(-u), target_mm=r1(c))   # looking from the atrium (surgeon's view)
    ctx.caption = f'Opens seen from the {side} atrium, looking down into the {side} ventricle.'
    if which == 'mitral':   # aortic-mitral continuity
        ctx.part('mv-ctx-aortic-valve', 'Aortic valve (for orientation)', 'context', '#d9c9a8', ['FJ2435', 'FJ2426', 'FJ2431'], opacity=0.3, label=True)
        ctx.part('mv-ctx-lv', 'Left ventricle cavity', 'context', '#c0392b', ['FJ2422'], opacity=CTX_OP, label=False)
    else:
        ctx.part('tv-ctx-rv', 'Right ventricle cavity', 'context', '#3d5db0', ['FJ2423'], opacity=CTX_OP, label=False)


def papillary_muscles(ctx, side, layer):
    if side == 'right':
        for pid, name, fj in [('anterior', 'Anterior papillary muscle (RV)', 'FJ2419'), ('posterior', 'Posterior papillary muscle (RV)', 'FJ2430'),
                              ('septal', 'Septal papillary muscle (RV)', 'FJ2437')]:
            ctx.part(f'{ctx.view}-pap-rv-{pid}', name, layer, PAP, [fj])
    else:
        a, b = ctx.M(['FJ2418']).mean(0), ctx.M(['FJ2429']).mean(0)
        al, pm = ('FJ2418', 'FJ2429') if (a[0] - a[1]) > (b[0] - b[1]) else ('FJ2429', 'FJ2418')
        ctx.part(f'{ctx.view}-pap-lv-anterolateral', 'Anterolateral papillary muscle (LV)', layer, PAP, [al],
                 aka='named by position; BodyParts3D: ' + ('anterolateral head of lateral papillary muscle' if al == 'FJ2418' else 'lateral papillary muscle'))
        ctx.part(f'{ctx.view}-pap-lv-posteromedial', 'Posteromedial papillary muscle (LV)', layer, PAP, [pm],
                 aka='named by position; BodyParts3D: ' + ('anterolateral head of lateral papillary muscle' if pm == 'FJ2418' else 'lateral papillary muscle'))


def semilunar(ctx, which):
    if which == 'aortic':
        cusps = [('FJ2435', 'anterior cusp of aortic valve'), ('FJ2426', 'left posterior cusp of aortic valve'), ('FJ2431', 'right posterior cusp of aortic valve')]
        artery = ['FJ3413']; pfx = 'av'
    else:
        cusps = [('FJ2417', 'left anterior cusp of pulmonary valve'), ('FJ2434', 'right anterior cusp of pulmonary valve'), ('FJ2427', 'posterior cusp of pulmonary valve')]
        artery = ['FJ2966']; pfx = 'pv'
    CV = {fj: ctx.M([fj]) for fj, _ in cusps}
    allc = np.vstack(list(CV.values())); c = allc.mean(0)
    art = ctx.M(artery)
    # valve axis: the direction in which the cusps are thinnest (normal of the valve 'disc'), pointing to the artery
    w, vecs = np.linalg.eigh(np.cov((allc - c).T)); u = vecs[:, 0]
    if (art.mean(0) - c) @ u < 0:
        u = -u
    radial = lambda p: (p - c) - ((p - c) @ u)[..., None] * u
    names = {}
    if which == 'aortic':
        lm = ctx.M(['FJ2737']); rca = ctx.M(['FJ2723'])
        lm_o = lm[np.argmin(np.linalg.norm(lm - c, axis=1))]; rca_o = rca[np.argmin(np.linalg.norm(rca - c, axis=1))]
        sinus_pt = {fj: v[np.argmax(np.linalg.norm(radial(v), axis=1))] for fj, v in CV.items()}
        right = min(CV, key=lambda fj: np.linalg.norm(sinus_pt[fj] - rca_o))
        left = min([f for f in CV if f != right], key=lambda fj: np.linalg.norm(sinus_pt[fj] - lm_o))
        non = [f for f in CV if f not in (right, left)][0]
        names = {right: 'Right coronary cusp', left: 'Left coronary cusp', non: 'Non-coronary cusp'}
        sinus = {right: 'Right coronary sinus (of Valsalva)', left: 'Left coronary sinus (of Valsalva)', non: 'Non-coronary sinus (of Valsalva)'}
        ctx.marker('av-ostium-left', 'Left coronary artery ostium', 'landmarks', LMK, lm_o, 1.5)
        ctx.marker('av-ostium-right', 'Right coronary artery ostium', 'landmarks', LMK, rca_o, 1.5)
        lmv, lmf = clip(*ctx.v4.mesh('FJ2737'), c - 25, c + 25); rv, rf = clip(*ctx.v4.mesh('FJ2723'), c - 25, c + 25)
        ctx.part('av-left-main', 'Left main coronary artery (start)', 'context', '#e8433a', [], mesh=(lmv, lmf))
        ctx.part('av-rca-start', 'Right coronary artery (start)', 'context', '#e8433a', [], mesh=(rv, rf))
        print('   aortic cusp naming check (BodyParts3D name -> by coronary ostium):',
              {dict(cusps)[f]: names[f] for f in CV})
    else:
        d = {fj: unit(radial(v.mean(0))) for fj, v in CV.items()}
        ant = min(CV, key=lambda fj: d[fj][1])                       # most anterior (y most negative)
        rest = [f for f in CV if f != ant]
        right = min(rest, key=lambda fj: d[fj][0]); left = [f for f in rest if f != right][0]
        names = {ant: 'Anterior cusp', right: 'Right cusp', left: 'Left cusp'}
        sinus = {ant: 'Anterior pulmonary sinus', right: 'Right pulmonary sinus', left: 'Left pulmonary sinus'}
        print('   pulmonary cusp naming (BodyParts3D name -> by position):', {dict(cusps)[f]: names[f] for f in CV})
    for fj, data_name in cusps:
        v = CV[fj]; nm = names[fj]
        pid = f"{pfx}-{nm.lower().replace(' ', '-').replace('(', '').replace(')', '')}"
        ctx.part(pid, nm, 'cusps', LEAFLET, [fj], aka='BodyParts3D: ' + data_name)
        top = v[(v @ u) > np.percentile(v @ u, 50)]
        nod = top[np.argmin(np.linalg.norm(radial(top), axis=1))]
        ctx.marker(pid + '-nodule', 'Nodule (centre of free edge) – ' + nm.lower(), 'landmarks', LMK, nod, 0.9)
        out = v[np.argmax(np.linalg.norm(radial(v), axis=1))]
        ctx.label(pid + '-sinus', sinus[fj], 'landmarks', out + unit(radial(out)) * 4)
    fj_list = list(CV)
    for i in range(3):
        for j in range(i + 1, 3):
            A, B = CV[fj_list[i]], CV[fj_list[j]]
            A = A[np.linalg.norm(radial(A), axis=1) > np.percentile(np.linalg.norm(radial(A), axis=1), 60)]
            B = B[np.linalg.norm(radial(B), axis=1) > np.percentile(np.linalg.norm(radial(B), axis=1), 60)]
            d, k = cKDTree(B).query(A); a = np.argmin(d)
            nm = f'Commissure: {names[fj_list[i]].split(" (")[0].lower()} / {names[fj_list[j]].split(" (")[0].lower()}'
            ctx.marker(f'{pfx}-commissure-{i}{j}', nm, 'landmarks', LMK, (A[a] + B[k[a]]) / 2, 1.2)
    pts, _, _ = ring_and_owners([(fj, v) for fj, v in CV.items()], u, outer=True)
    ctx.tube(pfx + '-ring', 'Valve ring / base of the cusps (approximate)', 'landmarks', LMK, [list(pts)], radius=0.5, closed=True)
    ctx.camera = dict(dir_mm=r1(u), target_mm=r1(c))    # looking down from the artery
    vessel = 'aorta' if which == 'aortic' else 'pulmonary trunk'
    vent = 'left' if which == 'aortic' else 'right'
    ctx.caption = f'Opens seen from inside the {vessel}, looking down onto the closed valve.'
    av, af = ctx.v4.mesh(artery[0])
    keep = np.all(np.linalg.norm(av[af] - c, axis=2) < 19, axis=1) & np.all(((av[af] - c) @ u) > -4, axis=1)
    af = af[keep]
    ctx.part(pfx + '-root', ('Aortic root / ascending aorta' if which == 'aortic' else 'Pulmonary trunk'), 'context',
             '#d9534f' if which == 'aortic' else '#8e6bbf', [], opacity=0.13, mesh=(av, af))


def ventricles(ctx):
    v, f = ctx.v4.mesh('FJ2428')
    lv, rv = ctx.M(['FJ2422']), ctx.M(['FJ2423'])
    fc = v[f].mean(1)
    dl, _ = cKDTree(lv).query(fc); dr, _ = cKDTree(rv).query(fc)
    sept = (dl + dr) < 17
    lvf = (~sept) & (dl < dr); rvf = (~sept) & (dl >= dr)
    for pid, name, col, m in [('vent-lv-wall', 'Left ventricular free wall', '#b5473f', lvf), ('vent-rv-wall', 'Right ventricular free wall', '#c46a5a', rvf),
                              ('vent-septum', 'Interventricular septum (muscular part)', '#d08a6a', sept)]:
        ctx.part(pid, name, 'walls', col, [], opacity=0.4, mesh=(v, f[m]))
    ctx.part('vent-lv-cavity', 'Left ventricle cavity', 'cavities', '#c0392b', ['FJ2422'], opacity=0.85)
    ctx.part('vent-rv-cavity', 'Right ventricle cavity', 'cavities', '#3d5db0', ['FJ2423'], opacity=0.85)
    papillary_muscles(ctx, 'right', 'papillary'); papillary_muscles(ctx, 'left', 'papillary')
    base = ctx.M(['FJ2420', 'FJ2432', 'FJ2421', 'FJ2433', 'FJ2436']).mean(0)
    apex = v[np.argmax(np.linalg.norm(v - base, axis=1))]
    ctx.marker('vent-apex', 'Apex of the heart (left ventricle)', 'landmarks', LMK, apex, 1.8)
    pvc = ctx.M(['FJ2417', 'FJ2427', 'FJ2434']).mean(0); avc = ctx.M(['FJ2435', 'FJ2426', 'FJ2431']).mean(0)
    ctx.label('vent-rvot', 'Right ventricular outflow tract (infundibulum / conus arteriosus)', 'landmarks', rv[cKDTree(rv).query(pvc)[1]])
    ctx.label('vent-lvot', 'Left ventricular outflow tract (aortic vestibule)', 'landmarks', lv[cKDTree(lv).query(avc)[1]])
    ctx.label('vent-tv-inflow', 'Inflow: tricuspid orifice', 'landmarks', ctx.M(['FJ2421', 'FJ2433', 'FJ2436']).mean(0))
    ctx.label('vent-mv-inflow', 'Inflow: mitral orifice', 'landmarks', ctx.M(['FJ2420', 'FJ2432']).mean(0))
    ctx.part('vent-ctx-valves', 'Valves (for orientation)', 'context', LEAFLET,
             ['FJ2420', 'FJ2432', 'FJ2421', 'FJ2433', 'FJ2436', 'FJ2417', 'FJ2427', 'FJ2434', 'FJ2435', 'FJ2426', 'FJ2431'], opacity=0.35, label=False, tris=6000)


def atria(ctx):
    ra, la = ctx.M(['FJ2424']), ctx.M(['FJ2425'])
    ctx.part('atr-ra-wall', 'Right atrial wall', 'walls', '#c46a5a', ['FJ2439'], opacity=0.3, tris=12000)
    ctx.part('atr-la-wall', 'Left atrial wall', 'walls', '#b5473f', ['FJ2438'], opacity=0.3)
    ctx.part('atr-ra-cavity', 'Right atrium (cavity)', 'cavities', '#4a6fc2', ['FJ2424'], opacity=0.75)
    ctx.part('atr-la-cavity', 'Left atrium (cavity)', 'cavities', '#d0453c', ['FJ2425'], opacity=0.75)
    svc, ivc, cs = ctx.M(['FJ3645']), ctx.M(['FJ3441', 'FJ3659']), ctx.M(['FJ2655'])
    for pid, name, vessel, cav in [('svc', 'Opening of superior vena cava', svc, ra), ('ivc', 'Opening of inferior vena cava', ivc, ra),
                                   ('cs', 'Opening of coronary sinus', cs, ra),
                                   ('rspv', 'Opening of right superior pulmonary vein', ctx.M(['FJ3020']), la),
                                   ('ripv', 'Opening of right inferior pulmonary vein', ctx.M(['FJ3040']), la),
                                   ('lspv', 'Opening of left superior pulmonary vein', ctx.M(['FJ2925', 'FJ2933']), la),
                                   ('lipv', 'Opening of left inferior pulmonary vein', ctx.M(['FJ2944', 'FJ2950', 'FJ2955']), la)]:
        ctx.marker('atr-open-' + pid, name, 'openings', '#ffe08a', opening(vessel, cav), 2.0)
    ctx.marker('atr-open-tricuspid', 'Tricuspid orifice (to right ventricle)', 'openings', '#ffe08a', ctx.M(['FJ2421', 'FJ2433', 'FJ2436']).mean(0), 2.0)
    ctx.marker('atr-open-mitral', 'Mitral orifice (to left ventricle)', 'openings', '#ffe08a', ctx.M(['FJ2420', 'FJ2432']).mean(0), 2.0)
    ra_app = ra[np.argmax(-ra[:, 1] + 0.4 * ra[:, 2] - 0.3 * ra[:, 0])]
    la_app = la[np.argmax(-la[:, 1] + 0.8 * la[:, 0])]
    ctx.label('atr-right-auricle', 'Right auricle (appendage), approximate', 'landmarks', ra_app)
    ctx.label('atr-left-auricle', 'Left auricle (appendage), approximate', 'landmarks', la_app)
    d, i = cKDTree(la).query(ra)
    ctx.label('atr-septum', 'Interatrial septum / fossa ovalis region (approximate)', 'landmarks', ra[np.argmin(d)])
    o_svc, o_ivc = opening(svc, ra), opening(ivc, ra)
    lat = np.array([-1.0, -0.2, 0.0])   # patient's right, slightly anterior
    mid = (o_svc + o_ivc) / 2 + unit(lat) * 25
    path = surface_path(o_svc, mid, ra, 4) + surface_path(mid, o_ivc, ra, 4)[1:]
    ctx.tube('atr-crista', 'Crista terminalis (approximate)', 'landmarks', LMK, [path], radius=0.8)
    for pid, name, fj, col in [('atr-ctx-svc', 'Superior vena cava', ['FJ3645'], '#5b7bd5'), ('atr-ctx-ivc', 'Inferior vena cava', ['FJ3441', 'FJ3659'], '#5b7bd5'),
                               ('atr-ctx-pv', 'Pulmonary veins', ['FJ3020', 'FJ3040', 'FJ2925', 'FJ2933', 'FJ2944', 'FJ2950', 'FJ2955', 'FJ3031'], '#b07ad6')]:
        allv = np.vstack([ra, la]); box = (allv.min(0) - 12, allv.max(0) + 12)
        ctx.part(pid, name, 'context', col, fj, opacity=0.35, clip_box=box, label=False)


def coronaries(ctx):
    A = '#e8433a'
    groups = [
        ('cor-left-main', 'Left main coronary artery', ['FJ2737']),
        ('cor-lad', 'Left anterior descending artery (anterior interventricular branch)', ['FJ2631']),
        ('cor-diagonals', 'Diagonal branches (of LAD)', ['FJ2633', 'FJ2634', 'FJ2635', 'FJ2636', 'FJ2637', 'FJ2638', 'FJ2639', 'FJ2640', 'FJ2642', 'FJ2648']),
        ('cor-lad-septal', 'Septal perforator branches (of LAD)', ['FJ2732', 'FJ2733', 'FJ2734']),
        ('cor-lad-conus', 'Conus branch (of LAD)', ['FJ2643', 'FJ2644']),
        ('cor-lad-right-anterior', 'Right anterior branches (of LAD)', ['FJ2632', 'FJ2645', 'FJ2646', 'FJ2647', 'FJ2641']),
        ('cor-circumflex', 'Circumflex artery', ['FJ2649', 'FJ2650', 'FJ2651', 'FJ2652', 'FJ2653', 'FJ2654']),
        ('cor-rca', 'Right coronary artery (main trunk)', ['FJ2723']),
        ('cor-right-conus', 'Conus artery (of RCA)', ['FJ2670', 'FJ2676']),
        ('cor-rca-anterior', 'Anterior ventricular branches (of RCA)', ['FJ2671', 'FJ2673', 'FJ2677']),
        ('cor-acute-marginal', 'Right (acute) marginal branch', ['FJ2667', 'FJ2668', 'FJ2672', 'FJ2674', 'FJ2675']),
        ('cor-pda', 'Posterior descending artery (posterior interventricular branch)', ['FJ2692', 'FJ2693', 'FJ2694', 'FJ2695', 'FJ2696', 'FJ2697', 'FJ2698', 'FJ2699', 'FJ2700']),
        ('cor-pda-septal', 'Septal branches (of PDA)', ['FJ2735', 'FJ2736']),
        ('cor-posterolateral', 'Posterior ventricular (posterolateral) branches (of RCA)', ['FJ2714', 'FJ2716', 'FJ2717', 'FJ2718', 'FJ2719', 'FJ2720', 'FJ2721', 'FJ2722']),
    ]
    left = {'cor-left-main', 'cor-lad', 'cor-diagonals', 'cor-lad-septal', 'cor-lad-conus', 'cor-lad-right-anterior', 'cor-circumflex'}
    for pid, name, fjs in groups:
        ctx.part(pid, name, 'left' if pid in left else 'right', '#f05a4f' if pid in left else A, fjs)
    heart_context(ctx)


def veins(ctx):
    V = '#4b6fd1'
    for pid, name, fjs in [
        ('cv-coronary-sinus', 'Coronary sinus', ['FJ2655']),
        ('cv-great-cardiac', 'Great cardiac vein', ['FJ2656']),
        ('cv-anterior-interventricular', 'Anterior interventricular vein (start of the great cardiac vein)', ['FJ2657', 'FJ2658', 'FJ2659', 'FJ2660', 'FJ2661', 'FJ2662', 'FJ2663', 'FJ2664', 'FJ2665']),
        ('cv-middle-cardiac', 'Middle cardiac vein (posterior interventricular vein)', 'name:middle cardiac vein'),
        ('cv-small-cardiac', 'Small cardiac vein', ['FJ2724', 'FJ2731']),
        ('cv-posterior-lv', 'Posterior vein of the left ventricle', ['FJ2701', 'FJ2706', 'FJ2707', 'FJ2708', 'FJ2709', 'FJ2710', 'FJ2711', 'FJ2712', 'FJ2713']),
        ('cv-left-marginal', 'Left marginal vein', ['FJ2703', 'FJ2704', 'FJ2705']),
        ('cv-right-marginal', 'Right marginal vein', ['FJ2727', 'FJ2728', 'FJ2729']),
        ('cv-anterior-cardiac', 'Anterior cardiac veins', ['FJ2725', 'FJ2730'])]:
        ctx.part(pid, name, 'veins', V, ctx.v4.ids(fjs))
    ctx.marker('cv-cs-ostium', 'Coronary sinus opening into the right atrium', 'landmarks', LMK, opening(ctx.M(['FJ2655']), ctx.M(['FJ2424'])), 1.8)
    heart_context(ctx)


def heart_context(ctx):
    ctx.part(ctx.view + '-ctx-walls', 'Heart walls (for orientation)', 'context', CTX, ['FJ2428', 'FJ2439', 'FJ2438'], opacity=0.22, label=False, tris=14000)


def great_vessels(ctx):
    wall = ctx.M(['FJ2428', 'FJ2439', 'FJ2438'])
    lo, hi = wall.min(0) - 22, wall.max(0) + 22; hi[2] += 45
    box = (lo, hi)
    for pid, name, fjs, col in [
        ('gv-ascending-aorta', 'Ascending aorta', ['FJ3413'], '#d9534f'), ('gv-aortic-arch', 'Arch of the aorta', ['FJ3411'], '#d9534f'),
        ('gv-descending-aorta', 'Descending (thoracic) aorta', ['FJ1931'], '#c9443f'),
        ('gv-brachiocephalic-trunk', 'Brachiocephalic trunk', ['FJ3417'], '#e0625c'), ('gv-left-common-carotid', 'Left common carotid artery', ['FJ3483'], '#e0625c'),
        ('gv-left-subclavian', 'Left subclavian artery', ['FJ3479'], '#e0625c'),
        ('gv-pulmonary-trunk', 'Pulmonary trunk', ['FJ2966'], '#8e6bbf'), ('gv-left-pa', 'Left pulmonary artery', ['FJ2924'], '#9a7ac8'),
        ('gv-right-pa', 'Right pulmonary artery', ['FJ3019'], '#9a7ac8'),
        ('gv-svc', 'Superior vena cava', ['FJ3645'], '#5b7bd5'), ('gv-left-brachiocephalic-vein', 'Left brachiocephalic vein', ['FJ3482'], '#6c8ae0'),
        ('gv-right-brachiocephalic-vein', 'Right brachiocephalic vein', ['FJ3583'], '#6c8ae0'), ('gv-ivc', 'Inferior vena cava', ['FJ3441', 'FJ3659'], '#5b7bd5'),
        ('gv-rspv', 'Right superior pulmonary vein', ['FJ3020'], '#b07ad6'), ('gv-ripv', 'Right inferior pulmonary vein', ['FJ3040'], '#b07ad6'),
        ('gv-lspv', 'Left superior pulmonary vein', ['FJ2925', 'FJ2933'], '#b07ad6'), ('gv-lipv', 'Left inferior pulmonary vein', ['FJ2944', 'FJ2950', 'FJ2955'], '#b07ad6'),
        ('gv-pv-trunk', 'Pulmonary vein trunk (right side)', ['FJ3031'], '#b07ad6')]:
        ctx.part(pid, name, 'arteries' if col in ('#d9534f', '#c9443f', '#e0625c') else ('pulmonary' if col in ('#8e6bbf', '#9a7ac8', '#b07ad6') else 'veins'), col, fjs, clip_box=box, tris=5000)
    lpa, arch = ctx.M(['FJ2924']), ctx.M(['FJ3411'])
    d, i = cKDTree(arch).query(lpa); k = np.argmin(d)
    a, b = lpa[k], arch[i[k]]
    ctx.tube('gv-ligamentum-arteriosum', 'Ligamentum arteriosum (approximate)', 'landmarks', LMK, [[a, (a + b) / 2, b]], radius=1.2)
    heart_context(ctx)


def conduction_view(ctx, heart_shapes):
    for cid, name in [('sa-node', 'Sinoatrial (SA) node'), ('av-node', 'Atrioventricular (AV) node'), ('his-bundle', 'Bundle of His'),
                      ('right-bundle-branch', 'Right bundle branch')]:
        sh = heart_shapes[cid]
        a = sh['center_mm'] if sh['type'] == 'ellipsoid' else sh['paths_mm'][0][len(sh['paths_mm'][0]) // 2]
        ctx.items.append(dict(kind='shape', id='cond-' + cid, name=name, layer='conduction', color='#ffc46b' if 'bundle' in cid else ('#ffd23f' if cid == 'sa-node' else '#ff9f1c'),
                              label=True, shape=sh, anchor=np.array(a)))
    lbb = heart_shapes['left-bundle-branch']['paths_mm']
    main = lbb[0][:2]
    ctx.tube('cond-lbb', 'Left bundle branch (main stem)', 'conduction', '#ffc46b', [main], radius=1.0)
    for k, nm in enumerate(['Left anterior fascicle', 'Left posterior fascicle']):
        if k < len(lbb):
            ctx.tube(f'cond-lbb-{k}', nm, 'conduction', '#ffc46b', [lbb[k][1:]], radius=0.8)
    # Purkinje fibres (schematic): short subendocardial branches from the ends of the bundle branches
    rng = np.random.default_rng(7)
    lv, rv = ctx.M(['FJ2422']), ctx.M(['FJ2423'])
    paths = []
    ends = [(np.array(heart_shapes['right-bundle-branch']['paths_mm'][0][-1]), rv)] + [(np.array(p[-1]), lv) for p in lbb]
    for e, cav in ends:
        near = cav[np.linalg.norm(cav - e, axis=1) < 28]
        for t in near[rng.choice(len(near), size=min(6, len(near)), replace=False)]:
            paths.append(surface_path(e, t, cav, 4))
    ctx.tube('cond-purkinje', 'Purkinje fibres (schematic)', 'conduction', '#ffe3a8', paths, radius=0.35, anchor=paths[0][-1])
    # triangle of Koch: AV node (apex), coronary sinus opening, septal leaflet attachment
    ra = ctx.M(['FJ2424'])
    av = np.array(heart_shapes['av-node']['center_mm'])
    cs_o = opening(ctx.M(['FJ2655']), ra)
    sep = ctx.M(['FJ2436']); s_pt = sep[np.argmin(np.linalg.norm(sep - cs_o, axis=1))]
    ctx.marker('cond-cs-ostium', 'Coronary sinus opening', 'landmarks', LMK, cs_o, 1.6)
    ctx.tube('cond-todaro', 'Tendon of Todaro (approximate)', 'landmarks', '#9fe0ff', [[cs_o + (cs_o - s_pt) * 0.3, (cs_o + av) / 2, av]], radius=0.5)
    ctx.tube('cond-septal-hinge', 'Attachment of septal leaflet of tricuspid valve (approximate)', 'landmarks', '#9fe0ff', [[s_pt, (s_pt + av) / 2, av]], radius=0.5)
    ctx.label('cond-koch', 'Triangle of Koch', 'landmarks', (av + cs_o + s_pt) / 3)
    ctx.part('cond-ctx-ra', 'Right atrial wall', 'context', CTX, ['FJ2439'], opacity=0.15, label=False, tris=9000)
    ctx.part('cond-ctx-vent', 'Ventricular wall', 'context', CTX, ['FJ2428'], opacity=0.12, label=False, tris=12000)
    ctx.part('cond-ctx-tv', 'Tricuspid valve (septal leaflet)', 'context', LEAFLET, ['FJ2436'], opacity=0.45, label=True)
    ctx.part('cond-ctx-svc', 'Superior vena cava', 'context', '#5b7bd5', ['FJ3645'], opacity=0.35, label=False)

# ---------------------------------------------------------------------------------------------
VIEWS = {
    'mitral-valve': dict(name='Mitral valve', fn=lambda c: av_valve(c, 'mitral'), opens_from=['valve-mitral'],
                         layers=[('leaflets', 'Leaflets & chordae', True), ('papillary', 'Papillary muscles', True), ('landmarks', 'Annulus & commissures', True), ('context', 'Surroundings', True)]),
    'tricuspid-valve': dict(name='Tricuspid valve', fn=lambda c: av_valve(c, 'tricuspid'), opens_from=['valve-tricuspid'],
                            layers=[('leaflets', 'Leaflets & chordae', True), ('papillary', 'Papillary muscles', True), ('landmarks', 'Annulus & commissures', True), ('context', 'Surroundings', True)]),
    'aortic-valve': dict(name='Aortic valve', fn=lambda c: semilunar(c, 'aortic'), opens_from=['valve-aortic'],
                         layers=[('cusps', 'Cusps', True), ('landmarks', 'Sinuses, nodules, commissures, ostia', True), ('context', 'Aortic root & coronary arteries', True)]),
    'pulmonary-valve': dict(name='Pulmonary valve', fn=lambda c: semilunar(c, 'pulmonary'), opens_from=['valve-pulmonary'],
                            layers=[('cusps', 'Cusps', True), ('landmarks', 'Sinuses, nodules, commissures', True), ('context', 'Pulmonary trunk', True)]),
    'ventricles': dict(name='Ventricles', fn=ventricles, opens_from=['wall-ventricles', 'cavity-left-ventricle', 'cavity-right-ventricle', 'papillary-left', 'papillary-right'],
                       layers=[('walls', 'Walls & septum', True), ('cavities', 'Cavities (blood)', False), ('papillary', 'Papillary muscles', True), ('landmarks', 'Landmarks', True), ('context', 'Valves', True)],
                       slider=('walls', 'Walls: see-through ↔ solid', 0.4)),
    'atria': dict(name='Atria', fn=atria, opens_from=['wall-right-atrium', 'wall-left-atrium', 'cavity-left-atrium', 'cavity-right-atrium'],
                  layers=[('walls', 'Walls', True), ('cavities', 'Cavities (blood)', True), ('openings', 'Openings', True), ('landmarks', 'Landmarks', True), ('context', 'Veins entering', True)],
                  slider=('walls', 'Walls: see-through ↔ solid', 0.3)),
    'coronary-arteries': dict(name='Coronary arteries', fn=coronaries, opens_from=['coronary-left-main', 'coronary-lad', 'coronary-circumflex', 'coronary-rca', 'coronary-pda'],
                              layers=[('left', 'Left coronary system', True), ('right', 'Right coronary system', True), ('context', 'Heart (see-through)', True)]),
    'cardiac-veins': dict(name='Cardiac veins', fn=veins, opens_from=['vein-coronary-sinus', 'vein-great-cardiac', 'vein-middle-cardiac', 'vein-small-cardiac', 'vein-other-cardiac'],
                          layers=[('veins', 'Cardiac veins', True), ('landmarks', 'Landmarks', True), ('context', 'Heart (see-through)', True)]),
    'great-vessels': dict(name='Great vessels', fn=great_vessels, opens_from=['great-aorta', 'great-pulmonary-arteries', 'great-svc', 'great-ivc', 'great-pulmonary-veins'],
                          layers=[('arteries', 'Aorta & branches', True), ('pulmonary', 'Pulmonary arteries & veins', True), ('veins', 'Venae cavae', True), ('landmarks', 'Landmarks', True), ('context', 'Heart (see-through)', True)]),
    'conduction': dict(name='Conduction system', fn=None, opens_from=['sa-node', 'av-node', 'his-bundle', 'right-bundle-branch', 'left-bundle-branch'],
                       layers=[('conduction', 'Conduction system (schematic)', True), ('landmarks', 'Triangle of Koch', True), ('context', 'Heart (see-through)', True)]),
}


def build_view(vid, cfg, v4, manifest, out_root, trimesh):
    ctx = Ctx(v4, vid)
    if vid == 'conduction':
        shapes = {p['id']: p['shape'] for p in manifest['parts'] if p.get('layer') == 'conduction' and p.get('parent') == 'heart'}
        conduction_view(ctx, shapes)
    else:
        cfg['fn'](ctx)
    out = os.path.join(out_root, vid); os.makedirs(out, exist_ok=True)
    for old in os.listdir(out):
        if old.endswith('.glb'):
            os.remove(os.path.join(out, old))
    entries, tot = [], 0
    for it in ctx.items:
        e = dict(id=it['id'], name=it['name'], parent=vid, layer=it['layer'], color=it['color'], opacity=it.get('opacity', 1.0),
                 content=f"content/heart/{vid}/{it['id']}.json" if not it.get('hint') else None, status='draft')
        if it['kind'] == 'mesh':
            if it['mesh'] is not None:
                v, f = it['mesh']
            else:
                vs, fs, off = [], [], 0
                for fj in it['fjs']:
                    vv, ff = v4.mesh(fj)
                    if it['clip_box'] is not None:
                        vv, ff = clip(vv, ff, *it['clip_box'])
                    if len(ff):
                        vs.append(vv); fs.append(ff + off); off += len(vv)
                v, f = np.vstack(vs), np.vstack(fs)
            used = np.unique(f); remap = -np.ones(len(v), int); remap[used] = np.arange(len(used)); v, f = v[used], remap[f]
            if it['tris'] and len(f) > it['tris']:
                v, f = shrink(v, f, it['tris'] / len(f))
            path = os.path.join(out, it['id'] + '.glb')
            trimesh.Trimesh(vertices=to_viewer(v).astype(np.float32), faces=f, process=False).export(path, file_type='glb', include_normals=False)
            tot += os.path.getsize(path)
            e.update(file=f"models/heart/{vid}/{it['id']}.glb", source='bodyparts3d-4.0')
            if it['fjs']:
                e['v4_elements'] = v4.ids(it['fjs'])
            if it['label']:
                e['label_mm'] = r1(anchor_of(v))
            if it.get('aka'):
                e['aka'] = it['aka']
        else:
            e.update(file=None, source='own-schematic', schematic=True, shape=it['shape'])
            if it['shape']['type'] == 'label':
                e['shape'] = dict(type='label')
            e['label_mm'] = r1(it['anchor'])
            if it.get('hint'):
                e['hint'] = True
        entries.append(e)
    print(f'{vid:18s} {len(entries):3d} items, {tot / 1e6:.2f} MB')
    return entries, ctx.camera, ctx.caption


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--zip', required=True); ap.add_argument('--parts', required=True)
    ap.add_argument('--manifest', default=os.path.join(ROOT, 'models', 'manifest.json'))
    ap.add_argument('--only')
    a = ap.parse_args()
    import trimesh
    v4 = V4(a.zip, a.parts)
    manifest = json.load(open(a.manifest))
    only = set(a.only.split(',')) if a.only else None
    for vid, cfg in VIEWS.items():
        if only and vid not in only:
            continue
        locked = {p['id']: p for p in manifest['parts'] if p.get('parent') == vid and p.get('locked')}
        new, camera, caption = build_view(vid, cfg, v4, manifest, os.path.join(ROOT, 'models', 'heart'), trimesh)
        new = [locked.get(e['id'], e) for e in new]
        manifest['parts'] = [p for p in manifest['parts'] if p.get('parent') != vid] + new
        layers = [dict(id=i, label=l, on=o) for i, l, o in cfg['layers']]
        view = dict(name=cfg['name'], root=vid, back='heart', labels=True, layers=layers, content=f'content/heart/{vid}.json')
        if camera:
            view['camera'] = camera
        if caption:
            view['caption'] = caption
        if cfg.get('slider'):
            view['opacitySlider'] = dict(layer=cfg['slider'][0], label=cfg['slider'][1], value=cfg['slider'][2])
        manifest['views'][vid] = view
        for p in manifest['parts']:
            if p['id'] in cfg['opens_from'] and p.get('parent') == 'heart':
                p['opens'] = vid
    json.dump(manifest, open(a.manifest, 'w'), indent=2); open(a.manifest, 'a').write('\n')


if __name__ == '__main__':
    main()
