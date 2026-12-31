# 赤道 2070 · EQUATOR RUN

The game and its fictional characters, vehicles and future city are independent creative work. Names of places, institutions and buildings locate scenes. They imply no sponsorship, official status or endorsement. This is an entertainment map. It is unsuitable for navigation or weather warnings.

## Geographic data

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). OpenStreetMap is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The game uses an extract supplied by [Geofabrik](https://download.geofabrik.de/asia/malaysia-singapore-brunei.html), dated 23 December 2026. The transformed vector database is made available under the same ODbL 1.0. Changes include clipping, simplification, local metric coordinates, separation of podium passages and inferred approach heights. The database is publicly available in machine-readable form.

- [Coast, land use, paths, buildings and street features](https://github.com/SusanJay2004/equator-run/raw/main/assets/singapore.sgmap)
- [Passage data](https://github.com/SusanJay2004/equator-run/raw/main/assets/passages.sgp) and [grade profiles](https://github.com/SusanJay2004/equator-run/raw/main/assets/grades.sgg)
- [Processing tools](https://github.com/SusanJay2004/equator-run/tree/main/tools/geography), [reader](https://github.com/SusanJay2004/equator-run/blob/main/tools/sg/read.ts) and [build notes](https://github.com/SusanJay2004/equator-run/blob/main/docs/geography.md)

Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The [GLO-30 digital surface model](https://copernicus-dem-30m.s3.amazonaws.com/readme.html) was filtered, masked, adjusted along the waterfront and resampled to a local 32 m grid. The game surface is provided without warranty.

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. [ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221) and [ESA WorldCover Sentinel-1 and Sentinel-2 10m Annual Composites](https://registry.opendata.aws/esa-worldcover-vito-composites/) are used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The local 2021 land classes and Sentinel-2 RGBNIR data were cropped, resampled and reduced to quantized vegetation and colour fields on a 14 m grid. Accessed 24 December 2026. [WorldCover data access and citation](https://esa-worldcover.org/en/data-access).

The stylized globe uses the public-domain [Natural Earth 1:110m land polygons](https://www.naturalearthdata.com/downloads/110m-physical-vectors/). See the [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/).

## Singapore observation feeds

Contains information from [Rainfall across Singapore](https://data.gov.sg/datasets/d_6580738cdd7db79374ed3152159fbd69/view) and [2-hour Weather Forecast](https://data.gov.sg/datasets/d_3f9e064e25005b0e42969944ccaf2e7a/view) by NEA and MSS, accessed on 24 December 2026 from data.gov.sg, made available under the [Singapore Open Data Licence v1.0](https://data.gov.sg/open-data-licence). When enabled, the game requests fresh public observations. See the credits and weather panels for the session date and the source in use. No station or forecast response is required for offline play. Local cloud shapes, rain intensity, rainbows and lightning are artistic simulations.

## Windows edition

Equator Run uses Unreal® Engine. Unreal® is a trademark or registered trademark of Epic Games, Inc. in the United States of America and elsewhere.

Unreal® Engine, Copyright 1998 – 2026, Epic Games, Inc. All rights reserved.

The Windows package contains compiled engine components for use with this game. See [Play.txt](https://github.com/SusanJay2004/equator-run/blob/main/Native/Delivery/Play.txt) and the accompanying `NOTICES.txt` for further notices. The repository contains game code and an importer. Developers install Unreal Engine separately under [Epic’s terms](https://www.unrealengine.com/en-US/eula/unreal).

The local simulation runs with Node.js 24.24.0. Its license, contributor notices and notices for dependencies of the runtime are distributed in `Equator/Content/Runtime/LICENSE`. The three.js and Astronomy Engine notices below apply to simulation and asset preparation code.

## Type

- Noto Sans CJK SC, © 2014–2021 Adobe. [Noto CJK](https://github.com/notofonts/noto-cjk/tree/main/Sans) is provided under the SIL Open Font License 1.1. See `Equator/Content/IsleData/Type/Noto-OFL.txt`.
- Barlow Condensed, Copyright 2017 [The Barlow Project Authors](https://github.com/jpt/barlow). The SIL Open Font License 1.1 is included as `Equator/Content/IsleData/Type/Barlow-OFL.txt`.

The original fonts and license texts can also be retrieved with `Native/Forge/typefaces.py`. The pinned file hashes are in `Native/Forge/fonts.json`.

## Art and sound

The Singapore of 2070, vehicle designs, characters, personal effects and interiors are fictional. Some storefronts, posters, foliage, room textures and reference sheets for the four adult leads and street cast were made with OpenAI image generation tools. The game uses 3D meshes, rigs, animation, texture projections and hair made for this project. The input portraits and fitting landmarks are in `Native/Art`.

The following [Poly Haven assets](https://polyhaven.com/license) are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

- [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) and [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007)
- [Leafy Grass](https://polyhaven.com/a/leafy_grass), [Coast Sand 04](https://polyhaven.com/a/coast_sand_04) and [Tree Bark 03](https://polyhaven.com/a/tree_bark_03)
- [Wood Floor](https://polyhaven.com/a/wood_floor), [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood), [Terrazzo Tiles](https://polyhaven.com/a/terrazzo_tiles) and [Rough Linen](https://polyhaven.com/a/rough_linen)

The material import pipeline uses 4K and 2K surface maps. Textures may be processed and compressed by the engine.

The face and glove meshes use the hm08 base mesh and target data in MPFB2 by the MakeHuman team, Data Collection AB, Joel Palmius, Jonas Hauquier and contributors. The asset data is [CC0 1.0](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.ASSETS.md), as set out in [section C](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.md). The game includes processed face and hand geometry with the exterior head UVs and baked self-shadowing. No Blender plug-in code is included.

The four vehicle passenger albedos in `assets/sg/complexions.webp` use the head islands of the following CC0 textures. Only head regions are packed. The build inputs and hashes are recorded in `tools/sg/faceAtlas.mjs`.

* OnlyTheGhosts, *Young Eurasian Female*, and CallHarvey3D, *Midtoned Female*, from [MakeHuman Skins 01](https://static.makehumancommunity.org/assets/assetpacks/skins01.html).
* Margaret Toigo, *Light Skin Male Bronze* and *Light Skin Male Freckles*, from [MakeHuman Skins 02](https://static.makehumancommunity.org/assets/assetpacks/skins02.html).

The editing tools use [meshoptimizer](https://github.com/zeux/meshoptimizer) to prepare reduced meshes and precomputed passenger indices. See its MIT notice below. Solar positions also use [NOAA approximate equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF).

Street ambience, effects and the drivers’ spoken reactions use original, non-musical audio generated with OpenAI Sound and procedural effects. The 16 reactions in `assets/sg/owners.flac` use synthetic voices. The cue table is in `src/sg/soundCues.ts`. The client streams or mixes these sounds locally. `Native/Forge/soundbank.py` converts the project’s sound sheet into the runtime bank.

## Astronomy Engine 2.1.19

Astronomy library for JavaScript (browser and Node.js).
https://github.com/cosinekitty/astronomy

MIT License

Copyright (c) 2019-2023 Don Cross <cosinekitty@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## three.js 0.180.0

The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## meshoptimizer 1.3.0

MIT License

Copyright (c) 2016-2026 Arseny Kapoulkine

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
