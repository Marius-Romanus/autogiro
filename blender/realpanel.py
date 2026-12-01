"""
REAL instrument panels: the panel of each aircraft as it is in the real cockpit (outline traced on a
photo, every instrument in its place), instead of the generic arch + 6 gauges of panel.py.

    import realpanel as RP
    RP.build(ctrl, p0, tilt, outline=[(u, v), ...], slots=[...], items=[...], style={'finish': 'black'},
             eye=eye)

The panel is a flat plate: origin p0 (Blender coords), u to the pilot's RIGHT, v UP along the plate, n
toward the pilot; `tilt` = how far the top leans forward (deg), `yaw` = rotation about the vertical for a
side console. Everything below is in METRES in that (u, v) frame.

outline   closed polygon (u, v), any winding; helpers: rounded_rect(), arch(), mirror(), chaikin().
slots     the LIVE instruments, drawn by the sim (src/core/aircraft/panel/instruments.ts) one per slot:
            dict(k=<kind>, u=, v=, d=<dial diameter>)            round
            dict(k=<kind>, u=, v=, w=, h=)                       rectangular
          kinds and their options (all optional):
            asi      airspeed. unit 'km/h' | 'kt' | 'mph', max, step, minor, arcs [[a, b, 'g'|'y'|'r'|'w']],
                     red (never-exceed line), from/to (deg clockwise from 12 o'clock; default 0..320)
            alt      3-pointer altimeter in feet (unit 'm' for a metric one)
            vsi      vertical speed, +-2000 ft/min (unit 'm/s', max)
            rotor    rotor rpm (scale and arcs come from the aircraft; max, arcs, title)
            engine   engine rpm (scale from the aircraft's engine; title)
            rpm2     combined rotor + engine tachometer (two pointers)
            compass  panel compass (moving card)        dg   directional gyro       att  attitude indicator
            cht oilt oilp fuelp egt volt amp map water press(pneumatic, bar) trimg gmeter
                     small engine gauges; override with min, max, major, minor, unit, title, arcs,
                     lines [[value, colour]], from/to, src (a PanelData field), mul and off (the reading
                     is value * mul + off: other units, or an engine that runs at other temperatures)
            gauge    blank small gauge: give src, min, max, major, minor, unit, title
            fuel     fuel level 0-1/2-1
            rlcd     round LCD / colour-display instrument (MGL Velocity or Blaze, Kanardia...): big digits,
                     title, unit and an arc. src (asi -> 'ias', 'alt', 'rotor', 'engine', 'vs', 'oilT',
                     'oilP', 'cht', 'egt', 'volts', 'fuelL', 'fuelPct', 'map', 'gs', 'hdg'...), title, unit,
                     dec, min, max, arcs, mul (unit factor); src2 + title2 + dec2 = a second, smaller number
                     (rotor + engine rpm in one instrument); bg / ink for a monochrome LCD
            blank    blanking plug / instrument that is not simulated: black disc, optional title
            slip     slip ball (w, h)
            efis     flight display: horizon, speed/altitude tapes, heading, ball (w, h; tapes=False)
            ems      engine display: engine + rotor rpm arcs, oil, CHT, EGT, fuel, volts
            mfd      split display: flight + engine (nav=True adds a navigation page; split=0..1)
            nav      navigation page (heading-up rose, GS, track, altitude, wind)
            com      radio (default 61 x 61 mm face; w, h; freq, stby, brand, knobs)
            xpdr     transponder (code)
            lcd      LCD data box: rows [[label, src, unit, decimals], ...], title, bg, ink
            hobbs    hour meter
            lamp     one warning light: id, color 'r'|'a'|'y'|'g'|'b'|'w'; round with d, or w x h with text
            ann      annunciator row/grid: lamps [[text, id, color], ...], cols
            ledbar   position LEDs (trim): src 'trim', n, color; vertical when h > w
            device   static box with a title and painted knobs (intercom, ELT remote): title, knobs
          screens accept margin (bezel, fraction of the short side), chin (fraction of the height kept
          for buttons under the screen), buttons (count), brand.
          all slots: bezel 'ring' (default) | 'flat' | 'none', screws False, lift (m above the face).
          round dials: face 'white', faceColor '#rrggbb' (any dial colour), needle 'o' (orange, VDO) |
          'r' | 'y' | 'w', brand (small print at the bottom of the dial).
          lamp ids: gen oilp fuel (low fuel) fuel75 fuel50 fuel25 (level above that fraction) trim0 prerot
            rbrake flight brake lowrotor engine pump lights cht tx rx on
            gearup geardown gearmove
items     things modelled here and labelled by the sim (src/core/aircraft/PanelFace.ts):
            dict(type='toggle', id=, u=, v=, label='MASTER', led='g')   lever switch; ids with a function:
                 master avionics pump1 pump2 light strobe nav land acl (follow the lights),
                 rbrake (rotor brake), flight (AutoGyro pneumatic selector: up FLIGHT / down BRAKE),
                 ign1 ign2 (follow the engine). on=True/False pins any other switch. lp 't'|'b'|'l'|'r'.
                 shape='rocker' draws a rocker switch instead of a lever; guard='r' adds a red flip
                 guard over the lever. size = label letter height.
            dict(type='rotary', id=, u=, v=, d=0.036, a0=, a1=, label=)   rotary selector: pointer angle
                 (deg clockwise from 12 o'clock) when OFF (a0) and ON (a1); same ids as the toggles
            dict(type='key', u=, v=, labels=['Off', 'On', 'Start'], angles=[-35, 10, 60])   key switch with
                 its printed positions (first = off, last but one = on, last = start; deg clockwise from
                 12 o'clock). Without labels: OFF L R BOTH START.
            dict(type='btn', u=, v=, d=0.012, color='r'|'g'|'k'|'y'|'w', label=)   push button
            dict(type='knob', u=, v=, d=0.02, label=)                  rotary knob
            dict(type='usb', u=, v=)                                   twin USB socket
            dict(type='label', text='AutoGyro', u=, v=, size=0.006, color=, rot=)   placard / logo
            dict(type='frame', u=, v=, w=, h=, r=)                     thin printed frame round a group
style     {'finish': 'carbon' | 'black' | 'grey' | 'alu' | 'white' | 'cream' | 'wood', 'color': '#rrggbb',
           'screws': False}
eye       the pilot's eye (Blender coords): prints how big every instrument looks from the seat and warns
          about the ones that would be hard to read in the sim (the owner's rule: replicate the real
          panel, but the instruments must ALWAYS read well; enlarge the small ones rather than copy
          their real size).

Nodes: `panel_face` (or `name`) with extras['layout'] (JSON) - the sim reads it; `sw_<id>` switches and
`key` as in panel.py. Static parts go into `static`.
"""
import json
import math
import bpy
import bmesh
from mathutils import Matrix, Vector
import build_autogiro as B
import controls
import panel as PANEL

