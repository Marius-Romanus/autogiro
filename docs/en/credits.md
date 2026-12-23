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
  <a href="install.md">Install</a> ·
  <b>Credits</b>
</p>

<p align="center">
  <a href="../es/credits.md"><b>Español</b></a> · <b>English</b> · <a href="../pt/credits.md"><b>Português</b></a> · <a href="../it/credits.md"><b>Italiano</b></a> · <a href="../fr/credits.md"><b>Français</b></a> · <a href="../de/credits.md"><b>Deutsch</b></a>
</p>

# Credits

Created by **Mario** · blog and other projects at [creativecode.es](https://creativecode.es/) · if you like it,
[buy me a coffee on Ko-fi](https://ko-fi.com/mario_creativecode) ☕

## Maps and data

- **Aerial photos**: PNOA © Instituto Geográfico Nacional ([scne.es](https://www.scne.es)), IGN France, swisstopo,
  USGS, USDA, GSI Japan and the other national and regional bodies that publish them (the full list, with
  licences, is under *Credits* in the game); beyond them, Esri World Imagery.
- **Terrain**: [Mapterhorn](https://mapterhorn.com/attribution), which brings together each country's open models,
  and Copernicus DEM. Google Photorealistic 3D Tiles © Google.
- **Buildings, roof shapes, water, bridges, obstacles, cable cars, forests and the streets, tracks and harbours
  of the traffic** © OpenStreetMap contributors (ODbL), tiles by [OpenFreeMap](https://openfreemap.org) /
  OpenMapTiles. Roof shapes outside Spain and the buildings seen by satellite (Microsoft and Google) come via
  [Overture Maps](https://overturemaps.org).
- **Buildings from official registries**: © [Dirección General del Catastro](https://www.catastro.hacienda.gob.es)
  (INSPIRE data), BD TOPO® © IGN France, © swisstopo, ACT Luxembourg, © 3DBAG, ETAK Estonia, RÚIAN © ČÚZK, Stadt
  Wien, PLATEAU (Japan) and the Hong Kong Lands Department.
- **Heights**: WSF3D © DLR and GHS-BUILT-H © European Union, JRC (CC BY 4.0) · [EUBUCCO](https://eubucco.com)
  v0.2 (ODbL).
- **Land cover and forest type**: © ESA WorldCover 2021 and Copernicus Global Land Service (CC BY 4.0).
- **Power lines** © OpenStreetMap contributors (ODbL): in Spain, from the
  [Geofabrik](https://download.geofabrik.de) extracts; elsewhere, tiles by
  [Open Infrastructure Map](https://openinframap.org).
- **Bridge types** (suspension, cable-stayed, arch, truss): [Wikidata](https://www.wikidata.org) (CC0).
- **World map**: airfields from [OurAirports](https://ourairports.com/data/) (public domain), runways and place search © OpenStreetMap contributors (OpenFreeMap and
  [Nominatim](https://nominatim.openstreetmap.org)) and [GeoNames](https://www.geonames.org) (CC BY 4.0).
- **Live weather**: weather data by [Open-Meteo.com](https://open-meteo.com/)
  ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

## Radio voices

[Piper](https://huggingface.co/rhasspy/piper-voices) models, run with [ONNX Runtime Web](https://onnxruntime.ai):

- `es_ES-sharvard` (Sharvard corpus, [University of Edinburgh](https://datashare.ed.ac.uk/handle/10283/574),
  CC BY 3.0)
- `en_US-libritts_r` ([LibriTTS-R](https://www.openslr.org/141/), CC BY 4.0)
- `pt_PT-tugão` ([NabuCasa](https://github.com/NabuCasa/voice-datasets), CC0)
- `it_IT-paola` ([Paola Persico](https://huggingface.co/datasets/paolapersico1/Voice-Dataset-Italian), CC0)
- `fr_FR-mls` and `de_DE-mls` ([Multilingual LibriSpeech](https://www.openslr.org/94/), CC BY 4.0)

## Software

[3d-tiles-renderer](https://github.com/NASA-AMMOS/3DTilesRendererJS) (NASA-AMMOS),
[three-geospatial](https://github.com/takram-design-engineering/three-geospatial) (takram) for the atmosphere
and clouds, [Three.js](https://threejs.org), [Rapier](https://rapier.rs), [Tauri](https://tauri.app),
[straight-skeleton](https://github.com/StrandedKitty/straight-skeleton) (vHawk, MIT) for the roofs and
[fflate](https://github.com/101arrowz/fflate) to unpack the Catastro data.

## The aircraft

- **Cierva C.30A**: three-view drawing from *Flight* (1934) reproduced in
  [NACA Aircraft Circular 196](https://ntrs.nasa.gov/citations/19930090361), flight data from the RAE tests (ARC
  R&M 1859 and 1727) and colour scheme of the replica at the Museo del Aire in Madrid.
- **Cierva C.6bis and C.19 Mk IV**: plan view from the hangar 4 drawing of the
  [Museo del Aire](https://ejercitodelaireydelespacio.defensa.gob.es/EA/museodelaire/hangar4.html), its sheets and
  those of the museum's friends' association, *Flight* (1925 and 1931-1932) at the Internet Archive, P. W. Brooks,
  *Cierva Autogiros* (1988), the Avro 504K drawing and the
  [NACA Aircraft Circular 120](https://commons.wikimedia.org/wiki/Category:Cierva_C.19) (C.19 Mk III).
- **Wilford XOZ-1**: data sheet, photos and three-view from *Aero Digest* (February 1935 and March 1937), scanned
  at the [Internet Archive](https://archive.org/details/aerodigest3019unse).
- **BellComm C-44 MEDEVAC**: DAeC type data sheet (Xenon IV CA-22), BellComm and FlyArgo brochures, and photos
  from Wikimedia Commons and the press (defensa.com, fly-news.es).
- **Cavalon and MT-03 floats**: photos of AutoGyro's Cavalon Amphib C-FGYE and MTOamphib, and the Swedish MTOsport
  floats flight-manual supplement.
- **MT-03, Calidus, Cavalon, ELA 07 Cougar and Scorpion, ELA 10 Eclipse, EVO and REVO, ELA Gyro Tractor, J-RO,
  Niki Lightning, Sport Copter Lightning, Wallis WA-116 and Carter PAV**: traced on photos from
  [Wikimedia Commons](https://commons.wikimedia.org) and from their makers, the AutoGyro and DTA flight manuals,
  the UK CAA data sheets and, for the Carter PAV, the paper by Carter and Lewis at the 2015 European Rotorcraft
  Forum.
