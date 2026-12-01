"""
Cockpit controls of the ELA Aviacion gyros (ELA 07 Cougar / 07S Scorpion, ELA 10 Eclipse, Gyro Tractor),
from the ELA 07/07S Pilot Operator's Handbook V07-04 and the factory photos (.claude/cabinas/ela07, ela10):

  pistol_stick()       grey tube (black on the carbon cockpits) from the floor pivot to the black moulded
                       joystick grip: bulbous lower pod with a small red button, grip with finger ridges in
                       front and a knurled (diamond) palm panel behind, short stalk on top with a knurled
                       black trim cap, red triangular press-to-talk tab under the head (index finger), red
                       round button mid-height on the front. prerot_button=True adds the red round
                       pre-rotator button at the top front-left (ELA 07S / 10 / Gyro Tractor: "push and hold
                       the pre-rotator button on the control stick with your thumb"); its own node
                       `prerot_btn`, pressed while pre-rotating.
  throttle_assembly()  the left-wall cluster: black bracket on the wall, brake master cylinder with its
                       transparent yellow-fluid reservoir and ribbed black cap, THROTTLE (flat arm, knurled
                       grip pointing inboard; forward = more power), the WHEEL BRAKE lever hinged ON the
                       throttle arm, splayed forward of it and squeezed back toward it (it travels with the
                       throttle), its parking-brake latch on the throttle arm; optionally the PRE-ROTATOR
                       lever (prerot=True; ELA 07 with the lever: spring-returned forward, pulled back to
                       engage, a friction clutch) beside the throttle on the same bracket, and the small
                       roll-trim lever under the bracket (POH photo "Throttle, brake and roll trim").

Moving parts are root nodes with their origin on the pivot and an `anim` declaration (controls.anim).
Blender axes: +X forward, +Y left, +Z up. Metres.
"""
import math
from mathutils import Vector
import build_autogiro as B
import controls

MB, MATS, V = B.MB, B.MATS, B.V
THROTTLE_IDLE = 30.0     # deg aft of vertical at idle (as drawn)
THROTTLE_TRAVEL = 50.0   # deg idle -> full
BRAKE_SPLAY = 38.0       # deg the brake lever stands forward of the throttle (released)
BRAKE_PULL = 22.0        # deg it comes back toward the throttle grip when squeezed
PREROT_REST = 8.0        # deg aft of vertical: the pre-rotator lever at rest (spring-returned forward)
PREROT_PULL = 30.0       # deg it is pulled back to engage


def ensure_materials():
    controls.ensure_materials()

    def mk(name, hexcol, **kw):
        if name not in MATS:
            B.make_mat(name, B.srgb(hexcol), **kw)
    mk('Alu_Knurl', '#B4B7BB', metal=1.0, rough=0.5)
    mk('Alu_Plate', '#A9ADB2', metal=1.0, rough=0.38)
    mk('Chrome', '#E6E8EA', metal=1.0, rough=0.08)
    mk('Grip_Black', '#111214', rough=0.55)
    mk('Grip_Knurl', '#45474B', rough=0.92)
    mk('Stick_Grey', '#B9BCBF', metal=0.4, rough=0.42)
    mk('Brake_Fluid', '#D9C43A', rough=0.25)
    mk('Bracket_Black', '#151618', metal=0.3, rough=0.5)


