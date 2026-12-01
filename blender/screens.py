"""
Windscreens of the open-cockpit gyros (ELA 07 Cougar / Scorpion / Gyro Tractor...).

The real ones are a flat polycarbonate sheet bent round the front of the cockpit and cut to a ROUND
arch: seen from the seat or from the front the free edge is a smooth arc, never a point (the owner's
review of 2026-12-01: "esta no acaba en pico"). The edge is bare: no rubber, no frame round it; only
the base carries a black band with its screws (ELA) or nothing at all (AutoGyro MT-03, Wallis). From
the side the arch is seen edge-on, so THERE the screen does look like a blade ending in a tip: do not
copy that into the front view.

The old screens shrank every row towards a tip, which gave a gothic arch with a visible peak from the
pilot's eye. Here the glass is a sheet (every row is the same half-ellipse rib, sliding up the
centreline) and the free edge is where the sheet is CUT: a superellipse through the two sill feet and
the top of the centreline.
"""
import math


def rib(P, base_c, tip, sill, hw, v, p=2.3, nu=28, bulge=0.03, taper=0.0, lean=0.0, grow=0.0):
    """One row of the sheet at height fraction v (0 = base rim, 1 = top of the arch): nu + 1 points
    from the right-hand (y < 0) free edge over the centreline to the left one. grow: metres added
    outwards (for a band or a seal lying on the glass)."""
    dx, dz = tip[0] - base_c[0], tip[1] - base_c[1]          # the sheet slides along the centreline
    g = max(0.0, 1.0 - v ** p) ** (1.0 / p) if v < 1.0 else 0.0
    th_e = math.asin(min(1.0, g)) if v < 1.0 else 0.001 / max(hw, 1e-6)
    w = hw * (1.0 - taper * v)
    sx, sz = sill[0] + dx * v - lean * math.sin(math.pi * v), sill[1] + dz * v
    cx, cz = base_c[0] + dx * v, base_c[1] + dz * v
    row = []
    for i in range(nu + 1):
        th = th_e * (-1 + 2 * i / nu)
        c, s = math.cos(th), math.sin(th)
        x = sx + (cx - sx) * c + bulge * math.sin(math.pi * v) * c + grow * c
        z = sz + (cz - sz) * c
        row.append(P(x, z, (w + grow) * s))
    return row


def arch_rows(P, base_c, tip, sill, hw, p=2.3, nu=28, nv=18, bulge=0.03, taper=0.0, lean=0.0):
    """Grid of points of a bent-sheet windscreen with a round-arch free edge.

    P(X, Z, y) -> point (the aircraft's Ref); base_c = (X, Z) foot of the screen on the centreline;
    tip = (X, Z) top of the arch on the centreline; sill = (X, Z) foot of the free edge, at y = +-hw.
    p: superellipse exponent of the arch (2 = ellipse, 2.6-3 = broad, squarer shoulders); taper:
    fraction by which the sheet narrows towards the top; lean: metres by which the free edge is pulled
    aft at mid height (side view); bulge: forward bow of the centreline profile.

    Returns rows[j][i], i = 0..nu across the sheet (right foot, centreline, left foot), j = 0 (base
    rim) .. nv (the FREE EDGE: the arch itself, one smooth polyline from foot to foot). The grid runs in
    columns up the sheet, so it has no pole at the top of the arch (a fan of slivers there showed as a
    dark tick against the sky from the seat); the two columns at the feet have no height.
    """
    dx, dz = tip[0] - base_c[0], tip[1] - base_c[1]          # the sheet slides along the centreline
    cols = []
    for i in range(nu + 1):
        th = 0.5 * math.pi * (-1 + 2 * i / nu)
        c, s = math.cos(th), math.sin(th)
        v_top = max(0.0, 1.0 - abs(s) ** p) ** (1.0 / p)      # where the arch cuts this column
        col = []
        for j in range(nv + 1):
            v = v_top * j / nv
            w = hw * (1.0 - taper * v)
            sx, sz = sill[0] + dx * v - lean * math.sin(math.pi * v), sill[1] + dz * v
            cx, cz = base_c[0] + dx * v, base_c[1] + dz * v
            x = sx + (cx - sx) * c + bulge * math.sin(math.pi * v) * c
            col.append(P(x, sz + (cz - sz) * c, w * s))
        cols.append(col)
    return [[cols[i][j] for i in range(nu + 1)] for j in range(nv + 1)]


