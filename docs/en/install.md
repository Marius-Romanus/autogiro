<!-- Este archivo lo escribe flight-world (paginas/, npm run paginas): los cambios hechos aquí se pierden -->

<p align="center">
  <a href="../../README.md#english"><b>← Autogiro</b></a>
</p>

<p align="center">
  <a href="aircraft.md">The aircraft</a> ·
  <a href="flying.md">How to fly</a> ·
  <a href="controls.md">Controls</a> ·
  <a href="world.md">The world</a> ·
  <a href="weather.md">The weather</a> ·
  <a href="vr.md">Virtual reality</a> ·
  <a href="multiplayer.md">Fly with friends</a> ·
  <b>Install</b> ·
  <a href="credits.md">Credits</a>
</p>

<p align="center">
  <a href="../es/install.md"><b>Español</b></a> · <b>English</b> · <a href="../pt/install.md"><b>Português</b></a> · <a href="../it/install.md"><b>Italiano</b></a> · <a href="../fr/install.md"><b>Français</b></a> · <a href="../de/install.md"><b>Deutsch</b></a>
</p>

# Install

[Windows](#windows) · [Mac](#mac) · [Linux](#linux) · [what you need](#what-you-need)

When a new version comes out, the game tells you when you open it and updates with one click. What's new in each
one is on [its page](https://github.com/Marius-Romanus/autogiro/releases).

## Windows

1. **[Download the installer](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Setup.exe)**
   (about 160 MB) and run it. It shows up in your Windows language.
2. The first time, Windows may show *“Windows protected your PC”* because the installer isn't signed: click **More
   info → Run anyway**.
3. It installs by itself, without administrator rights, and adds a shortcut to your desktop.

<a name="mac"></a>

## Mac

1. **[Download the disk image](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Mac.dmg)**,
   which works on Macs with Apple silicon (M1 or later) and on Intel Macs.
2. Open it and drag **Autogiro** to the **Applications** folder.
3. The first time you open it, the Mac says it can't verify that it is free of malware, because the app isn't
   signed by Apple. Close the message (don't move it to the Trash), go to *System Settings → Privacy & Security*,
   scroll to the bottom and click **Open Anyway**. You only need to do this once.

If it says the app “is damaged” instead, open the Terminal app, type
`xattr -dr com.apple.quarantine /Applications/Autogiro.app` and open it again.

<a name="linux"></a>

## Linux

1. **[Download the AppImage](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.AppImage)**
   (about 330 MB), which works on any distribution.
2. Make it executable: *right click → Properties → Allow executing as program*, or in a terminal
   `chmod +x Autogiro-Linux.AppImage`.
3. Double-click it. Nothing else to install.

If you'd rather use a package for your distribution, there are also
**[.deb](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.deb)** (Ubuntu, Debian,
Mint…) and **[.rpm](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.rpm)**
(Fedora, openSUSE…) packages; those ask for your password when installing and updating.

## What you need

- Windows 10 or 11, a Mac with macOS 12 or newer or a recent 64-bit Linux (Ubuntu 22.04, Debian 12, Fedora 36 or
  newer).
- An Internet connection: the scenery is downloaded as you fly.
- Ideally, a dedicated graphics card. The game picks the quality by itself; you can change it in *Settings →
  Graphics → Quality*. On Windows it always uses the laptop's powerful GPU.

`F11` toggles full screen (on a Mac, the green button of the window).

The game comes up in your computer's language: English, Spanish, Portuguese, Italian, French or German. You can
change it in the drop-down at the top right of the menu.

## If you have more than one game

[Autogiro](https://github.com/Marius-Romanus/autogiro#english), [Planeador](https://github.com/Marius-Romanus/planeador#english) and [Ultraligero](https://github.com/Marius-Romanus/ultraligero#english) are separate
programs: each one installs and updates on its own. If you have more than one on your computer, they find each other (on
Linux, once you have opened each of them) and whichever you start lets you choose which one to play.

To switch later, click the game's name at the top left of the menu. The game you choose takes your language, your controls
and your general settings with it. From there you can also get to the download page of the ones you don't have.
