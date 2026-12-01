"""
Cockpit controls of the AutoGyro tandems and the Cavalon (MT-03, MTOsport, Calidus, Cavalon), from the
RotorSport UK / AutoGyro Pilot's Operating Handbooks (references in .claude/cabinas/mt03, calidus, cavalon):

  pistol_stick()  chrome tube from the floor pivot to the black pistol grip: red pre-rotator button on
                  top (thumb), black 4-way trim cone, red press-to-talk paddle in front (index finger),
                  thumb spur with a red button on the left.
  comfort_stick() Calidus / Cavalon: light-grey "Comfort" grip with a black head (trim hat, PTT lever,
                  red pre-rotator button) on a light-grey bowed shaft in a black leather gaiter.
  console_quadrant()  Cavalon: throttle (perforated blade), wheel brake with pawl and ratchet, choke and
                  cabin heat rising from an aluminium plate on top of the centre console.
  quadrant()      the three levers on one aluminium plate: THROTTLE (outermost; forward = more power),
                  WHEEL BRAKE (the tall one in the middle: pulled back to brake, a pawl on a toothed
                  segment holds it as parking brake) and CHOKE (short, inboard), each with a knurled
                  aluminium knob across; brake fluid reservoir and master cylinder under them.

Moving parts are root nodes with their origin on the pivot and an `anim` declaration (controls.anim).
Blender axes: +X forward, +Y left, +Z up. Metres.
"""
import math
from mathutils import Vector
import build_autogiro as B
import controls

MB, MATS, V = B.MB, B.MATS, B.V
THROTTLE_IDLE = 32.0     # deg aft of vertical at idle (as drawn)
THROTTLE_TRAVEL = 62.0   # deg idle -> full
BRAKE_PULL = 30.0        # deg the brake lever comes back


def ensure_materials():
    controls.ensure_materials()

    def mk(name, hexcol, **kw):
        if name not in MATS:
            B.make_mat(name, B.srgb(hexcol), **kw)
    mk('Alu_Knurl', '#B4B7BB', metal=1.0, rough=0.5)
    mk('Alu_Plate', '#A9ADB2', metal=1.0, rough=0.38)
    mk('Chrome', '#E6E8EA', metal=1.0, rough=0.08)
    mk('Grip_Black', '#111214', rough=0.55)
    mk('Reservoir', '#D9D6C8', rough=0.5)
    mk('Grip_Grey', '#A7AAAD', rough=0.45)
    mk('Gaiter_Black', '#161617', rough=0.62)


def pistol_stick(base, top, name='stick', tube_r=0.0125):
    """Returns (stick object, hand point, grip axis). `top` = top of the grip head."""
    ensure_materials()
    mb = MB(name)
    base, top = Vector(base), Vector(top)
    d = (top - base).normalized()
    fwd = (V(1, 0, 0) - d * d.x).normalized()
    lat = d.cross(fwd).normalized()                    # +Y: the pilot's left
    H = 0.150                                          # grip height
    g0 = top - d * H
    # rubber bellows over the floor pivot and the chrome tube
    boot = [(0.0, 0.0), (0.050, 0.0), (0.050, 0.010), (0.043, 0.020), (0.046, 0.030), (0.037, 0.042),
            (0.040, 0.052), (0.030, 0.064), (0.032, 0.074), (0.022, 0.086), (0.016, 0.096), (0.0, 0.098)]
    mb.lathe(boot, base, d, 'Rubber', n=20)
    mb.cyl(base, g0 + d * 0.01, tube_r, 'Chrome', n=14)
    # pistol grip: stacked ellipses; the head grows and leans forward
    prof = [   # (height, fore-aft half, lateral half, forward offset)
        (0.000, 0.017, 0.016, 0.000), (0.012, 0.020, 0.018, 0.000), (0.035, 0.0205, 0.0185, 0.001),
        (0.065, 0.0195, 0.0175, 0.003), (0.092, 0.021, 0.0185, 0.006), (0.112, 0.025, 0.021, 0.010),
        (0.130, 0.027, 0.022, 0.013), (0.143, 0.023, 0.019, 0.014), (0.150, 0.013, 0.011, 0.014),
    ]
    rings = []
    for (h, a, b, off) in prof:
        c = g0 + d * h + fwd * off
        rings.append([c + fwd * (a * math.cos(t)) + lat * (b * math.sin(t))
                      for t in (math.tau * k / 20 for k in range(20))])
    mb.loft(rings, 'Grip_Black', closed=True, cap0=True, cap1=True)
    # finger ridges on the front
    for k in range(3):
        c = g0 + d * (0.030 + k * 0.022) + fwd * 0.019
        mb.sphere(c, 0.0085, 'Grip_Black', seg=10, rings=6, scale=(0.55, 1.6, 1.0))
    head = g0 + d * H + fwd * 0.014
    # 4-way trim cone (thumb, top rear)
    tc = head - fwd * 0.012
    mb.cyl(tc - d * 0.004, tc + d * 0.004, 0.0105, 'Grip_Black', n=16)
    mb.lathe([(0.0, 0.0), (0.011, 0.0), (0.0095, 0.004), (0.003, 0.016), (0.0, 0.017)], tc + d * 0.004, d,
             'Btn_Black', n=16)
    # red press-to-talk paddle in front, under the head
    pt = g0 + d * 0.104 + fwd * 0.034
    mb.box(pt, (0.012, 0.018, 0.034), 'Btn_Red', bevel=0.004, segs=2, rot=controls.basis(fwd, lat, d))
    # thumb spur on the left with its red button
    sp = g0 + d * 0.034 + lat * 0.014
    mb.lathe([(0.0, 0.0), (0.0125, 0.0), (0.0115, 0.012), (0.005, 0.040), (0.0, 0.043)], sp, lat, 'Grip_Black', n=14)
    mb.cyl(sp + lat * 0.004 - fwd * 0.013, sp + lat * 0.004 - fwd * 0.019, 0.0048, 'Btn_Red', n=10)
    ob = mb.finish(origin=base, sharp_angle=40)
    # red pre-rotator button on the top front-left of the head: its own node, pressed while pre-rotating
    pb = MB('prerot_btn')
    pc = head + fwd * 0.011 + lat * 0.007
    pb.cyl(pc - d * 0.004, pc + d * 0.0045, 0.0062, 'Btn_Red', n=14)
    pbo = pb.finish(origin=pc, sharp_angle=40)
    controls.anim(pbo, dict(src='pre', move=tuple(-d * 0.003), parent=name))
    return ob, g0 + d * 0.062, d


