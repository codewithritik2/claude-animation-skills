"""export_sounds.py <folder>: writes every sound in the library as a 48 kHz WAV, for use in other editors."""
import os, sys, numpy as np, soundfile as sf
from sounds import SFX, SR
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for name, make in SFX.items(): x = make(); sf.write(os.path.join(out, name + ".wav"), (x / (np.abs(x).max() + 1e-9) * .7).astype(np.float32), SR, subtype="PCM_24")
print(len(SFX), "sounds written to", out)
