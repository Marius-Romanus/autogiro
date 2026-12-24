<!-- Este archivo lo escribe flight-world (paginas/, npm run paginas): los cambios hechos aquí se pierden -->

<p align="center">
  <a href="../../README.pt.md"><b>← Autogiro</b></a>
</p>

<p align="center">
  <a href="aircraft.md">Os aparelhos</a> ·
  <a href="flying.md">Como se voa</a> ·
  <a href="controls.md">Comandos</a> ·
  <a href="world.md">O mundo</a> ·
  <a href="weather.md">O tempo</a> ·
  <a href="vr.md">Realidade virtual</a> ·
  <a href="multiplayer.md">Voar com amigos</a> ·
  <b>Instalar</b> ·
  <a href="credits.md">Créditos</a>
</p>

<p align="center">
  <a href="../es/install.md"><b>Español</b></a> · <a href="../en/install.md"><b>English</b></a> · <b>Português</b> · <a href="../it/install.md"><b>Italiano</b></a> · <a href="../fr/install.md"><b>Français</b></a> · <a href="../de/install.md"><b>Deutsch</b></a>
</p>

# Instalar

[Windows](#windows) · [Mac](#mac) · [Linux](#linux) · [do que precisas](#do-que-precisas)

Quando sair uma versão nova, o jogo avisa-te ao abri-lo e atualiza-se com um clique. As novidades de cada uma
estão na [sua página](https://github.com/Marius-Romanus/autogiro/releases).

## Windows

1. **[Descarrega o instalador](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Setup.exe)**
   (cerca de 160 MB) e executa-o. Aparece na língua do teu Windows.
2. Da primeira vez, o Windows pode mostrar *«O Windows protegeu o computador»* porque o instalador não está
   assinado: clica em **Mais informações → Executar mesmo assim**.
3. Instala-se sozinho, sem permissões de administrador, e cria um atalho no ambiente de trabalho.

<a name="mac"></a>

## Mac

1. **[Descarrega a imagem de disco](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Mac.dmg)**,
   que funciona nos Mac com chip da Apple (M1 ou posterior) e nos Mac com Intel.
2. Abre-a e arrasta o **Autogiro** para a pasta **Aplicações**.
3. Da primeira vez que o abrires, o Mac diz que não consegue verificar que não tem software malicioso, porque a
   aplicação não está assinada pela Apple. Fecha o aviso (sem a mover para o lixo), vai a *Definições do Sistema →
   Privacidade e segurança*, desce até ao fim e clica em **Abrir mesmo assim**. Só é preciso uma vez.

Se, em vez disso, disser que a aplicação «está danificada», abre a aplicação Terminal, escreve
`xattr -dr com.apple.quarantine /Applications/Autogiro.app` e volta a abri-la.

<a name="linux"></a>

## Linux

1. **[Descarrega o AppImage](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.AppImage)**
   (cerca de 330 MB), que funciona em qualquer distribuição.
2. Torna-o executável: *botão direito → Propriedades → Permitir executar o ficheiro como programa*, ou num
   terminal `chmod +x Autogiro-Linux.AppImage`.
3. Abre-o com um duplo clique. Não há mais nada a instalar.

Se preferires um pacote da tua distribuição, também há
**[.deb](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.deb)** (Ubuntu, Debian,
Mint…) e **[.rpm](https://github.com/Marius-Romanus/autogiro/releases/latest/download/Autogiro-Linux.rpm)** (Fedora,
openSUSE…); estes pedem a tua palavra-passe ao instalar e ao atualizar.

## Do que precisas

- Windows 10 ou 11, um Mac com macOS 12 ou mais recente ou um Linux de 64 bits recente (Ubuntu 22.04, Debian 12,
  Fedora 36 ou mais recente).
- Ligação à Internet: o cenário descarrega-se enquanto voas.
- De preferência, uma placa gráfica dedicada. O jogo escolhe a qualidade sozinho; podes mudá-la em *Definições →
  Gráficos → Qualidade*. No Windows usa sempre a GPU potente do portátil.

`F11` liga o ecrã inteiro (no Mac, o botão verde da janela).

O jogo aparece na língua do teu computador: português, espanhol, inglês, italiano, francês ou alemão. Muda-se na
lista no canto superior direito do menu.

## Se tiveres vários jogos

O [Autogiro](https://github.com/Marius-Romanus/autogiro/blob/main/README.pt.md), o [Planeador](https://github.com/Marius-Romanus/planeador/blob/main/README.pt.md) e o
[Ultraligero](https://github.com/Marius-Romanus/ultraligero/blob/main/README.pt.md) são programas separados: cada um instala-se e atualiza-se por si. Se
tiveres mais do que um no computador, encontram-se sozinhos (no Linux, depois de abrires cada um uma vez) e, ao arrancar
qualquer um, escolhes qual jogar.

Para mudar depois, clica no nome do jogo, no canto superior esquerdo do menu. O jogo que escolheres leva a tua língua, os
teus comandos e as tuas definições gerais. A partir daí também chegas à página para descarregar os que te faltam.