# ---------------------------------------------------------------------------
# Stick
# ---------------------------------------------------------------------------
def pistol_stick(base, top, name='stick', prerot_button=False, tube_r=0.0125, tube_mat='Stick_Grey'):
    """Stick from its floor pivot `base` to the top of the trim cap `top`. Returns (stick object, hand point,
    grip axis) for pilot.build_pilot."""
    ensure_materials()
    mb = MB(name)
    base, top = Vector(base), Vector(top)
    d = (top - base).normalized()
    fwd = (V(1, 0, 0) - d * d.x).normalized()
    lat = d.cross(fwd).normalized()                    # +Y: the pilot's left
    H = 0.172                                          # lower pod + grip + trim cap
    g0 = top - d * H
    # rubber bellows over the floor pivot and the tube
    boot = [(0.0, 0.0), (0.050, 0.0), (0.050, 0.010), (0.043, 0.020), (0.046, 0.030), (0.037, 0.042),
            (0.040, 0.052), (0.030, 0.064), (0.032, 0.074), (0.022, 0.086), (0.016, 0.096), (0.0, 0.098)]
    mb.lathe(boot, base, d, 'Rubber', n=20)
    mb.cyl(base, g0 + d * 0.012, tube_r, tube_mat, n=14)
    # moulded grip: (height, fore-aft half, lateral half, forward offset). Lower pod, waist, grip leaning a
    # little forward, head bulging forward under the top.
    prof = [
        (0.000, 0.016, 0.016, 0.000), (0.006, 0.025, 0.023, 0.002), (0.020, 0.028, 0.025, 0.004),
        (0.032, 0.025, 0.023, 0.004), (0.040, 0.019, 0.018, 0.004), (0.050, 0.019, 0.0175, 0.005),
        (0.080, 0.0205, 0.0185, 0.008), (0.108, 0.022, 0.019, 0.012), (0.128, 0.027, 0.0205, 0.018),
        (0.143, 0.028, 0.020, 0.021), (0.153, 0.022, 0.017, 0.019), (0.159, 0.012, 0.011, 0.016),
    ]

    def at(h):
        for (h0, a0, b0, o0), (h1, a1, b1, o1) in zip(prof, prof[1:]):
            if h0 <= h <= h1:
                t = (h - h0) / (h1 - h0)
                return a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, o0 + (o1 - o0) * t
        return prof[-1][1:]

    def ring_pt(h, t, grow=0.0):
        a, b, off = at(h)
        return g0 + d * h + fwd * (off + (a + grow) * math.cos(t)) + lat * ((b + grow) * math.sin(t))
    rings = [[ring_pt(h, math.tau * k / 24) for k in range(24)] for (h, _a, _b, _o) in prof]
    mb.loft(rings, 'Grip_Black', closed=True, cap0=True, cap1=True)

    def surf(h, side):
        """Point on the grip surface at height h: side = +1 front, -1 back."""
        return ring_pt(h, 0.0 if side > 0 else math.pi)
    # finger ridges on the front
    for k in range(3):
        mb.sphere(surf(0.062 + k * 0.018, 1) - fwd * 0.004, 0.0075, 'Grip_Black', seg=10, rings=6,
                  scale=(0.55, 1.7, 1.0))
    # knurled (diamond) rubber palm panel round the back, from the waist up to under the head
    hs = [0.050 + 0.072 * j / 8 for j in range(9)]
    ts = [math.radians(112 + 136 * i / 12) for i in range(13)]
    strip = [[ring_pt(h, t, 0.0012) for t in ts] for h in hs]
    mb.loft(strip, 'Grip_Knurl', closed=False, flip=True)
    # knurl: fine diagonal ribs both ways over the panel
    for j in range(len(hs) - 1):
        for i in range(len(ts) - 1):
            for (p0_, p1_) in ((strip[j][i], strip[j + 1][i + 1]), (strip[j][i + 1], strip[j + 1][i])):
                mb.cyl(p0_, p1_, 0.0007, 'Grip_Knurl', n=4)
    # top: short stalk with the knurled black trim cap (thumb)
    tc = g0 + d * 0.158 + fwd * 0.012
    mb.cyl(tc - d * 0.003, tc + d * 0.007, 0.0055, 'Grip_Black', n=12)
    cap0 = tc + d * 0.006
    mb.cyl(cap0, cap0 + d * 0.006, 0.0105, 'Grip_Black', n=18)
    for k in range(10):
        a_ = math.tau * k / 10
        mb.box(cap0 + d * 0.003 + (fwd * math.cos(a_) + lat * math.sin(a_)) * 0.0105, (0.0018, 0.0018, 0.0055),
               'Grip_Black', bevel=0.0004, segs=1, rot=controls.basis(fwd, lat, d))
    mb.cyl(cap0 + d * 0.006, cap0 + d * 0.0085, 0.0075, 'Grip_Black', n=14)
    # red triangular press-to-talk tab, front-left under the head (index finger)
    t0 = surf(0.126, 1) + lat * 0.008 - fwd * 0.004
    tri = [t0 + d * 0.010, t0 - d * 0.011, t0 + fwd * 0.016 - d * 0.004]
    pts = [p + lat * 0.0035 for p in tri] + [p - lat * 0.0035 for p in tri]
    mb.faces(pts, [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], 'Btn_Red', smooth=False)
    # red round button mid-height on the front face
    rb = surf(0.100, 1) - fwd * 0.002
    mb.cyl(rb, rb + fwd * 0.0045, 0.0055, 'Btn_Red', n=14)
    # small red button on the lower pod, front-left
    pd = (fwd + lat * 0.8).normalized()
    pb_ = g0 + d * 0.020 + fwd * 0.006 + pd * 0.024
    mb.cyl(pb_ - pd * 0.002, pb_ + pd * 0.004, 0.004, 'Btn_Red', n=12)
    # screw on the pod's left side
    sc = g0 + d * 0.022 + fwd * 0.004 + lat * 0.0235
    mb.cyl(sc - lat * 0.001, sc + lat * 0.0012, 0.0028, 'Metal_Frame', n=8)
    ob = mb.finish(origin=base, sharp_angle=40)
    if prerot_button:
        # red round pre-rotator button, top front-left of the head (thumb): pressed while pre-rotating
        pb = MB('prerot_btn')
        pc = g0 + d * 0.154 + fwd * 0.030 + lat * 0.008
        pdir = (d * 0.6 + fwd * 0.8).normalized()
        pb.cyl(pc - pdir * 0.003, pc + pdir * 0.004, 0.0058, 'Btn_Red', n=14)
        pbo = pb.finish(origin=pc, sharp_angle=40)
        controls.anim(pbo, dict(src='pre', move=tuple(-pdir * 0.003), parent=name))
    return ob, g0 + d * 0.092, d


