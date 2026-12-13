"""Zar seslerini prosedürel olarak üretir: shake.wav, impact.wav, settle.wav
assets/sounds/ altına yazılır. Tekrar çalıştırılabilir.
"""
import math
import os
import random
import struct
import wave

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sounds")
random.seed(42)


def write_wav(name, samples):
    os.makedirs(OUT, exist_ok=True)
    peak = max(1e-6, max(abs(s) for s in samples))
    gain = 0.85 / peak
    frames = b"".join(
        struct.pack("<h", int(max(-1.0, min(1.0, s * gain)) * 32767))
        for s in samples
    )
    path = os.path.join(OUT, name)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(frames)
    print("wrote", path, len(samples), "samples")


def noise_burst(length, brightness=0.35):
    """Yumuşatılmış (one-pole alçak geçiren) gürültü patlaması."""
    out = []
    y = 0.0
    for _ in range(length):
        x = random.uniform(-1.0, 1.0)
        y += brightness * (x - y)
        out.append(y * 2.2)
    return out


# --- shake: fincanda sallanma (9 mikro tıkırtı) ---
shake = [0.0] * int(SR * 0.55)
times = [0.02, 0.07, 0.13, 0.19, 0.26, 0.33, 0.39, 0.45, 0.50]
for idx, t in enumerate(times):
    start = int(t * SR)
    burst = noise_burst(int(SR * 0.035))
    amp = 0.5 + 0.5 * math.sin(math.pi * (idx + 0.5) / len(times))
    for k, v in enumerate(burst):
        env = (1 - k / len(burst)) ** 1.4 * amp
        if start + k < len(shake):
            shake[start + k] += v * env
    # gövde rezonansı
    for k in range(int(SR * 0.03)):
        f = 850 - k * 6
        v = math.sin(2 * math.pi * f * k / SR) * math.exp(-k / (SR * 0.008)) * 0.25 * amp
        if start + k < len(shake):
            shake[start + k] += v
write_wav("shake.wav", shake)

# --- impact: ahşaba sert çarpma (thock) ---
impact = [0.0] * int(SR * 0.22)
click = noise_burst(int(SR * 0.03), brightness=0.9)
for k, v in enumerate(click):
    impact[k] += v * (1 - k / len(click)) ** 1.2 * 0.9
phase = 0.0
for k in range(len(impact)):
    f = 210 - 135 * (k / len(impact))
    phase += 2 * math.pi * f / SR
    impact[k] += math.sin(phase) * math.exp(-k / (SR * 0.045)) * 0.9
write_wav("impact.wav", impact)

# --- settle: hafif son tıkırtı ---
settle = [0.0] * int(SR * 0.12)
click = noise_burst(int(SR * 0.015), brightness=0.8)
for k, v in enumerate(click):
    settle[k] += v * (1 - k / len(click)) * 0.5
phase = 0.0
for k in range(len(settle)):
    f = 340 - 160 * (k / len(settle))
    phase += 2 * math.pi * f / SR
    settle[k] += math.sin(phase) * math.exp(-k / (SR * 0.03)) * 0.45
write_wav("settle.wav", settle)

# --- checker: pulun haneye oturma sesi (tok ahşap tıkırtısı) ---
checker = [0.0] * int(SR * 0.1)
click = noise_burst(int(SR * 0.012), brightness=0.7)
for k, v in enumerate(click):
    checker[k] += v * (1 - k / len(click)) * 0.65
phase = 0.0
for k in range(len(checker)):
    f = 620 - 380 * (k / len(checker))
    phase += 2 * math.pi * f / SR
    checker[k] += math.sin(phase) * math.exp(-k / (SR * 0.018)) * 0.8
write_wav("checker.wav", checker)

# --- hit: pul kırma (keskin + yankılı) ---
hit = [0.0] * int(SR * 0.3)
crack = noise_burst(int(SR * 0.045), brightness=0.95)
for k, v in enumerate(crack):
    hit[k] += v * (1 - k / len(crack)) ** 1.3 * 1.0
phase = 0.0
for k in range(int(SR * 0.16)):
    f = 480 - 340 * (k / (SR * 0.16))
    phase += 2 * math.pi * f / SR
    hit[k] += math.sin(phase) * math.exp(-k / (SR * 0.055)) * 0.7
# yankı (75ms sonra soluk tekrar)
echo_start = int(SR * 0.075)
for k in range(int(SR * 0.12)):
    f = 460 - 300 * (k / (SR * 0.12))
    v = math.sin(2 * math.pi * f * k / SR) * math.exp(-k / (SR * 0.04)) * 0.3
    if echo_start + k < len(hit):
        hit[echo_start + k] += v
write_wav("hit.wav", hit)

# --- win: kısa zafer arpeji (C5-E5-G5-C6) ---
win = [0.0] * int(SR * 0.9)
notes = [523.25, 659.25, 783.99, 1046.5]
pos = 0
for ni, f in enumerate(notes):
    start = int(ni * 0.09 * SR)
    length = int(SR * (0.5 if ni == len(notes) - 1 else 0.22))
    phase = 0.0
    for k in range(length):
        phase += 2 * math.pi * f / SR
        env = math.exp(-k / (SR * 0.16))
        v = (math.sin(phase) + 0.35 * math.sin(2 * phase)) * env * 0.5
        if start + k < len(win):
            win[start + k] += v
write_wav("win.wav", win)