MB, MATS, V = B.MB, B.MATS, B.V

ROUND = {'asi', 'alt', 'vsi', 'rotor', 'engine', 'rpm2', 'compass', 'dg', 'att', 'cht', 'oilt', 'oilp', 'fuelp',
         'egt', 'volt', 'amp', 'map', 'water', 'press', 'trimg', 'gmeter', 'gauge', 'fuel', 'rlcd', 'blank'}
RECT = {'slip': (0.07, 0.018), 'efis': (0.15, 0.11), 'ems': (0.12, 0.09), 'mfd': (0.25, 0.17), 'nav': (0.20, 0.13),
        'com': (0.061, 0.061), 'xpdr': (0.061, 0.061), 'lcd': (0.07, 0.045), 'hobbs': (0.05, 0.022),
        'ann': (0.12, 0.016), 'ledbar': (0.012, 0.05), 'device': (0.06, 0.03), 'lamp': (0.02, 0.012)}
PRIMARY = {'asi', 'alt', 'rotor', 'engine', 'rpm2', 'efis', 'mfd'}
# how big an instrument must look from the seat (degrees) to read well at 1080p with the cockpit
# camera's 72 deg field of view (15 px per degree)
MIN_DEG = {'primary': 5.6, 'round': 4.0}


class Frame:
    def __init__(self, p0, tilt_deg, yaw_deg=0.0):
        t = math.radians(tilt_deg)
        self.p0 = Vector(p0)
        self.tilt = tilt_deg
        self.yaw = yaw_deg
        self.U = V(0, -1, 0)
        self.Vv = V(math.sin(t), 0, math.cos(t))
        self.N = V(-math.cos(t), 0, math.sin(t))
        if yaw_deg:
            R = Matrix.Rotation(math.radians(yaw_deg), 3, 'Z')
            self.U, self.Vv, self.N = R @ self.U, R @ self.Vv, R @ self.N

    def P(self, u, v, n=0.0):
        return self.p0 + self.U * u + self.Vv * v + self.N * n

    def R(self):
        return controls.basis(self.U, self.Vv, self.N)

    def uv(self, p):
        d = Vector(p) - self.p0
        return d.dot(self.U), d.dot(self.Vv), d.dot(self.N)