def sheet_screen(name, P, base_c, tip, sill, hw, p=2.3, nu=28, nv=18, bulge=0.03, taper=0.0, lean=0.0,
                 thick=0.005, mat='Glass'):
    """The glass of arch_rows() as an object (5 mm sheet, outer face on the rows). Returns (ob, rows)."""
    import bmesh
    import build_autogiro as B
    rows = arch_rows(P, base_c, tip, sill, hw, p=p, nu=nu, nv=nv, bulge=bulge, taper=taper, lean=lean)
    mb = B.MB(name)
    W = nu + 1
    faces = [[j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i] for j in range(nv) for i in range(nu)]
    mb.faces([q for r in rows for q in r], faces, mat)
    bm = mb.bm
    bm.normal_update()
    if sum(f.normal.x * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    ob = mb.finish(sharp_angle=80, recalc=False)
    sol = ob.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = thick
    sol.offset = -1
    B.apply_mods(ob)
    return ob, rows


def fus_half_width(fus, x, z):
    """Half-width of a build_ela.Fuselage envelope at model (x, z): where the foot of a screen sits."""
    h = fus.half(fus.params(x))
    if fus.chine_sharp:
        h = h[0] + h[1][1:]
    best = 0.0
    for (a, b), (c, d) in zip(h, h[1:]):
        if (b - z) * (d - z) <= 0 and b != d:
            best = max(best, a + (c - a) * (z - b) / (d - b))
    return best


def base_band(mb, P, base_c, tip, sill, hw, width, p=2.3, nu=28, bulge=0.03, taper=0.0, lean=0.0,
              mat='Paint_Dark', screws=0.09, screw_mat='Metal_Frame', thick=0.009):
    """Black band along the foot of the screen (the real ELA screens are screwed to the pod through a
    black strip 5-6 cm wide that follows the cockpit rim from one sill over the deck to the other).
    mb: a build_autogiro.MB to add it to; width in metres, measured up the centreline."""
    dx, dz = tip[0] - base_c[0], tip[1] - base_c[1]
    vb = width / math.hypot(dx, dz)
    kw = dict(p=p, nu=nu, bulge=bulge, taper=taper, lean=lean)
    outer = [rib(P, base_c, tip, sill, hw, vb * k / 3, grow=0.002, **kw) for k in range(4)]
    inner = [rib(P, base_c, tip, sill, hw, vb * k / 3, grow=0.002 - thick, **kw) for k in range(4)]
    W = nu + 1
    for rows, flip in ((outer, False), (inner, True)):
        coords = [q for r in rows for q in r]
        faces = []
        for j in range(3):
            for i in range(nu):
                a = j * W + i
                f = [a, a + 1, a + W + 1, a + W]
                faces.append(f[::-1] if flip else f)
        mb.faces(coords, faces, mat)
    # close the upper lip so the band reads as a solid strip from the seat too
    lip = outer[3] + inner[3]
    mb.faces(lip, [[i, i + 1, W + i + 1, W + i] for i in range(nu)], mat)
    if screws:
        mid = rib(P, base_c, tip, sill, hw, vb * 0.5, grow=0.003, **kw)
        d = 0.0
        last = None
        for q in mid:
            if last is not None:
                d += (q - last).length
            if last is None or d >= screws:
                if last is not None:
                    mb.sphere(q, 0.0038, screw_mat, seg=6, rings=3)
                    d = 0.0
            last = q
    return vb


def half_disc(u, k=2.0):
    """Height fraction of a D-shaped screen at u = -1..1 across it (1 in the middle, 0 at the feet)."""
    return max(0.0, 1.0 - abs(u) ** k) ** (1.0 / k)
