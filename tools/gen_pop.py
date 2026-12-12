"""Cute bubble 'pop' sounds for the damage numbers (director 10 Dec). numpy only, CC0, made here.
pop1-3 = soap bubble pops (a quick rising 'bloop' + a tiny wet click); popc = a crit pop with a little sparkle chime after it.
python3 -I tools/gen_pop.py -> src/assets/sfx/g_pop*.ogg"""
import os, subprocess, numpy as np
SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'assets', 'sfx'); WAV = os.path.join(ROOT, 'art-source', 'audio', 'gen'); os.makedirs(WAV, exist_ok=True)
rng = np.random.default_rng(11)
def t(d): return np.arange(int(SR * d)) / SR
def env(d, tau, a=0.001): tt = t(d); return np.minimum(1, tt / a) * np.exp(-tt / tau)
def sweep(d, f0, f1, k):   # pitch glides f0 -> f1 quickly (k = glide time)
    tt = t(d); f = f1 + (f0 - f1) * np.exp(-tt / k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def place(b, x, at): i = int(at * SR); n = min(len(x), len(b) - i); b[i:i + n] += x[:n]
def soft(x, n=3): k = np.ones(n) / n; return np.convolve(x, k, 'same')
def fin(x, peak): x = x - x.mean(); x = x / (np.abs(x).max() + 1e-9) * peak; x[-300:] *= np.linspace(1, 0, 300); return x
def pop(f):
    d = 0.16; b = np.zeros(int(SR * d))
    place(b, sweep(0.09, f * 0.45, f * 1.35, 0.018) * env(0.09, 0.028), 0)      # the round 'bloop' rising up
    place(b, sweep(0.05, f * 2.1, f * 2.6, 0.01) * env(0.05, 0.010) * 0.25, 0.002)  # a bright skin of the bubble
    place(b, soft(rng.uniform(-1, 1, int(SR * 0.004)), 2) * env(0.004, 0.0012) * 0.35, 0)  # tiny wet click as it breaks
    return fin(b, 0.8)
def crit():
    b = np.zeros(int(SR * 0.42)); place(b, pop(700) * 1.0, 0)
    for i, f in enumerate([1568, 2093, 2637, 3136]):   # little sparkle chime (G6 C7 E7 G7)
        place(b, np.sin(2 * np.pi * f * t(0.22)) * env(0.22, 0.06) * (0.22 - i * 0.03), 0.05 + i * 0.035)
    return fin(b, 0.8)
def bandnoise(d, lo, hi):   # noise kept between lo and hi Hz (FFT mask)
    n = rng.uniform(-1, 1, int(SR * d)); F = np.fft.rfft(n); fr = np.fft.rfftfreq(len(n), 1 / SR); F[(fr < lo) | (fr > hi)] = 0; return np.fft.irfft(F, len(n))
def punch(f0, smack):   # 🥊 (director 10 Dec: "the crit sound: a punch") a heavy comic punch: a quick air swish, the smack, a deep body thump
    b = np.zeros(int(SR * 0.34))
    place(b, bandnoise(0.05, 900, 4000) * np.linspace(0, 1, int(SR * 0.05)) ** 2 * 0.18, 0)          # the fist cuts the air
    place(b, bandnoise(0.03, 700, smack) * env(0.03, 0.007) * 1.0, 0.05)                           # the smack on contact
    place(b, sweep(0.26, f0, 48, 0.03) * env(0.26, 0.07) * 1.3, 0.05)                              # the deep thump sinking
    place(b, sweep(0.08, f0 * 1.9, f0 * 0.9, 0.012) * env(0.08, 0.02) * 0.5, 0.05)                 # the knock of the knuckles
    return fin(np.tanh(b * 2.2), 0.9)                                                               # (a little crunch)
def write(name, x):
    w = os.path.join(WAV, name + '.wav'); import wave
    with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-c:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, name + '.ogg')], check=True)
if __name__ == '__main__':
    for i, f in enumerate([820, 980, 1150]): write(f'g_pop{i + 1}', pop(f))
    write('g_popc', crit())
    print('ok')   # (g_punch1/2 = the director's punch sound, art-source/audio/src/punch_pixabay_416719.mp3, trimmed and bent by ffmpeg — see HANDOFF)
