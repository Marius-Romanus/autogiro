<!-- Este archivo lo escribe flight-world (paginas/, npm run paginas): los cambios hechos aquí se pierden -->

<p align="center">
  <a href="../../README.fr.md"><b>← Autogiro</b></a>
</p>

<p align="center">
  <a href="aircraft.md">Les appareils</a> ·
  <a href="flying.md">Comment voler</a> ·
  <a href="controls.md">Commandes</a> ·
  <a href="world.md">Le monde</a> ·
  <a href="weather.md">La météo</a> ·
  <a href="vr.md">Réalité virtuelle</a> ·
  <a href="multiplayer.md">Voler entre amis</a> ·
  <b>Installation</b> ·
  <a href="credits.md">Crédits</a>
</p>

<p align="center">
  <a href="../es/install.md"><b>Español</b></a> · <a href="../en/install.md"><b>English</b></a> · <a href="../pt/install.md"><b>Português</b></a> · <a href="../it/install.md"><b>Italiano</b></a> · <b>Français</b> · <a href="../de/install.md"><b>Deutsch</b></a>
</p>

# Installation

[Windows](#windows) · [Mac](#mac) · [Linux](#linux) · [ce qu'il vous faut](#ce-quil-vous-faut)

Quand une nouvelle version sortira, le jeu vous le signalera à l'ouverture et se mettra à jour en un clic. Les
nouveautés de chacune sont sur [sa page](https://github.com/Marius-Romanus/autogiro/releases).

## Windows

1. **[Téléchargez l'installateur](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Setup.exe)**
   (environ 160 Mo) et lancez-le. Il s'affiche dans la langue de votre Windows.
2. La première fois, Windows peut afficher *« Windows a protégé votre ordinateur »* parce que l'installateur n'est pas
   signé : cliquez sur **Informations complémentaires → Exécuter quand même**.
3. Il s'installe tout seul, sans droits d'administrateur, et crée un raccourci sur le bureau.

<a name="mac"></a>

## Mac

1. **[Téléchargez l'image disque](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Mac.dmg)**,
   qui fonctionne sur les Mac avec puce Apple (M1 ou ultérieure) et sur les Mac Intel.
2. Ouvrez-la et faites glisser **Autogiro** dans le dossier **Applications**.
3. La première fois que vous l'ouvrez, le Mac indique qu'il ne peut pas vérifier l'absence de logiciel malveillant,
   car l'app n'est pas signée par Apple. Fermez le message (sans la placer dans la corbeille), allez dans *Réglages
   Système → Confidentialité et sécurité*, descendez tout en bas et cliquez sur **Ouvrir quand même**. Une seule fois
   suffit.

S'il indique plutôt que l'app « est endommagée », ouvrez l'app Terminal, tapez
`xattr -dr com.apple.quarantine /Applications/Autogiro.app` et rouvrez-la.

<a name="linux"></a>

## Linux

1. **[Téléchargez l'AppImage](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.AppImage)**
   (environ 330 Mo), qui fonctionne sur n'importe quelle distribution.
2. Rendez-la exécutable : *clic droit → Propriétés → Autoriser l'exécution du fichier comme un programme*, ou dans un
   terminal `chmod +x Autogiro-Linux.AppImage`.
3. Double-cliquez dessus. Rien d'autre à installer.

Si vous préférez un paquet pour votre distribution, il existe aussi en
**[.deb](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.deb)** (Ubuntu, Debian,
Mint…) et en **[.rpm](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.rpm)**
(Fedora, openSUSE…) ; ceux-ci demandent votre mot de passe à l'installation et lors des mises à jour.

## Ce qu'il vous faut

- Windows 10 ou 11, un Mac avec macOS 12 ou plus récent ou un Linux 64 bits récent (Ubuntu 22.04, Debian 12, Fedora 36
  ou plus récent).
- Une connexion Internet : le décor se télécharge pendant le vol.
- De préférence une carte graphique dédiée. Le jeu choisit la qualité tout seul ; vous pouvez la changer dans
  *Réglages → Graphismes → Qualité*. Sous Windows, il utilise toujours le GPU puissant du portable.

`F11` met le plein écran (sur Mac, le bouton vert de la fenêtre).

Le jeu s'affiche dans la langue de votre ordinateur : espagnol, anglais, portugais, italien, français ou allemand. Elle
se change dans la liste déroulante en haut à droite du menu.

## Si vous avez plusieurs jeux

[Autogiro](https://github.com/Marius-Romanus/autogiro/blob/main/README.fr.md), [Planeador](https://github.com/Marius-Romanus/planeador/blob/main/README.fr.md) et
[Ultraligero](https://github.com/Marius-Romanus/ultraligero/blob/main/README.fr.md) sont des programmes distincts : chacun s'installe et se met à jour de
son côté. Si vous en avez plusieurs sur l'ordinateur, ils se trouvent tout seuls (sous Linux, après avoir ouvert chacun une
fois) et, quel que soit celui que vous lancez, vous choisissez auquel jouer.

Pour changer ensuite, cliquez sur le nom du jeu, en haut à gauche du menu. Le jeu choisi reprend votre langue, vos commandes
et vos réglages généraux. De là, vous accédez aussi au téléchargement de ceux qui vous manquent.
