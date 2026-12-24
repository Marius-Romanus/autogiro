<!-- Este archivo lo escribe flight-world (paginas/, npm run paginas): los cambios hechos aquí se pierden -->

<p align="center">
  <a href="../../README.it.md"><b>← Autogiro</b></a>
</p>

<p align="center">
  <a href="aircraft.md">I velivoli</a> ·
  <a href="flying.md">Come si vola</a> ·
  <a href="controls.md">Comandi</a> ·
  <a href="world.md">Il mondo</a> ·
  <a href="weather.md">Il meteo</a> ·
  <a href="vr.md">Realtà virtuale</a> ·
  <a href="multiplayer.md">Volare con gli amici</a> ·
  <b>Installazione</b> ·
  <a href="credits.md">Crediti</a>
</p>

<p align="center">
  <a href="../es/install.md"><b>Español</b></a> · <a href="../en/install.md"><b>English</b></a> · <a href="../pt/install.md"><b>Português</b></a> · <b>Italiano</b> · <a href="../fr/install.md"><b>Français</b></a> · <a href="../de/install.md"><b>Deutsch</b></a>
</p>

# Installazione

[Windows](#windows) · [Mac](#mac) · [Linux](#linux) · [cosa ti serve](#cosa-ti-serve)

Quando esce una nuova versione, il gioco te lo dice all'avvio e si aggiorna con un clic. Le novità di ognuna sono
nella [sua pagina](https://github.com/Marius-Romanus/autogiro/releases).

## Windows

1. **[Scarica il programma di installazione](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Setup.exe)**
   (circa 160 MB) ed eseguilo. Appare nella lingua del tuo Windows.
2. La prima volta Windows potrebbe mostrare *«Windows ha protetto il PC»* perché il programma di installazione non
   è firmato: fai clic su **Ulteriori informazioni → Esegui comunque**.
3. Si installa da solo, senza permessi di amministratore, e aggiunge un collegamento al desktop.

<a name="mac"></a>

## Mac

1. **[Scarica l'immagine disco](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Mac.dmg)**,
   che funziona sui Mac con chip Apple (M1 o successivo) e su quelli Intel.
2. Aprila e trascina **Autogiro** nella cartella **Applicazioni**.
3. La prima volta che lo apri, il Mac dice che non può verificare che sia privo di malware, perché l'app non è
   firmata da Apple. Chiudi l'avviso (senza spostarla nel cestino), vai in *Impostazioni di Sistema → Privacy e
   sicurezza*, scorri fino in fondo e fai clic su **Apri comunque**. Basta farlo una volta.

Se invece dice che l'app «è danneggiata», apri l'app Terminale, scrivi
`xattr -dr com.apple.quarantine /Applications/Autogiro.app` e riaprila.

<a name="linux"></a>

## Linux

1. **[Scarica l'AppImage](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.AppImage)**
   (circa 330 MB), che funziona su qualsiasi distribuzione.
2. Rendila eseguibile: *tasto destro → Proprietà → Consenti l'esecuzione del file come programma*, oppure in un
   terminale `chmod +x Autogiro-Linux.AppImage`.
3. Aprila con un doppio clic. Non serve installare nient'altro.

Se preferisci un pacchetto per la tua distribuzione, ci sono anche
**[.deb](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.deb)** (Ubuntu, Debian,
Mint…) e **[.rpm](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.rpm)**
(Fedora, openSUSE…); questi chiedono la password durante l'installazione e gli aggiornamenti.

## Cosa ti serve

- Windows 10 o 11, un Mac con macOS 12 o successivo o un Linux a 64 bit recente (Ubuntu 22.04, Debian 12, Fedora
  36 o successivi).
- Una connessione a Internet: lo scenario si scarica mentre voli.
- Meglio con una scheda grafica dedicata. Il gioco sceglie da solo la qualità; puoi cambiarla in *Impostazioni →
  Grafica → Qualità*. Su Windows usa sempre la scheda grafica potente del portatile.

`F11` attiva lo schermo intero (sul Mac, il pulsante verde della finestra).

Il gioco si apre nella lingua del tuo computer: italiano, spagnolo, inglese, portoghese, francese o tedesco. Si
cambia nel menu a tendina in alto a destra.

## Se hai più giochi

[Autogiro](https://github.com/Marius-Romanus/autogiro/blob/main/README.it.md), [Planeador](https://github.com/Marius-Romanus/planeador/blob/main/README.it.md) e
[Ultraligero](https://github.com/Marius-Romanus/ultraligero/blob/main/README.it.md) sono programmi separati: ognuno si installa e si aggiorna per conto
suo. Se ne hai più di uno sul computer, si trovano da soli (su Linux, dopo averli aperti una volta ciascuno) e all'avvio di
uno qualsiasi scegli a quale giocare.

Per cambiare in seguito, fai clic sul nome del gioco, in alto a sinistra nel menu. Il gioco che scegli porta con sé la tua
lingua, i tuoi comandi e le tue impostazioni generali. Da lì arrivi anche alla pagina per scaricare quelli che ti mancano.
