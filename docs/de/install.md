<!-- Este archivo lo escribe flight-world (paginas/, npm run paginas): los cambios hechos aquí se pierden -->

<p align="center">
  <a href="../../README.de.md"><b>← Autogiro</b></a>
</p>

<p align="center">
  <a href="aircraft.md">Die Luftfahrzeuge</a> ·
  <a href="flying.md">So fliegt man</a> ·
  <a href="controls.md">Steuerung</a> ·
  <a href="world.md">Die Welt</a> ·
  <a href="weather.md">Das Wetter</a> ·
  <a href="vr.md">Virtuelle Realität</a> ·
  <a href="multiplayer.md">Mit Freunden fliegen</a> ·
  <b>Installation</b> ·
  <a href="credits.md">Credits</a>
</p>

<p align="center">
  <a href="../es/install.md"><b>Español</b></a> · <a href="../en/install.md"><b>English</b></a> · <a href="../pt/install.md"><b>Português</b></a> · <a href="../it/install.md"><b>Italiano</b></a> · <a href="../fr/install.md"><b>Français</b></a> · <b>Deutsch</b>
</p>

# Installation

[Windows](#windows) · [Mac](#mac) · [Linux](#linux) · [was du brauchst](#was-du-brauchst)

Wenn eine neue Version erscheint, sagt dir das Spiel das beim Öffnen und aktualisiert sich mit einem Klick. Was jede
Version Neues bringt, steht auf [ihrer Seite](https://github.com/Marius-Romanus/autogiro/releases).

## Windows

1. **[Lade das Installationsprogramm herunter](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Setup.exe)**
   (etwa 160 MB) und führ es aus. Es erscheint in der Sprache deines Windows.
2. Beim ersten Mal zeigt Windows vielleicht *„Der Computer wurde durch Windows geschützt“*, weil das
   Installationsprogramm nicht signiert ist: Klick auf **Weitere Informationen → Trotzdem ausführen**.
3. Es installiert sich von selbst, ohne Administratorrechte, und legt eine Verknüpfung auf deinem Desktop an.

<a name="mac"></a>

## Mac

1. **[Lade das Disk-Image herunter](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Mac.dmg)**,
   das auf Macs mit Apple-Chip (M1 oder neuer) und auf Intel-Macs läuft.
2. Öffne es und zieh **Autogiro** in den Ordner **Programme**.
3. Beim ersten Öffnen meldet der Mac, dass er nicht überprüfen kann, ob die App frei von Schadsoftware ist, weil sie
   nicht von Apple signiert ist. Schließ die Meldung (nicht in den Papierkorb legen), öffne *Systemeinstellungen →
   Datenschutz & Sicherheit*, scroll ganz nach unten und klick auf **Dennoch öffnen**. Das ist nur einmal nötig.

Meldet er stattdessen, die App sei „beschädigt“, öffne die App „Terminal“, gib
`xattr -dr com.apple.quarantine /Applications/Autogiro.app` ein und öffne sie erneut.

<a name="linux"></a>

## Linux

1. **[Lade das AppImage herunter](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.AppImage)**
   (etwa 330 MB), das auf jeder Distribution läuft.
2. Mach es ausführbar: *Rechtsklick → Eigenschaften → Ausführen der Datei als Programm erlauben* oder in einem
   Terminal `chmod +x Autogiro-Linux.AppImage`.
3. Doppelklick darauf. Sonst musst du nichts installieren.

Wenn dir ein Paket für deine Distribution lieber ist, gibt es auch
**[.deb](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.deb)** (Ubuntu, Debian,
Mint …) und **[.rpm](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.rpm)** (Fedora,
openSUSE …); die fragen beim Installieren und Aktualisieren nach deinem Passwort.

## Was du brauchst

- Windows 10 oder 11, ein Mac mit macOS 12 oder neuer oder ein aktuelles 64-Bit-Linux (Ubuntu 22.04, Debian 12, Fedora
  36 oder neuer).
- Eine Internetverbindung: Die Szenerie wird beim Fliegen heruntergeladen.
- Am besten eine eigene Grafikkarte. Das Spiel wählt die Qualität selbst; du kannst sie unter *Einstellungen → Grafik →
  Qualität* ändern. Unter Windows nutzt es immer die starke Grafikkarte des Laptops.

`F11` schaltet den Vollbildmodus ein (am Mac der grüne Knopf des Fensters).

Das Spiel erscheint in der Sprache deines Computers: Deutsch, Spanisch, Englisch, Portugiesisch, Italienisch oder
Französisch. Umstellen kannst du sie in der Auswahlliste oben rechts im Menü.

## Wenn du mehrere Spiele hast

[Autogiro](https://github.com/Marius-Romanus/autogiro/blob/main/README.de.md), [Planeador](https://github.com/Marius-Romanus/planeador/blob/main/README.de.md) und
[Ultraligero](https://github.com/Marius-Romanus/ultraligero/blob/main/README.de.md) sind eigene Programme: Jedes wird für sich installiert und
aktualisiert. Hast du mehr als eines auf dem Computer, finden sie sich von selbst (unter Linux, nachdem du jedes einmal
geöffnet hast), und egal, welches du startest, du wählst aus, welches du spielen willst.

Um später zu wechseln, klick oben links im Menü auf den Namen des Spiels. Das gewählte Spiel übernimmt deine Sprache, deine
Steuerung und deine allgemeinen Einstellungen. Von dort kommst du auch zum Download der Spiele, die dir noch fehlen.