def comfort_stick(base, top, name='stick', tube_r=0.011, bend=0.07, boot_r=0.075, boot_h=0.20,
                  shaft_mat='Grip_Grey', grip_mat='Grip_Grey', prerot_node=True):
    """AutoGyro "Comfort" grip (Calidus / Cavalon brochures, POH 7.9): light-grey moulded grip with a
    forward palm-rest lip at its foot, black head on top carrying the black 4-way trim hat, the black PTT
    lever under the front of the head and the pre-rotator button (red, chrome ring) on the upper left
    front; light-grey shaft that leaves a black leather gaiter on the floor and bows forward before
    curving back up into the grip. Returns (stick object, hand point, grip axis); `top` = top of the
    head. Node `prerot_btn` presses in while pre-rotating (prerot_node=False: a fixed red cap, for the
    second stick of a side-by-side)."""
    ensure_materials()
    mb = MB(name)
    base, top = Vector(base), Vector(top)
    d = (top - base).normalized()
    fwd = (V(1, 0, 0) - d * d.x).normalized()
    lat = d.cross(fwd).normalized()                    # +Y: the pilot's left
    H = 0.165                                          # grip + head height
    g0 = top - d * H
    L = (g0 - base).length
    # leather gaiter: wide, soft folds, narrowing up the shaft
    prof = [(0.0, 0.0)]
    for k in range(9):
        t = k / 8
        r = boot_r * (1 - 0.78 * t ** 0.8) + (0.006 if k % 2 else 0.0) * (1 - t)
        prof.append((r, boot_h * t))
    prof.append((0.0, boot_h))
    mb.lathe(prof, base, d, 'Gaiter_Black', n=22)
    # shaft: bows forward, then curves back up into the foot of the grip
    pts = B.catmull([base, base + d * (L * 0.40) + fwd * bend, base + d * (L * 0.78) + fwd * (bend * 0.55),
                     g0 + d * 0.012], 6)
    mb.tube(pts, tube_r, shaft_mat, n=14)
    # grip body: rounded section, slightly fuller at the palm, leaning a little forward
    gprof = [   # (height, fore-aft half, lateral half, forward offset)
        (0.000, 0.022, 0.019, 0.000), (0.020, 0.025, 0.021, 0.002), (0.050, 0.027, 0.022, 0.005),
        (0.080, 0.026, 0.021, 0.007), (0.105, 0.025, 0.020, 0.009), (0.118, 0.025, 0.020, 0.011),
    ]
    rings = []
    for (h, a, b, off) in gprof:
        c = g0 + d * h + fwd * off
        rings.append([c + fwd * (a * math.cos(t)) + lat * (b * math.sin(t))
                      for t in (math.tau * k / 20 for k in range(20))])
    mb.loft(rings, grip_mat, closed=True, cap0=True, cap1=True)
    # palm-rest lip at the foot: grey on top, black edge underneath, sticking out forward
    lip = g0 + d * 0.004 + fwd * 0.018
    mb.sphere(lip, 0.030, grip_mat, seg=16, rings=8, scale=(1.25, 0.85, 0.30),
              rot=controls.basis(fwd, lat, d).to_quaternion())
    mb.sphere(lip - d * 0.006, 0.030, 'Grip_Black', seg=16, rings=8, scale=(1.18, 0.80, 0.22),
              rot=controls.basis(fwd, lat, d).to_quaternion())
    # black head: a rounded cap leaning forward over the grip
    hc = g0 + d * 0.138 + fwd * 0.014
    mb.sphere(hc, 0.030, 'Grip_Black', seg=18, rings=10, scale=(1.05, 0.70, 0.95),
              rot=controls.basis(fwd, lat, d).to_quaternion())
    # 4-way trim hat on top, towards the rear (thumb)
    tc = hc + d * 0.024 - fwd * 0.010
    mb.cyl(tc - d * 0.003, tc + d * 0.004, 0.009, 'Grip_Black', n=14)
    mb.lathe([(0.0, 0.0), (0.0085, 0.0), (0.0075, 0.004), (0.003, 0.011), (0.0, 0.012)], tc + d * 0.004, d,
             'Btn_Black', n=14)
    # PTT lever under the front of the head (index finger)
    pt = hc - d * 0.020 + fwd * 0.030
    mb.box(pt, (0.010, 0.016, 0.026), 'Grip_Black', bevel=0.004, segs=2,
           rot=controls.basis(fwd, lat, (d - fwd * 0.3).normalized()))
    # pre-rotator button: upper left front of the head, chrome ring (on the grip) + red cap (own node)
    pc = hc + fwd * 0.016 + lat * 0.020 + d * 0.004
    nb = (lat * 0.8 + fwd * 0.6).normalized()
    mb.cyl(pc - nb * 0.004, pc + nb * 0.002, 0.0082, 'Chrome', n=16)
    if not prerot_node:
        mb.cyl(pc, pc + nb * 0.0055, 0.0060, 'Btn_Red', n=14)
        return mb.finish(origin=base, sharp_angle=40), g0 + d * 0.060, d
    ob = mb.finish(origin=base, sharp_angle=40)
    pb = MB('prerot_btn')
    pb.cyl(pc, pc + nb * 0.0055, 0.0060, 'Btn_Red', n=14)
    pbo = pb.finish(origin=pc, sharp_angle=40)
    controls.anim(pbo, dict(src='pre', move=tuple(-nb * 0.003), parent=name))
    return ob, g0 + d * 0.060, d