# ---------------------------------------------------------------------------
# outline helpers
# ---------------------------------------------------------------------------
def rounded_rect(w, h, r=0.01, cu=0.0, cv=0.0, n=5):
    """Rounded rectangle w x h centred on (cu, cv)."""
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    pts = []
    for (sx, sy, a0) in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        ox, oy = cu + sx * (w / 2 - r), cv + sy * (h / 2 - r)
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((ox + r * math.cos(a), oy + r * math.sin(a)))
    return pts


def arch(half_w, v_bottom, v_side, v_top, exp=2.5, n=28):
    """Flat bottom at v_bottom, straight sides up to v_side, superellipse top reaching v_top at u = 0."""
    pts = [(-half_w, v_bottom), (half_w, v_bottom)]
    for k in range(n + 1):
        t = k / n
        u = half_w * math.cos(t * math.pi)
        s = abs(math.cos(t * math.pi))
        pts.append((u, v_side + (v_top - v_side) * (1 - s ** exp) ** (1 / exp)))
    return pts


def mirror(right_half):
    """Full outline from its right half: points with u >= 0 listed from the bottom centre line up to the top
    centre line (the two end points on u = 0 are not duplicated)."""
    left = [(-u, v) for (u, v) in reversed(right_half) if abs(u) > 1e-6]
    return list(right_half) + left


def chaikin(pts, rounds=2):
    """Round every corner of a closed polygon (corner cutting)."""
    for _ in range(rounds):
        out = []
        n = len(pts)
        for i in range(n):
            (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]
            out.append((0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1))
            out.append((0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1))
        pts = out
    return pts


def clip_to_hull(F, poly, targets, margin=0.012, origin=(0.0, 0.0), far=1.5):
    """Pull in the outline points that would poke through the hull: rays in the panel plane from
    `origin` (a point of the panel well inside the cabin)."""
    out = []
    o = F.P(*origin)
    moved = 0
    for (u, v) in poly:
        d = F.P(u, v) - o
        L = d.length
        if L < 1e-6:
            out.append((u, v))
            continue
        r = PANEL.ray(targets, o, d / L, far)
        if r is not None and r - margin < L:
            k = max(0.0, (r - margin) / L)
            out.append((origin[0] + (u - origin[0]) * k, origin[1] + (v - origin[1]) * k))
            moved += 1
        else:
            out.append((u, v))
    if moved:
        print('  realpanel: %d outline points pulled inside the hull' % moved)
    return out


def area(poly):
    a = 0.0
    for i in range(len(poly)):
        (x0, y0), (x1, y1) = poly[i], poly[(i + 1) % len(poly)]
        a += x0 * y1 - x1 * y0
    return a / 2


def ensure_materials():
    PANEL.ensure_materials()

    def mk(name, hexcol, **kw):
        if name not in MATS:
            B.make_mat(name, B.srgb(hexcol), **kw)
    mk('Btn_Green', '#1E8A3C', rough=0.35)
    mk('Btn_Yellow', '#D9A514', rough=0.35)
    mk('Btn_White', '#E4E4E0', rough=0.4)
    mk('Btn_Blue', '#1F5FB0', rough=0.35)


BTN = {'r': 'Btn_Red', 'k': 'Btn_Black', 'g': 'Btn_Green', 'y': 'Btn_Yellow', 'w': 'Btn_White', 'b': 'Btn_Blue'}


def slot_size(s):
    if 'd' in s:
        return s['d'], s['d']
    w, h = RECT.get(s['k'], (0.06, 0.04))
    return s.get('w', w), s.get('h', h)


