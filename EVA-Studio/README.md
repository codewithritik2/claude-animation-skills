# EVA Studio
Setup: `npm install`, `pip install numpy scipy pillow scikit-image`, then `cd engine/characters/build && python3 build_eva.py` to build `assets/characters/eva/eva.glb` (about 40 s; not stored in git because it is 55 MB).
Preview: `node tools/video.mjs tools/perf.html out.mp4 1080x1920 3` renders the performance test without sound. `node tools/stills.mjs page.html out.png WxH t1,t2` renders single moments.
EVA's base mesh, face shapes and skeleton come from the CC0 MakeHuman / MPFB2 data in `assets/characters/base` (see its LICENSE.md). Proportions, face, hair, clothes, textures and jewellery are built here.