def quadrant(static, pivot, inboard=-1.0, throttle_len=0.118, brake_len=0.150, choke_len=0.085):
    """Lever cluster on a wall or console. `pivot`: the common pivot axis, on the plate; `inboard`: -1 if
    the levers stand to the pilot's right of the plate (left-wall quadrant: toward -Y), +1 the other way.
    Nodes `throttle` and `throttle_brake` (the wheel-brake lever). Returns (throttle knob centre for the
    hand, knob axis)."""
    ensure_materials()
    pivot = Vector(pivot)
    Yv = V(0, inboard, 0)

    def lever_dir(deg_aft):
        a = math.radians(deg_aft)
        return V(-math.sin(a), 0, math.cos(a))

    def arm(mb, y, direction, length, width=0.024):
        o = pivot + Yv * y
        tip = o + direction * length
        side = V(direction.z, 0, -direction.x)
        mb.box((o + tip) * 0.5, (width, 0.005, length + width), 'Alu_Plate', bevel=0.002, segs=1,
               rot=controls.basis(side, V(0, 1, 0), direction))
        return o, tip

    def knob(mb, tip, length=0.046, r=0.011):
        a = tip + Yv * 0.004
        b = a + Yv * length
        mb.cyl(a, b, r, 'Alu_Knurl', n=18)
        # knurling: shallow rings
        for k in range(1, 6):
            p = a + Yv * (length * k / 6)
            mb.cyl(p - Yv * 0.0012, p + Yv * 0.0012, r * 1.045, 'Alu_Knurl', n=18)
        return (a + b) * 0.5

    # mounting plate, pivot bolt, toothed segment of the parking brake
    static.box(pivot + V(0.005, 0, -0.045) - Yv * 0.004, (0.115, 0.005, 0.150), 'Alu_Plate', bevel=0.012, segs=2)
    static.cyl(pivot - Yv * 0.008, pivot + Yv * 0.040, 0.0055, 'Metal_Frame', n=12)
    static.cyl(pivot + Yv * 0.040, pivot + Yv * 0.044, 0.009, 'Metal_Frame', n=6)
    seg = []
    for k in range(9):
        a = math.radians(-70 + 80 * k / 8)
        seg.append(pivot + Yv * 0.014 + V(-math.sin(a), 0, math.cos(a)) * (0.034 if k % 2 else 0.031))
    static.tube(seg, 0.0, 'Metal_Frame', n=4, square=(0.004, 0.008, 4.0), cap=True)
    # brake fluid reservoir (translucent body, black screw cap) and master cylinder under the levers
    rz = pivot + V(0.012, 0, -0.058) + Yv * 0.030
    static.cyl(rz - V(0, 0, 0.030), rz + V(0, 0, 0.012), 0.021, 'Reservoir', n=18)
    static.cyl(rz + V(0, 0, 0.012), rz + V(0, 0, 0.030), 0.025, 'Btn_Black', n=18)
    static.cyl(pivot + V(-0.045, 0, -0.095) + Yv * 0.016, pivot + V(0.035, 0, -0.080) + Yv * 0.016, 0.011,
               'Btn_Black', n=12)

    # throttle: outermost lever (next to the plate)
    th = MB('throttle')
    td = lever_dir(THROTTLE_IDLE)
    _o, tip = arm(th, 0.004, td, throttle_len)
    grip = knob(th, tip)
    tho = th.finish(origin=pivot, sharp_angle=40)
    controls.anim(tho, dict(src='thr', axis=(0, 1, 0), angle=THROTTLE_TRAVEL))

    # wheel brake: the tall middle lever, with its pawl release
    bk = MB('throttle_brake')
    bd = lever_dir(-12.0)
    _o, btip = arm(bk, 0.016, bd, brake_len, width=0.026)
    knob(bk, btip, length=0.050)
    pw = pivot + Yv * 0.021 + bd * 0.070
    side = V(bd.z, 0, -bd.x)
    bk.box(pw + side * 0.016 + bd * 0.02, (0.008, 0.004, 0.075), 'Alu_Plate', bevel=0.002, segs=1,
           rot=controls.basis(side, V(0, 1, 0), (bd + side * 0.18).normalized()))
    bk.cyl(pw - Yv * 0.003, pw + Yv * 0.004, 0.004, 'Metal_Frame', n=8)
    bko = bk.finish(origin=pivot, sharp_angle=40)
    controls.anim(bko, dict(src='brake', axis=(0, 1, 0), angle=-BRAKE_PULL))

    # choke: short lever inboard, lying forward (off)
    cd = lever_dir(-62.0)
    co = pivot + Yv * 0.030 + V(0.0, 0, -0.012)
    ctip = co + cd * choke_len
    cs = V(cd.z, 0, -cd.x)
    static.box((co + ctip) * 0.5, (0.020, 0.005, choke_len + 0.02), 'Alu_Plate', bevel=0.002, segs=1,
               rot=controls.basis(cs, V(0, 1, 0), cd))
    a = ctip + Yv * 0.004
    static.cyl(a, a + Yv * 0.040, 0.010, 'Alu_Knurl', n=16)
    return grip, V(0, 1, 0)


