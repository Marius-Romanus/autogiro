<!-- Este archivo lo escribe flight-world (paginas/, npm run paginas): los cambios hechos aquí se pierden -->

<p align="center">
  <a href="../../README.md#english"><b>← Autogiro</b></a>
</p>

<p align="center">
  <a href="aircraft.md">The aircraft</a> ·
  <a href="flying.md">How to fly</a> ·
  <b>Controls</b> ·
  <a href="world.md">The world</a> ·
  <a href="weather.md">The weather</a> ·
  <a href="vr.md">Virtual reality</a> ·
  <a href="multiplayer.md">Fly with friends</a> ·
  <a href="install.md">Install</a> ·
  <a href="credits.md">Credits</a>
</p>

<p align="center">
  <a href="../es/controls.md"><b>Español</b></a> · <b>English</b> · <a href="../pt/controls.md"><b>Português</b></a> · <a href="../it/controls.md"><b>Italiano</b></a> · <a href="../fr/controls.md"><b>Français</b></a> · <a href="../de/controls.md"><b>Deutsch</b></a>
</p>

# Controls

**Every key and button can be changed in *Menu › Controls*.** These are the defaults.

## Keyboard and mouse

| Key | Action |
|---|---|
| `W` `S` / `↑` `↓` | Stick forward / back. **It stays where you leave it**; `Home` centres it |
| `A` `D` / `←` `→` | Stick left / right |
| `Q` `E` | Pedals (rudder and nose wheel) |
| `R` `F`, `1`…`0` | Throttle |
| `Y` `H` | Trim (nose down / up) |
| `P` (hold) | Pre-rotator |
| `B` | Rotor brake |
| `Space` / `O` | Brakes / parking brake |
| `M` | Start or stop the engine |
| `F2` | Practice engine failure (the instructor closes the throttle) or, with real failures, a failure |
| `L` | Lights |
| `U` | Crop spraying (Gyro Tractor) |
| `J` | INSTO take-off (Eclipse REVO): one press at full throttle spins up the rotor, another one jumps; or hold and release |
| `T` | Landing gear: the amphibious one (amphibious floats) and the Sigilo's retractable one |
| `G` | Side flying guide (take-off, flight and landing); also the “Guide” button |
| `C` / `V` | Change camera / look back |
| Mouse (drag, wheel) | Look around, zoom |
| `K` | Mouse as stick |
| `Enter` | Chat (multiplayer) |
| `` ` `` (hold) | Talk on the radio (multiplayer, with the radio on; the key left of 1) |
| `I` / `F1` / `Esc` / `Backspace` | Instruments / help / menu / restart |
| `F8` | Virtual reality: recentre the view |
| `F4` | Flight replay (when you leave it, `Space` to keep flying) |
| In the replay | `Space` pause · `←` `→` skip 5 s · `,` `.` frame by frame · `↑` `↓` speed · `J` slow motion · `C` camera · `B` hide the bar · `Esc` exit |
| `F11` | Full screen |

## Gamepad

Left stick = cyclic stick, right stick = pedals, triggers = throttle, A = pre-rotator, B = brakes, X = radio
(hold), Y = parking brake, LB/RB = trim, View = camera, Menu = menu, D-pad = look around.

## Joystick and HOTAS

Stick on X/Y, pedals on the grip twist, throttle on the slider, the trigger brakes, button 2 is the pre-rotator
and the hat looks around.

Some joysticks have more than 32 buttons (on the WINWING URSA MINOR the trigger is button 37): the browser only
sees the first 32; the Windows desktop app reads them all.

## Changing them

In *Menu › Controls* you press the key or button (or move the axis) and it's set. Every axis can be inverted and
each connected controller is shown live: which axis moves, which button is pressed and what it does. With “Test”
on, an ELA 10 Eclipse does what you command: push the stick and it pitches down; brake and it says so.

“Set up step by step” asks for the controls one by one and works with any joystick, even when the browser doesn't
know which button is which.

## Flying assist

On by default, it does with its hands what a pilot does without thinking: it damps the pitch oscillations, levels
the wings and moderates the flare when landing. It doesn't change the physics. Turn it off in the menu to fly
100 % by hand.