# ---------------------------------------------------------------------------
# build
# ---------------------------------------------------------------------------
def build(static, p0, tilt_deg, outline, slots=(), items=(), style=None, name='panel_face', yaw=0.0,
          thickness=0.008, turbo=False, eye=None, body=True, body_mat='Panel'):
    """Returns (panel_face object, Frame, outline)."""
    ensure_materials()
    F = Frame(p0, tilt_deg, yaw)
    poly = [(float(u), float(v)) for (u, v) in outline]
    clean = [poly[0]]
    for p in poly[1:]:
        if (p[0] - clean[-1][0]) ** 2 + (p[1] - clean[-1][1]) ** 2 > 1e-8:
            clean.append(p)
    poly = clean
    if area(poly) < 0:
        poly.reverse()
    us = [p[0] for p in poly]
    vs = [p[1] for p in poly]
    A = max(abs(min(us)), abs(max(us)))
    vmin, vmax = min(vs), max(vs)
    # --- front face (node), UVs = panel coordinates
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.new('UVMap')
    verts = [bm.verts.new(F.P(u, v)) for (u, v) in poly]
    face = bm.faces.new(verts)
    face.normal_update()
    if face.normal.dot(F.N) < 0:
        face.normal_flip()
    bmesh.ops.triangulate(bm, faces=[face], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    for f in bm.faces:
        f.smooth = False
        for loop in f.loops:
            p = loop.vert.co - F.p0
            u, v = p.dot(F.U), p.dot(F.Vv)
            loop[uv_l].uv = ((u + A) / (2 * A), (v - vmin) / (vmax - vmin))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(MATS['Panel_Face'])
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.transform(Matrix.Translation(-F.p0))
    ob.location = F.p0
    # --- body: back + edge band, rounded lip on the front edge
    n = len(poly)
    if body:
        back = [F.P(u, v, -thickness) for (u, v) in poly]
        front = [F.P(u, v, -0.0004) for (u, v) in poly]
        faces = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
        static.faces(front + back, faces, body_mat, smooth=False)
        static.faces(back, [list(range(n))[::-1]], body_mat, smooth=False)
        edge = [F.P(u, v, -0.002) for (u, v) in poly]
        B.closed_tube(static, edge, 0.0028, body_mat, n=6)
    # --- items
    R = F.R()
    out_items = []
    for src in items:
        it = dict(src)
        u, v = it['u'], it['v']
        t = it['type']
        c = F.P(u, v)
        if t == 'toggle' and it.get('shape') == 'rocker':
            # rocker switch: black frame, the rocker itself is the node (tilts like a lever switch)
            static.box(c + F.N * 0.001, (0.0155, 0.022, 0.003), 'Btn_Black', bevel=0.001, segs=1, rot=R)
            sw = MB('sw_' + it['id'])
            piv = c + F.N * 0.0035
            sw.box(piv + F.N * 0.001, (0.0115, 0.018, 0.0045), BTN.get(it.get('color', 'k'), 'Btn_Black'),
                   bevel=0.0012, segs=1, rot=R)
            sw.finish(origin=piv, sharp_angle=40)
        elif t == 'toggle':
            static.cyl(c - F.N * 0.001, c + F.N * 0.0035, 0.0062, 'Metal_Frame', n=6)       # hex nut
            static.cyl(c + F.N * 0.0035, c + F.N * 0.006, 0.0038, 'Metal_Frame', n=12)     # bushing
            sw = MB('sw_' + it['id'])
            piv = c + F.N * 0.006
            tip = piv + F.N * 0.017
            sw.tube([piv - F.N * 0.002, tip], [0.0021, 0.0016], 'Metal_Frame', n=10)
            sw.sphere(tip, 0.0029, 'Metal_Frame', seg=10, rings=6)
            sw.finish(origin=piv, sharp_angle=40)
            if it.get('guard'):
                # flip guard (open, hinged above the switch)
                gm = BTN.get(it['guard'], 'Btn_Red')
                for su in (-1, 1):
                    static.box(c + F.U * (su * 0.0075) + F.Vv * 0.006 + F.N * 0.011, (0.0015, 0.020, 0.020), gm,
                               bevel=0.0005, segs=1, rot=R)
                static.box(c + F.Vv * 0.0155 + F.N * 0.011, (0.0165, 0.0015, 0.020), gm, bevel=0.0005, segs=1, rot=R)
        elif t == 'key':
            static.cyl(c - F.N * 0.001, c + F.N * 0.006, 0.0145, 'Metal_Frame', n=24)
            static.cyl(c + F.N * 0.006, c + F.N * 0.0065, 0.0105, 'Btn_Black', n=20)
            k = MB('key')
            piv = c + F.N * 0.0065
            k.box(piv + F.N * 0.006, (0.003, 0.0085, 0.012), 'Metal_Frame', bevel=0.0008, segs=1, rot=R)
            k.box(piv + F.N * 0.019, (0.0045, 0.026, 0.016), 'Btn_Black', bevel=0.002, segs=2, rot=R)
            k.finish(origin=piv, sharp_angle=40)
        elif t == 'rotary':
            # rotary selector in a chrome ring; the knob is a node the sim turns about the panel normal
            r = it.get('d', 0.036) / 2
            static.cyl(c - F.N * 0.001, c + F.N * 0.004, r, 'Chrome' if 'Chrome' in MATS else 'Metal_Frame', n=28)
            sw = MB('sw_' + it['id'])
            piv = c + F.N * 0.004
            sw.cyl(piv, piv + F.N * 0.014, r * 0.66, 'Btn_Black', n=20)
            for kk in range(10):                                  # ribs
                a_ = math.tau * kk / 10
                sw.box(piv + (F.U * math.cos(a_) + F.Vv * math.sin(a_)) * (r * 0.66) + F.N * 0.007,
                       (0.0022, 0.0022, 0.013), 'Btn_Black', bevel=0.0006, segs=1,
                       rot=controls.basis(F.U, F.Vv, F.N))
            # pointer bar across the top (drawn pointing up = 0 deg) and its white dot
            sw.box(piv + F.N * 0.0155, (r * 0.36, r * 1.5, 0.004), 'Btn_Black', bevel=0.001, segs=1, rot=R)
            sw.cyl(piv + F.Vv * (r * 0.5) + F.N * 0.0172, piv + F.Vv * (r * 0.5) + F.N * 0.0180, r * 0.12,
                   'Btn_White', n=10)
            sw.finish(origin=piv, sharp_angle=40)
        elif t == 'btn':
            r = it.get('d', 0.012) / 2
            static.cyl(c - F.N * 0.001, c + F.N * 0.003, r * 1.3, 'Metal_Frame', n=18)
            static.cyl(c + F.N * 0.003, c + F.N * 0.0065, r, BTN.get(it.get('color', 'k'), 'Btn_Black'), n=18)
        elif t == 'knob':
            r = it.get('d', 0.02) / 2
            static.cyl(c - F.N * 0.001, c + F.N * 0.003, r * 1.08, 'Btn_Black', n=20)
            static.cyl(c + F.N * 0.003, c + F.N * 0.013, r * 0.86, 'Btn_Black', n=20)
            static.box(c + F.Vv * (r * 0.5) + F.N * 0.0132, (r * 0.18, r * 0.7, 0.0006), 'Btn_White', bevel=0.0002,
                       segs=1, rot=R)
        elif t == 'usb':
            static.box(F.P(u, v, 0.002), (0.026, 0.020, 0.005), 'Btn_Black', bevel=0.002, segs=1, rot=R)
            for sv in (0.0045, -0.0045):
                static.box(F.P(u, v + sv, 0.0045), (0.012, 0.0045, 0.0012), 'Metal_Frame', bevel=0.0004, segs=1,
                           rot=R)
        elif t in ('label', 'frame'):
            pass
        else:
            print('  !! realpanel: unknown item type %r' % t)
        for k_, val in list(it.items()):
            if isinstance(val, float):
                it[k_] = round(val, 5)
        out_items.append(it)
    # --- slots: checked here, drawn by the sim
    out_slots = []
    for src in slots:
        s = dict(src)
        k = s.get('k')
        if k not in ROUND and k not in RECT:
            print('  !! realpanel: unknown instrument kind %r (slot dropped)' % k)
            continue
        if k in ROUND and 'd' not in s:
            s['d'] = 0.08 if k in PRIMARY else 0.057
        w, h = slot_size(s)
        for (du, dv) in ((-w / 2, 0), (w / 2, 0), (0, -h / 2), (0, h / 2)):
            if not PANEL.inside(poly, s['u'] + du, s['v'] + dv):
                print('  !! realpanel: %s at (%.3f, %.3f) reaches outside the panel outline' % (k, s['u'], s['v']))
                break
        for k_, val in list(s.items()):
            if isinstance(val, float):
                s[k_] = round(val, 5)
        out_slots.append(s)
    for i, a in enumerate(out_slots):
        wa, ha = slot_size(a)
        for b in out_slots[i + 1:]:
            wb, hb = slot_size(b)
            if 'd' in a and 'd' in b:
                hit = math.hypot(a['u'] - b['u'], a['v'] - b['v']) < (wa + wb) / 2 - 0.001
            else:
                hit = abs(a['u'] - b['u']) < (wa + wb) / 2 - 0.001 and abs(a['v'] - b['v']) < (ha + hb) / 2 - 0.001
            if hit:
                print('  !! realpanel: %s (%.3f, %.3f) overlaps %s (%.3f, %.3f)' % (a['k'], a['u'], a['v'], b['k'],
                                                                                 b['u'], b['v']))
    if eye is not None:
        readability(F, out_slots, Vector(eye), name)
    layout = {
        'p0': [round(x, 5) for x in F.p0], 'tilt': tilt_deg, 'A': round(A, 5), 'vmin': round(vmin, 5),
        'vmax': round(vmax, 5), 'outline': [[round(u, 4), round(v, 4)] for (u, v) in poly], 'items': out_items,
        'slots': out_slots,
    }
    if yaw:
        layout['yaw'] = yaw
    if style:
        layout['style'] = style
    if turbo:
        layout['turbo'] = True
    ob['layout'] = json.dumps(layout, separators=(',', ':'))
    print('  realpanel %s: %d outline points, %.0f x %.0f mm, %d instruments, %d items' % (
        name, len(poly), 2000 * A, 1000 * (vmax - vmin), len(out_slots), len(out_items)))
    return ob, F, poly


def readability(F, slots, eye, name='panel_face'):
    """How big each instrument looks from the pilot's eye; warns about the ones that will not read well."""
    print('  realpanel %s: size seen from the seat (deg / px at 1080p):' % name)
    for s in slots:
        w, h = slot_size(s)
        c = F.P(s['u'], s['v'])
        d = c - eye
        dist = d.length
        # foreshortening: the panel is not square to the line of sight
        cosv = abs(d.normalized().dot(F.N))
        size = min(w, h) if 'd' not in s else w
        deg = math.degrees(2 * math.atan(size / 2 / dist)) * (cosv if 'd' not in s else 1.0)
        flag = ''
        if s['k'] in PRIMARY and s['k'] in ROUND and deg < MIN_DEG['primary']:
            flag = '   <-- small for a primary instrument: enlarge it (target >= %.1f deg)' % MIN_DEG['primary']
        elif s['k'] in ROUND and deg < MIN_DEG['round']:
            flag = '   <-- small: enlarge it (target >= %.1f deg)' % MIN_DEG['round']
        elif s['k'] in ('efis', 'mfd', 'ems', 'nav') and deg < 8.0:
            flag = '   <-- small screen: enlarge it (short side >= 8 deg)'
        print('     %-8s (%+.3f, %+.3f)  %3.0f mm at %3.0f cm  %4.1f deg  %3.0f px  view %2.0f deg off normal%s' % (
            s['k'], s['u'], s['v'], size * 1000, dist * 100, deg, deg * 15, math.degrees(math.acos(min(1, cosv))),
            flag))


def leg_section(F, prefixes=('pilot_front_leg', 'pilot_front_foot'), band=0.012, step=0.02):
    """Where the pilot's legs cross the panel plane: prints, per strip of u, the highest and lowest v of
    the leg surface within `band` metres of the plate. The outline must stay clear of it (legs pass under
    the lower edge of an arch panel, either side of its stem)."""
    pts = []
    for o in bpy.data.objects:
        if o.type != 'MESH' or not any(o.name.startswith(p) for p in prefixes):
            continue
        M = o.matrix_world
        for vtx in o.data.vertices:
            u, v, n = F.uv(M @ vtx.co)
            if abs(n) < band:
                pts.append((u, v))
    if not pts:
        print('  realpanel: the legs do not reach the panel plane')
        return {}
    bins = {}
    for (u, v) in pts:
        k = round(u / step)
        lo, hi = bins.get(k, (v, v))
        bins[k] = (min(lo, v), max(hi, v))
    print('  realpanel: legs across the panel plane (u strip: v from..to, mm)')
    for k in sorted(bins):
        print('     u %+4.0f: %+5.0f .. %+5.0f' % (k * step * 1000, bins[k][0] * 1000, bins[k][1] * 1000))
    return {k * step: bins[k] for k in bins}