def console_quadrant(static, c, length=0.40, width=0.085, throttle_x=0.0, brake_x=0.065, choke_x=0.15,
                     heat_x=-0.15):
    """Cavalon centre-console quadrant (POH 7.9 render, brochure photo 10): a brushed aluminium cover plate
    lying fore-aft on top of the console between the seats (`c` = centre of its top face), the levers
    rising from slots in it, all with knurled aluminium knobs across: from the rear (4) CABIN HEAT (short
    stub), (1) THROTTLE (a tapered blade with five round lightening holes; idle = aft, forward = power),
    (2) WHEEL BRAKE (slimmer, taller; pulled back to brake, a pawl on a toothed segment holds it as
    parking brake) and (3) CHOKE (short stub in front). Positions along the plate are offsets from `c`
    (+ forward). Nodes `throttle` and `throttle_brake`. Returns (throttle knob centre, knob axis)."""
    ensure_materials()
    c = Vector(c)
    Y = V(0, 1, 0)
    # cover plate with countersunk screws and the four slots
    static.box(c - V(0, 0, 0.003), (length, width, 0.006), 'Alu_Plate', bevel=0.002, segs=1)
    for fx in (-0.5, -0.17, 0.17, 0.5):
        for sy in (-1, 1):
            p = c + V(fx * (length - 0.024), sy * (width / 2 - 0.010), 0.0002)
            static.cyl(p, p + V(0, 0, 0.0008), 0.0032, 'Metal_Frame', n=8)
    for x, ln in ((heat_x, 0.05), (throttle_x, 0.07), (brake_x, 0.05), (choke_x, 0.045)):
        static.box(c + V(x, 0, 0.0004), (ln, 0.010, 0.0012), 'Btn_Black', bevel=0.0, segs=1)

    def lever_dir(deg_aft):
        a = math.radians(deg_aft)
        return V(-math.sin(a), 0, math.cos(a))

    def knob(mb, p, length=0.055, r=0.012, rings=5):
        a, b = p - Y * (length / 2), p + Y * (length / 2)
        mb.cyl(a, b, r, 'Alu_Knurl', n=18)
        for k in range(1, rings + 1):
            q = a + Y * (length * k / (rings + 1))
            mb.cyl(q - Y * 0.0012, q + Y * 0.0012, r * 1.045, 'Alu_Knurl', n=18)

    def blade(mb, o, d, length, w0, w1, t=0.005, holes=0):
        side = V(d.z, 0, -d.x)                          # in the lever plane, perpendicular to it
        tip = o + d * length
        for k in range(6):
            s0, s1 = k / 6, (k + 1) / 6
            w = w0 + (w1 - w0) * (s0 + s1) / 2
            mb.box(o + d * (length * (s0 + s1) / 2), (w, t, length / 6 + 0.001), 'Alu_Plate', bevel=0.0012,
                   segs=1, rot=controls.basis(side, Y, d))
        for k in range(holes):                           # lightening holes (dark discs through the blade)
            s = 0.16 + 0.68 * k / max(1, holes - 1)
            r = (w0 + (w1 - w0) * s) * 0.30
            p = o + d * (length * s)
            mb.cyl(p - Y * (t / 2 + 0.0004), p + Y * (t / 2 + 0.0004), r, 'Grip_Black', n=14)
        return tip

    # (4) cabin heat and (3) choke: short fixed stubs
    for x, h, deg in ((heat_x, 0.060, 18.0), (choke_x, 0.075, -10.0)):
        o = c + V(x, 0, 0)
        tip = o + lever_dir(deg) * h
        static.box((o + tip) * 0.5, (0.018, 0.004, h), 'Alu_Plate', bevel=0.0012, segs=1,
                   rot=controls.basis(V(lever_dir(deg).z, 0, -lever_dir(deg).x), Y, lever_dir(deg)))
        knob(static, tip, length=0.040, r=0.010, rings=3)

    # (1) throttle: the perforated blade, pivot under the plate
    piv = c + V(throttle_x, 0, -0.035)
    th = MB('throttle')
    td = lever_dir(THROTTLE_IDLE * 0.75)
    ttip = blade(th, piv, td, 0.205, 0.050, 0.028, t=0.005, holes=5)
    knob(th, ttip, length=0.060, r=0.0125)
    tho = th.finish(origin=piv, sharp_angle=40)
    controls.anim(tho, dict(src='thr', axis=(0, 1, 0), angle=THROTTLE_TRAVEL * 0.8))

    # (2) wheel brake: slim lever beside the throttle, pawl, toothed segment on the plate
    bpiv = c + V(brake_x, -0.012, -0.030)
    bk = MB('throttle_brake')
    bd = lever_dir(-6.0)
    btip = blade(bk, bpiv, bd, 0.215, 0.020, 0.016, t=0.005)
    knob(bk, btip, length=0.045, r=0.011, rings=4)
    side = V(bd.z, 0, -bd.x)
    pw = bpiv + bd * 0.085 - Y * 0.004
    bk.box(pw + side * 0.012, (0.006, 0.004, 0.06), 'Alu_Plate', bevel=0.0015, segs=1,
           rot=controls.basis(side, Y, (bd + side * 0.2).normalized()))
    bk.cyl(pw - Y * 0.003, pw + Y * 0.003, 0.0045, 'Btn_Black', n=10)
    bko = bk.finish(origin=bpiv, sharp_angle=40)
    controls.anim(bko, dict(src='brake', axis=(0, 1, 0), angle=-BRAKE_PULL))
    seg = []
    for k in range(9):
        a = math.radians(-40 + 50 * k / 8)
        seg.append(bpiv - Y * 0.006 + V(-math.sin(a), 0, math.cos(a)) * (0.050 if k % 2 else 0.046))
    static.tube(seg, 0.0, 'Metal_Frame', n=4, square=(0.004, 0.008, 4.0), cap=True)
    return ttip, Y
