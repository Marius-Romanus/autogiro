<!-- Este archivo lo escribe flight-world (paginas/, npm run paginas): los cambios hechos aquí se pierden -->

<p align="center">
  <a href="../../README.md"><b>← Autogiro</b></a>
</p>

<p align="center">
  <a href="aircraft.md">Los aparatos</a> ·
  <a href="flying.md">Cómo se vuela</a> ·
  <a href="controls.md">Mandos</a> ·
  <a href="world.md">El mundo</a> ·
  <a href="weather.md">El tiempo</a> ·
  <a href="vr.md">Realidad virtual</a> ·
  <a href="multiplayer.md">Volar con amigos</a> ·
  <b>Instalar</b> ·
  <a href="credits.md">Créditos</a>
</p>

<p align="center">
  <b>Español</b> · <a href="../en/install.md"><b>English</b></a> · <a href="../pt/install.md"><b>Português</b></a> · <a href="../it/install.md"><b>Italiano</b></a> · <a href="../fr/install.md"><b>Français</b></a> · <a href="../de/install.md"><b>Deutsch</b></a>
</p>

# Instalar

[Windows](#windows) · [Mac](#mac) · [Linux](#linux) · [qué necesitas](#qué-necesitas)

Cuando salga una versión nueva, el juego te lo dirá al abrirlo y se actualizará con un clic. Las novedades de cada una
están en [su página](https://github.com/Marius-Romanus/autogiro/releases).

## Windows

1. **[Descarga el instalador](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Setup.exe)**
   (unos 160 MB) y ábrelo. Sale en el idioma de tu Windows.
2. La primera vez Windows puede avisar con *«Windows protegió su PC»* porque el instalador no está firmado: pulsa **Más
   información → Ejecutar de todas formas**.
3. Se instala solo, sin permisos de administrador, y crea el acceso directo en el escritorio.

<a name="mac"></a>

## Mac

1. **[Descarga la imagen de disco](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Mac.dmg)**,
   que vale para los Mac con chip de Apple (M1 o posterior) y para los de Intel.
2. Ábrela y arrastra **Autogiro** a la carpeta **Aplicaciones**.
3. La primera vez que lo abras, el Mac dirá que no puede comprobar que no tenga software malicioso, porque la app no
   está firmada por Apple. Cierra el aviso (sin moverla a la papelera), ve a *Ajustes del Sistema → Privacidad y
   seguridad*, baja hasta el final y pulsa **Abrir igualmente**. Solo hace falta una vez.

Si en vez de eso dice que la app «está dañada», abre la app Terminal, escribe
`xattr -dr com.apple.quarantine /Applications/Autogiro.app` y vuelve a abrirla.

<a name="linux"></a>

## Linux

1. **[Descarga el AppImage](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.AppImage)**
   (unos 330 MB), que vale para cualquier distribución.
2. Dale permiso de ejecución: *clic derecho → Propiedades → Permitir ejecutar como programa*, o en la terminal
   `chmod +x Autogiro-Linux.AppImage`.
3. Ábrelo con doble clic. No hace falta instalar nada más.

Si prefieres un paquete de tu distribución, también está en
**[.deb](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.deb)** (Ubuntu, Debian,
Mint…) y **[.rpm](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.rpm)** (Fedora,
openSUSE…); esos piden tu contraseña al instalarse y al actualizarse.

## Qué necesitas

- Windows 10 u 11, un Mac con macOS 12 o más nuevo o un Linux de 64 bits reciente (Ubuntu 22.04, Debian 12, Fedora 36 o
  más nuevos).
- Conexión a Internet: el paisaje se descarga mientras vuelas.
- Mejor con tarjeta gráfica dedicada. El juego elige la calidad solo; puedes cambiarla en *Ajustes → Gráficos →
  Calidad*. En Windows usa siempre la gráfica potente del portátil.

`F11` pone la pantalla completa (en Mac, el botón verde de la ventana).

El juego sale en el idioma de tu ordenador: español, inglés, portugués, italiano, francés o alemán. Se cambia en el
desplegable de arriba a la derecha del menú.

## Si tienes varios juegos

[Autogiro](https://github.com/Marius-Romanus/autogiro), [Planeador](https://github.com/Marius-Romanus/planeador) y [Ultraligero](https://github.com/Marius-Romanus/ultraligero) son programas aparte: cada uno se
instala y se actualiza por su cuenta. Si tienes más de uno en el ordenador, se encuentran solos (en Linux, después de
abrir cada uno una vez) y al arrancar cualquiera eliges a cuál jugar.

Para cambiar luego, pulsa el nombre del juego, arriba a la izquierda del menú. El juego que elijas se lleva tu idioma, tus
mandos y tus ajustes generales. Desde ahí también se llega a la descarga de los que te falten.
