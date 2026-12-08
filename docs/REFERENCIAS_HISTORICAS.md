# Robôs por engenharia reversa (item 14) — material de base

Pasta do programa: `E:\PROJETOS NERAEL\14 - EMOTION – sistema de reprodução de emoções`

Regras: só licença livre; copyleft (GPL, AGPL, LGPL, MPL) só como referência ou mantendo a mesma licença; antes de baixar, conferir vírus;
nenhum modelo de IA baixado entra no programa; o que for baixado fica nesta pasta, no E:.

## 1. Já pesquisado antes (links das pesquisas no E:)

| Link | Do que se trata | Arquivo |
|---|---|---|
| https://faculty.cc.gatech.edu/~athomaz/papers/Breazeal-ijhcs03.pdf | [Breazeal — Emotion and sociable humanoid robots (2003)]( e [página do Kismet no MIT]( / O Kismet põe o estado num espaç | TELAS_V2\PESQUISA.md |
| https://groups.csail.mit.edu/lbr/sociable/emotions.html | [Breazeal — Emotion and sociable humanoid robots (2003)]( e [página do Kismet no MIT]( / O Kismet põe o estado num espaç | TELAS_V2\PESQUISA.md |
| https://link.springer.com/doi/10.1007/s10458-009-9094-9 | [Becker-Asano & Wachsmuth — WASABI (2010)]( / Sensação corporal contínua no espaço PAD (prazer, ativação, dominância) qu | TELAS_V2\PESQUISA.md |
| https://hackaday.com/2026/07/11/to-build-more-believable-bots-simulate-the-neurochemistry/ | [Hackaday sobre o Kindalive (jul/2026)]( / Rosto simulado que deriva a emoção da subida, interação e decaimento de 8 “ne | TELAS_V2\PESQUISA.md |
| https://huggingface-proxy-6ci.pages.dev/datasets/pollen-robotics/reachy-mini-emotions-library | [Reachy Mini emotions library (Hugging Face)]( / Cada movimento é trajetória JSON (cabeça, antenas, giro) amostrada no t | TELAS_V2\PESQUISA.md |
| https://arxiv.org/pdf/2410.14337 | [Estudo de percepção de emoção em rosto humano e de robô: só os olhos bastam? (arXiv 2410.14337)]( / Mapear unidades FAC | TELAS_V2\PESQUISA.md |
| https://uhra.herts.ac.uk/id/eprint/13212/ | [Beck et al. — Towards an Affect Space for robots to display emotional body language]( / Posição da cabeça muda o reconh | TELAS_V2\PESQUISA.md |
| https://www.iris.unina.it/retrieve/f0011cca-56a8-404f-b3b0-328074a3c7aa/On_The_Emotional_Transparency_of_a_Non_Humanoid_Social_Robot.pdf | [On the Emotional Transparency of a Non-Humanoid Social Robot]( / Robô de mesa não humanoide testado com 102 pessoas: ro | TELAS_V2\PESQUISA.md |
| https://www.therobotreport.com/cozmo-ai-robot-brings-wall-e-to-life/ | [Cozmo e o trabalho dos animadores (The Robot Report)]( e [Design News sobre Anki]( / Personalidade sai da combinação ca | TELAS_V2\PESQUISA.md |
| https://www.designnews.com/testing-measurement/from-cozmo-to-vector-how-anki-designs-robots-with-emotional-intelligence | [Cozmo e o trabalho dos animadores (The Robot Report)]( e [Design News sobre Anki]( / Personalidade sai da combinação ca | TELAS_V2\PESQUISA.md |
| https://github.com/liunix61/esp32-eyes | [esp32-eyes (GitHub)]( e [TN-24 desk companion (Instructables)]( / Projetos abertos de olhos animados em OLED 128×64 no  | TELAS_V2\PESQUISA.md |
| https://www.instructables.com/TN-24-V20-Cute-Desktop-Companion-Robot | [esp32-eyes (GitHub)]( e [TN-24 desk companion (Instructables)]( / Projetos abertos de olhos animados em OLED 128×64 no  | TELAS_V2\PESQUISA.md |
| https://github.com/dorianborian/sesame-robot/ | [Sesame robot (GitHub)]( / Quadrúpede ESP32 aberto focado em expressão e movimento. / Referência para o M3 “Corpinho”. / | TELAS_V2\PESQUISA.md |
| https://www.tinytronics.nl/product_files/000263_Data_Sheet_of_MG90S_Analog_Servo_Motor.pdf | [Datasheet MG90S (Tinytronics)]( / Corrente travado 750 mA (4,8 V) a 860 mA (6 V); 100–250 mA andando. / Orçamento de co | TELAS_V2\PESQUISA.md |
| https://esp32.co.uk/?p=980010 | [PCA9685 com ESP32 (esp32.co.uk)]( / V+ é só para os servos; não alimentar servo pelo 5 V da placa; capacitor 470–1000 µ | TELAS_V2\PESQUISA.md |
| https://industrialmonitordirect.com/pt/blogs/knowledgebase/troubleshooting-serial-transfer-errors-that-stall-servo-movement | [Erros de transmissão serial que travam servo]( / CRC sozinho não basta (quadro cortado pode passar): precisa marca de f | TELAS_V2\PESQUISA.md |
| https://docs.arduino.cc/arduino-cli/configuration | [Configuração do arduino-cli (docs Arduino)]( / Pastas de dados e bibliotecas podem apontar para um local próprio; dá pa | TELAS_V2\PESQUISA.md |
| https://docs.wokwi.com/getting-started/supported-hardware | [Wokwi — hardware suportado]( / Simula ESP32/S3, servo e SSD1306; PCA9685 só como chip personalizado. Não tem 3D. / Conc | TELAS_V2\PESQUISA.md |
| https://arxiv.org/pdf/2103.04616.pdf | [Comparação MuJoCo, Gazebo, Webots, PyBullet (arXiv 2103.04616)]( / Os grandes simuladores são pesados e cada um tem seu | TELAS_V2\PESQUISA.md |
| https://npmjs.com/package/urdf-loader | [urdf-loader (npm)]( / Carrega robôs URDF em three.js e expõe as juntas por nome (`setJointValue`). / Referência para o  | TELAS_V2\PESQUISA.md |
| https://arxiv.org/html/2601.01969v1 | [Recompensas para otimizar fala de robô em local público (arXiv 2601.01969)]( / 12 dias, mais de 1.400 encontros, amostr | TELAS_V2\PESQUISA.md |
| https://link.springer.com/article/10.1007/s12369-020-00629-w | [Schneider & Kummert — preferência por bandido duelista em HRI (2021)]( / Robô social não tem base grande de usuários: c | TELAS_V2\PESQUISA.md |
| https://www.gov.br/participamaisbrasil/ts-dados-biometricos | [ANPD — Tomada de subsídios sobre dados biométricos]( / A ANPD trata biometria como dado pessoal sensível; reconheciment | TELAS_V2\PESQUISA.md |
| https://www.mattosfilho.com.br/unico/tecnologias-reconhecimento-facial-lei-lgpd/ | [Mattos Filho — reconhecimento facial e LGPD]( / Consentimento específico e destacado; risco alto em vazamento porque bi | TELAS_V2\PESQUISA.md |
| https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html | [WCAG 2.3.1 — Três flashes ou abaixo do limite (W3C)]( / Nada deve piscar mais de 3 vezes por segundo. / Limite de pisca | TELAS_V2\PESQUISA.md |
| https://github.com/kercre123/wire-pod | Vector / Cozmo + [wire-pod]( / Servidor aberto que mantém o Vector funcionando sem a nuvem / Motor de emoção fechado; an | TELAS_V2\PESQUISA.md |

## 2. Projetos no GitHub com licença livre (mais estrelas primeiro)

Triagem automática pela busca do GitHub: alguns podem não ter nada a ver com o programa; conferir antes de usar.

| Projeto | Licença | Estrelas | Última mudança | O que é | Achado pela busca |
|---|---|---|---|---|---|
| [FreeCAD/FreeCAD](https://github.com/FreeCAD/FreeCAD) | LGPL-2.1 (copyleft) | 35.547 | 2026-11-17 | Official source code of FreeCAD, a free and opensource multiplatform 3D parametric modeler. | opencascade |
| [openMVG/openMVG](https://github.com/openMVG/openMVG) | MPL-2.0 (copyleft) | 6.603 | 2026-11-07 | open Multiple View Geometry library. Basis for 3D computer vision and Structure from Motion. | structure from motion |
| [xiangechen/chili3d](https://github.com/xiangechen/chili3d) | AGPL-3.0 (copyleft) | 5.003 | 2026-11-02 | A browser-based 3D CAD for AI-assisted, parametric and direct modeling. | opencascade |
| [cdcseacave/openMVS](https://github.com/cdcseacave/openMVS) | AGPL-3.0 (copyleft) | 4.197 | 2026-11-17 | open Structure-fom-Motion and Multi-View Stereo reconstruction library | multi view stereo |
| [mapillary/OpenSfM](https://github.com/mapillary/OpenSfM) | BSD-2-Clause | 3.821 | 2026-11-16 | Open source Structure-from-Motion pipeline | structure from motion |
| [gumyr/build123d](https://github.com/gumyr/build123d) | Apache-2.0 | 3.743 | 2026-11-17 | A python CAD programming library | opencascade |
| [Open-Cascade-SAS/OCCT](https://github.com/Open-Cascade-SAS/OCCT) | LGPL-2.1 (copyleft) | 3.181 | 2026-11-11 | OCCT is an open-source software development platform for 3D CAD, CAM, CAE. | opencascade |
| [fougue/mayo](https://github.com/fougue/mayo) | BSD-2-Clause | 2.364 | 2026-11-07 | 3D CAD viewer and converter based on Qt + OpenCascade | opencascade |
| [dune3d/dune3d](https://github.com/dune3d/dune3d) | GPL-3.0 (copyleft) | 2.135 | 2026-10-17 | 3D CAD application | opencascade |
| [tpaviot/pythonocc-core](https://github.com/tpaviot/pythonocc-core) | LGPL-3.0 (copyleft) | 2.001 | 2026-11-17 | Python package for 3D geometry CAD/BIM/CAM | opencascade |
| [zalo/CascadeStudio](https://github.com/zalo/CascadeStudio) | MIT | 1.509 | 2026-10-19 | A Full Live-Scripted CAD Kernel in the Browser | opencascade |
| [cvg/pixel-perfect-sfm](https://github.com/cvg/pixel-perfect-sfm) | Apache-2.0 | 1.497 | 2024-07-30 | Pixel-Perfect Structure-from-Motion with Featuremetric Refinement (ICCV 2021, Best Student Paper Award) | structure from motion |
| [SBCV/Blender-Addon-Photogrammetry-Importer](https://github.com/SBCV/Blender-Addon-Photogrammetry-Importer) | MIT | 1.382 | 2026-02-16 | Addon to import different photogrammetry formats into Blender | open3d |
| [mega-sam/mega-sam](https://github.com/mega-sam/mega-sam) | Apache-2.0 | 1.373 | 2026-01-05 | Code for the project "MegaSaM: Accurate, Fast and Robust Structure and Motion from Casual Dynamic Videos" | structure from motion |
| [CadQuery/CQ-editor](https://github.com/CadQuery/CQ-editor) | Apache-2.0 | 1.267 | 2026-11-03 | CadQuery GUI editor based on PyQT | opencascade |
| [Pan-Chera/Multi-Agent-CAD](https://github.com/Pan-Chera/Multi-Agent-CAD) | MIT | 1.081 | 2026-11-04 | MAC (Multi-Agent CAD): A decoupled multi-agent framework for text-to-CAD generation via constrained test-time compute | opencascade |
| [koide3/small_gicp](https://github.com/koide3/small_gicp) | MIT | 1.076 | 2026-09-29 | Efficient and parallel algorithms for point cloud registration [C++, Python] | open3d |
| [neka-nat/probreg](https://github.com/neka-nat/probreg) | MIT | 1.000 | 2026-07-21 | Python package for point cloud registration using probabilistic model (Coherent Point Drift, GMMReg, SVR, GMMTree, FilterReg, Bayesian CPD) | open3d |
| [donalffons/opencascade.js](https://github.com/donalffons/opencascade.js) | LGPL-2.1 (copyleft) | 946 | 2023-08-15 | Port of the OpenCascade CAD library to JavaScript and WebAssembly via Emscripten. | opencascade |
| [QymIs-Tech/QymCAD](https://github.com/QymIs-Tech/QymCAD) | AGPL-3.0 (copyleft) | 937 | 2026-10-26 | Parametric 3D CAD with a real B-rep kernel (OpenCASCADE) | opencascade |
| [tpaviot/oce](https://github.com/tpaviot/oce) | LGPL-2.1 (copyleft) | 863 | 2025-07-31 | OpenCASCADE Community Edition (OCE): a community driven fork of the Open CASCADE library. | opencascade |
| [sgenoud/replicad](https://github.com/sgenoud/replicad) | MIT | 723 | 2026-11-06 | The library to build browser based 3D models with code. | opencascade |
| [leomariga/pyRANSAC-3D](https://github.com/leomariga/pyRANSAC-3D) | Apache-2.0 | 677 | 2026-08-28 | Python library for fitting 3D primitive shapes to point clouds with RANSAC. Detect planes, spheres, cylinders, cuboids, circles, and lines. | open3d |
| [leggedrobotics/open3d_slam](https://github.com/leggedrobotics/open3d_slam) | BSD-3-Clause | 635 | 2026-10-01 | Pointcloud-based graph SLAM written in C++ using open3D library. | open3d |
| [ghbalf/freecad-ai](https://github.com/ghbalf/freecad-ai) | LGPL-2.1 (copyleft) | 630 | 2026-11-16 | AI-powered assistant workbench for FreeCAD — generate 3D models from natural language | freecad python |

## 3. Outros sites (buscas prontas)

- arXiv — "reverse engineering cad from images": https://arxiv.org/search/?searchtype=all&query=reverse%20engineering%20cad%20from%20images
- Papers with Code — "reverse engineering cad from images": https://paperswithcode.com/search?q_meta=&q=reverse%20engineering%20cad%20from%20images
- Printables — "robot parts modular": https://www.printables.com/search/models?q=robot%20parts%20modular
- Thingiverse — "robot parts modular": https://www.thingiverse.com/search?q=robot%20parts%20modular
- Hackaday.io — "robot parts modular": https://hackaday.io/search?term=robot%20parts%20modular
- Instructables — "robot parts modular": https://www.instructables.com/search/?q=robot%20parts%20modular

## 4. Baixado de verdade (17/11, zip do GitHub, sem executar nada)

6 repositórios baixados (99.0 MB). Antivírus: **não rodou** (o Windows Defender está desligado neste PC e o comando pede administrador). Rode o seu antivírus nesta pasta antes de executar qualquer coisa.

| Repositório | Licença | Situação | Pasta |
|---|---|---|---|
| [cdcseacave/openMVS](https://github.com/cdcseacave/openMVS) | AGPL-3.0 | baixado (3.3 MB) | E:\PROJETOS NERAEL\14 - EMOTION – sistema de reprodução de emoções\MATERIAL_BASE\github\cdcseacave__openMVS |
| [cvg/pixel-perfect-sfm](https://github.com/cvg/pixel-perfect-sfm) | Apache-2.0 | baixado (9.3 MB) | E:\PROJETOS NERAEL\14 - EMOTION – sistema de reprodução de emoções\MATERIAL_BASE\github\cvg__pixel-perfect-sfm |
| [fougue/mayo](https://github.com/fougue/mayo) | BSD-2-Clause | baixado (10.3 MB) | E:\PROJETOS NERAEL\14 - EMOTION – sistema de reprodução de emoções\MATERIAL_BASE\github\fougue__mayo |
| [mapillary/OpenSfM](https://github.com/mapillary/OpenSfM) | BSD-2-Clause | baixado (20.4 MB) | E:\PROJETOS NERAEL\14 - EMOTION – sistema de reprodução de emoções\MATERIAL_BASE\github\mapillary__OpenSfM |
| [mega-sam/mega-sam](https://github.com/mega-sam/mega-sam) | Apache-2.0 | baixado (38.4 MB) | E:\PROJETOS NERAEL\14 - EMOTION – sistema de reprodução de emoções\MATERIAL_BASE\github\mega-sam__mega-sam |
| [openMVG/openMVG](https://github.com/openMVG/openMVG) | MPL-2.0 | baixado (17.3 MB) | E:\PROJETOS NERAEL\14 - EMOTION – sistema de reprodução de emoções\MATERIAL_BASE\github\openMVG__openMVG |