# ---------------------------------------------------------------------------
# Throttle + wheel brake (+ pre-rotator lever) on the left wall
# ---------------------------------------------------------------------------
def lever_dir(deg_aft):
    a = math.radians(deg_aft)
    return V(-math.sin(a), 0, math.cos(a))


def throttle_assembly(static, pivot, inboard=-1.0, throttle_len=0.130, brake_len=0.122, prerot=True,
                      prerot_len=0.088, roll_trim=True, grip_mat='Alu_Knurl', arm_mat='Alu_Plate'):
    """`pivot`: the levers' common pivot axis on the wall bracket; `inboard`: -1 for a left-wall cluster
    (the grips point toward -Y, the pilot's right). Nodes `throttle`, `throttle_brake` (hinged on the
    throttle arm, `parent='throttle'`) and, with prerot=True, `prerot_lever`. Returns (throttle grip centre
    for the hand, grip axis)."""
    ensure_materials()
    pivot = Vector(pivot)
    Yv = V(0, inboard, 0)

    def arm(mb, o, direction, length, width=0.020, thick=0.005):
        tip = o + direction * length
        side = V(direction.z, 0, -direction.x)
        mb.box((o + tip) * 0.5, (width, thick, length + width), arm_mat, bevel=0.002, segs=1,
               rot=controls.basis(side, V(0, 1, 0), direction))
        mb.cyl(o - Yv * 0.003, o + Yv * 0.003, width * 0.5, arm_mat, n=14)          # rounded root
        return tip

    def grip(mb, tip, length, r=0.0135):
        a = tip + Yv * 0.003
        b = a + Yv * length
        mb.cyl(a, b, r, grip_mat, n=18)
        for k in range(1, 14):                                                        # knurling rings
            p = a + Yv * (length * k / 14)
            mb.cyl(p - Yv * 0.0007, p + Yv * 0.0007, r * 1.025, grip_mat, n=18)
        mb.cyl(b, b + Yv * 0.002, r * 0.75, grip_mat, n=14)                          # end chamfer
        return (a + b) * 0.5

    # black bracket on the wall, pivot bolt, master cylinder, reservoir, hose
    static.box(pivot + V(-0.005, 0, -0.030) - Yv * 0.007, (0.090, 0.006, 0.090), 'Bracket_Black', bevel=0.008,
               segs=2)
    static.cyl(pivot - Yv * 0.010, pivot + Yv * 0.034, 0.005, 'Metal_Frame', n=12)
    static.cyl(pivot + Yv * 0.034, pivot + Yv * 0.038, 0.0085, 'Metal_Frame', n=6)
    mc0, mc1 = pivot + V(-0.050, 0, -0.030) + Yv * 0.004, pivot + V(0.020, 0, -0.030) + Yv * 0.004
    static.cyl(mc0, mc1, 0.010, 'Alu_Plate', n=14)                                   # master cylinder
    static.cyl(mc1, mc1 + V(0.010, 0, 0), 0.0065, 'Metal_Frame', n=10)
    rz = pivot + V(-0.058, 0, -0.016) + Yv * 0.016                                   # reservoir
    static.cyl(rz - V(0, 0, 0.004), rz + V(0, 0, 0.030), 0.017, 'Brake_Fluid', n=18)
    static.cyl(rz + V(0, 0, 0.030), rz + V(0, 0, 0.044), 0.0205, 'Btn_Black', n=20)
    for k in range(16):                                                               # ribbed cap
        a_ = math.tau * k / 16
        static.box(rz + V(0.0205 * math.cos(a_), 0.0205 * math.sin(a_), 0.037), (0.0022, 0.0022, 0.012),
                   'Btn_Black', bevel=0.0005, segs=1)
    static.cyl(rz - V(0, 0, 0.012), rz - V(0, 0, 0.004), 0.006, 'Btn_Black', n=10)
    static.tube(B.catmull([mc0 + V(0.004, 0, -0.008), mc0 + V(0.0, 0, -0.06) - Yv * 0.004,
                           mc0 + V(0.03, 0, -0.16) - Yv * 0.006], 4), 0.0045, 'Btn_Black', n=8)

    # throttle: outer lever, knurled grip inboard
    th = MB('throttle')
    td = lever_dir(THROTTLE_IDLE)
    o = pivot + Yv * 0.004
    tip = arm(th, o, td, throttle_len)
    gp = grip(th, tip, 0.088)
    # parking-brake latch on the throttle arm: small pivoted pawl in front of the arm, with its pin
    side = V(td.z, 0, -td.x)                                                          # forward of the arm
    lp = o + td * 0.050 + side * 0.012 + Yv * 0.004
    th.box(lp + td * 0.006, (0.006, 0.003, 0.022), arm_mat, bevel=0.001, segs=1,
           rot=controls.basis(side, V(0, 1, 0), td))
    th.cyl(lp - Yv * 0.003, lp + Yv * 0.004, 0.0035, 'Metal_Frame', n=8)
    th.cyl(lp + td * 0.016 - Yv * 0.002, lp + td * 0.016 + Yv * 0.008, 0.002, 'Btn_Red', n=8)
    tho = th.finish(origin=pivot, sharp_angle=40)
    controls.anim(tho, dict(src='thr', axis=(0, 1, 0), angle=THROTTLE_TRAVEL))

    # wheel brake: hinged on the throttle arm just above the pivot, splayed forward of it
    bk = MB('throttle_brake')
    bh = o + td * 0.022 + Yv * 0.009
    bd = lever_dir(THROTTLE_IDLE - BRAKE_SPLAY)
    btip = arm(bk, bh, bd, brake_len, width=0.018)
    grip(bk, btip, 0.080)
    bk.cyl(bh - Yv * 0.006, bh + Yv * 0.004, 0.0045, 'Metal_Frame', n=10)
    bko = bk.finish(origin=bh, sharp_angle=40)
    controls.anim(bko, dict(src='brake', axis=(0, 1, 0), angle=-BRAKE_PULL, parent='throttle'))

    if prerot:
        # pre-rotator lever: same hardware, shorter, inboard of the other two on the same pivot bolt;
        # spring-returned forward, pulled back to engage the pre-rotator clutch
        pr = MB('prerot_lever')
        po = pivot + Yv * 0.024
        pdir = lever_dir(PREROT_REST)
        ptip = arm(pr, po, pdir, prerot_len, width=0.018)
        grip(pr, ptip, 0.060, r=0.0125)
        pro = pr.finish(origin=pivot, sharp_angle=40)
        controls.anim(pro, dict(src='pre', axis=(0, 1, 0), angle=-PREROT_PULL))

    if roll_trim:
        # small roll-trim lever under the bracket (static)
        ro = pivot + V(0.012, 0, -0.070) + Yv * 0.002
        rd = lever_dir(-70.0)
        rt = ro + rd * 0.045
        rs = V(rd.z, 0, -rd.x)
        static.box((ro + rt) * 0.5, (0.010, 0.004, 0.050), arm_mat, bevel=0.0015, segs=1,
                   rot=controls.basis(rs, V(0, 1, 0), rd))
        static.cyl(rt - Yv * 0.002, rt + Yv * 0.012, 0.0065, 'Btn_Black', n=12)
        static.cyl(ro - Yv * 0.004, ro + Yv * 0.004, 0.006, 'Metal_Frame', n=8)
    return gp, V(0, 1, 0)


