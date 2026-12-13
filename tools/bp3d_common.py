"""Helpers for reading the BodyParts3D v3.0 STL dataset (names, part-of tree, meshes)."""
import os, struct
import numpy as np

def load_names(data_dir):
    names = {}
    for l in open(os.path.join(data_dir, 'parts_list_e.txt'), encoding='utf-8').read().splitlines()[1:]:
        a, _, b = l.partition('\t')
        names[a] = b
    return names

def load_tree(data_dir):
    ch = {}
    for l in open(os.path.join(data_dir, 'conventional_part_of.txt'), encoding='utf-8').read().splitlines()[1:]:
        p = [x.strip('"') for x in l.split('\t')]
        if len(p) >= 4:
            ch.setdefault(p[0], []).append(p[2])
    return ch

def leaves(ch, have, root, seen=None):
    """All ids under `root` (including itself) that have an STL file."""
    seen = seen if seen is not None else set()
    if root in seen:
        return []
    seen.add(root)
    out = [root] if root in have else []
    for c in ch.get(root, []):
        out += leaves(ch, have, c, seen)
    return out

def read_stl(path):
    """Binary STL -> (vertices, faces) with duplicate vertices merged, in original mm coordinates."""
    d = open(path, 'rb').read()
    n = struct.unpack('<I', d[80:84])[0]
    rec = np.frombuffer(d, dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]), count=n, offset=84)
    tri = rec['v'].reshape(-1, 3)
    uniq, inv = np.unique(tri, axis=0, return_inverse=True)
    return uniq.astype(np.float64), inv.reshape(-1, 3)