# ---------------------------------------------------------------------------
# Rudder pedals: upright tube on a floor hinge with a T bar under the ball of the boot (POH photo)
# ---------------------------------------------------------------------------
def pedals(static, joints, floor_z, bar_len=0.11):
    """`joints`: pilot.JOINTS[name] of a pilot built with rig=True. Each pedal is a chrome tube standing on a
    floor hinge (lateral axis) with a horizontal T bar across the ball of the boot, rubber-ringed at both
    ends; a steel push-rod links the two hinges across the floor. Nodes pedal_L / pedal_R, origin on the
    hinge (the sim's built-in pedal motion)."""
    ensure_materials()
    hinges = {}
    for s in ('L', 'R'):
        ank, f, u = joints['ankle'][s], joints['foot_dir'][s], joints['foot_up'][s]
        lat = u.cross(f).normalized()
        bar = ank + f * 0.105 - V(0, 0, 0.045) - u * 0.050          # just under the sole, ball of the foot
        h = V(bar.x - 0.035, bar.y, floor_z + 0.025)
        hinges[s] = h
        mb = MB('pedal_' + s)
        mb.cyl(h, bar - (bar - h).normalized() * 0.004, 0.0085, 'Metal_Frame', n=12)            # upright
        mb.cyl(bar - lat * (bar_len * 0.5), bar + lat * (bar_len * 0.5), 0.0095, 'Metal_Frame', n=14)
        for sgn in (-1, 1):
            e = bar + lat * (sgn * bar_len * 0.5)
            for k in range(3):                                                                    # rubber rings
                p = e - lat * (sgn * (0.008 + 0.009 * k))
                mb.cyl(p - lat * 0.0025, p + lat * 0.0025, 0.0112, 'Rubber', n=14)
        mb.sphere(bar, 0.012, 'Metal_Frame', seg=12, rings=8)                                    # T joint
        mb.cyl(h + V(0, 0.022, 0), h - V(0, 0.022, 0), 0.010, 'Metal_Frame', n=12)               # hinge boss
        mb.finish(origin=h, sharp_angle=40)
        for k in (-1, 1):                                                                         # floor clevis
            p = h + V(0, k * 0.026, 0)
            static.box(V(p.x, p.y, (p.z + floor_z) * 0.5), (0.030, 0.005, p.z - floor_z + 0.024), 'Metal_Frame',
                       bevel=0.0015, segs=1)
        static.box(V(h.x, h.y, floor_z + 0.003), (0.06, 0.07, 0.006), 'Metal_Frame', bevel=0.002, segs=1)
    hl, hr = hinges['L'], hinges['R']
    static.cyl(hl + V(0.05, -0.03, -0.012), hr + V(0.05, 0.03, -0.012), 0.005, 'Metal_Frame', n=8)
    return hinges
