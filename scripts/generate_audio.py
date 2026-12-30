#!/usr/bin/env python3
"""
Deterministic procedural soundtrack generator for xiaoke-30s-editor.
Generates 30.0s (44.1 kHz stereo) upbeat lo-fi cartoon BGM + frame-exact SFX
synced to src/XiaoKeEditor.tsx (30 fps, 900 frames), and encodes public/soundtrack.mp3.

Zero external samples or copyrighted assets required.
"""

import math
import os
import subprocess
import wave
import numpy as np

SR = 44100
FPS = 30
DURATION = 30.0
N = int(SR * DURATION)

rng = np.random.default_rng(20261230)

left = np.zeros(N, dtype=np.float64)
right = np.zeros(N, dtype=np.float64)


def f2s(frame: float) -> float:
    return frame / FPS


def add_stereo(start_s: float, sig_l: np.ndarray, sig_r: np.ndarray | None = None, gain: float = 1.0, pan: float = 0.0):
    """Add mono/stereo signal at start_s seconds with constant-power pan (-1..1)."""
    if start_s >= DURATION:
        return
    idx0 = max(0, int(start_s * SR))
    if sig_r is None:
        angle = (pan + 1.0) * math.pi * 0.25
        gl = math.cos(angle) * gain * 1.15
        gr = math.sin(angle) * gain * 1.15
        sl = sig_l * gl
        sr = sig_l * gr
    else:
        sl = sig_l * gain
        sr = sig_r * gain
    end = min(N, idx0 + len(sl))
    length = end - idx0
    if length <= 0:
        return
    left[idx0:end] += sl[:length]
    right[idx0:end] += sr[:length]


def env_ad(n: int, attack_s: float = 0.005, decay_s: float = 0.15) -> np.ndarray:
    t = np.arange(n) / SR
    a = np.clip(t / max(attack_s, 1e-5), 0.0, 1.0)
    d = np.exp(-t / max(decay_s, 1e-5))
    return a * d


def env_adsr(n: int, a=0.008, d=0.05, s=0.6, r=0.08) -> np.ndarray:
    env = np.ones(n, dtype=np.float64) * s
    na = max(1, int(a * SR))
    nd = max(1, int(d * SR))
    nr = max(1, int(r * SR))
    if na < n:
        env[:na] = np.linspace(0.0, 1.0, na)
    if na + nd < n:
        env[na:na + nd] = np.linspace(1.0, s, nd)
    if nr < n:
        env[-nr:] *= np.linspace(1.0, 0.0, nr)
    return env


def midi_hz(note: float) -> float:
    return 440.0 * (2.0 ** ((note - 69.0) / 12.0))


def tone_marimba(note: float, dur: float = 0.28) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_hz(note)
    sig = (
        np.sin(2 * math.pi * f * t)
        + 0.28 * np.sin(2 * math.pi * f * 2.0 * t) * np.exp(-t * 18)
        + 0.12 * np.sin(2 * math.pi * f * 4.0 * t) * np.exp(-t * 35)
    )
    return sig * env_ad(n, 0.003, dur * 0.42)


def tone_rhodes(note: float, dur: float = 0.95) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_hz(note)
    trem = 0.88 + 0.12 * np.sin(2 * math.pi * 4.2 * t)
    sig = (
        np.sin(2 * math.pi * f * t) * 0.82
        + np.sin(2 * math.pi * f * 2.0 * t) * 0.18 * np.exp(-t * 5.0)
        + np.sin(2 * math.pi * f * 3.0 * t) * 0.06 * np.exp(-t * 14.0)
    )
    return sig * trem * env_adsr(n, 0.012, 0.12, 0.55, min(0.28, dur * 0.35))


def tone_bass(note: float, dur: float = 0.38) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_hz(note)
    sig = np.sin(2 * math.pi * f * t) + 0.32 * np.sin(2 * math.pi * f * 2.0 * t) * np.exp(-t * 9)
    return np.tanh(sig * 1.2) * env_adsr(n, 0.006, 0.06, 0.7, 0.06)


def drum_kick(dur: float = 0.22) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = 50.0 + 135.0 * np.exp(-t * 32.0)
    phase = 2 * math.pi * np.cumsum(freq) / SR
    click = np.exp(-t * 180.0) * rng.normal(0, 0.18, n)
    return (np.sin(phase) * np.exp(-t * 13.0) + click) * 0.9


def drum_snare(dur: float = 0.16) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    # Simple 1-pole high-pass feel
    hp = np.diff(noise, prepend=0.0)
    body = np.sin(2 * math.pi * (185.0 - 40.0 * np.exp(-t * 25)) * t) * np.exp(-t * 28)
    return (hp * np.exp(-t * 26) * 0.55 + body * 0.45)


def drum_hat(dur: float = 0.055, open_hat: bool = False) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    hp = np.diff(np.diff(noise, prepend=0.0), prepend=0.0)
    hp /= max(np.max(np.abs(hp)), 1e-6)
    decay = 16.0 if open_hat else 65.0
    return hp * np.exp(-t * decay)


def sfx_keyclick(pitch_mult: float = 1.0) -> np.ndarray:
    n = int(0.042 * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n) * np.exp(-t * 240)
    pop = np.sin(2 * math.pi * (520 * pitch_mult) * t) * np.exp(-t * 130)
    return (noise * 0.4 + pop * 0.65) * 0.45


def sfx_pencil_scribble(dur: float = 0.35) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    # Band-ish rough texture modulated by writing strokes
    mod = 0.4 + 0.6 * np.abs(np.sin(2 * math.pi * 11.5 * t))
    hp = np.diff(noise, prepend=0.0)
    # Light smooth
    kern = np.ones(6) / 6
    smooth = np.convolve(hp, kern, mode="same")
    smooth /= max(np.max(np.abs(smooth)), 1e-6)
    fade = env_adsr(n, 0.02, 0.02, 0.9, 0.04)
    return smooth * mod * fade * 0.25


def sfx_pop(f0: float = 340.0, f1: float = 760.0, dur: float = 0.11) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = f0 + (f1 - f0) * (1.0 - np.exp(-t * 36.0))
    phase = 2 * math.pi * np.cumsum(freq) / SR
    return np.sin(phase) * env_ad(n, 0.002, dur * 0.38) * 0.55


def sfx_whoosh(dur: float = 0.22, rising: bool = True) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    kern_n = 14
    smooth = np.convolve(noise, np.ones(kern_n) / kern_n, mode="same")
    bp = noise - smooth
    bp /= max(np.max(np.abs(bp)), 1e-6)
    u = t / dur
    env = np.sin(u * math.pi) ** 1.3
    tone_f = np.linspace(260, 820, n) if rising else np.linspace(860, 240, n)
    phase = 2 * math.pi * np.cumsum(tone_f) / SR
    return (bp * 0.42 + np.sin(phase) * 0.14) * env


def sfx_snip() -> np.ndarray:
    n = int(0.095 * SR)
    t = np.arange(n) / SR
    # Sharp metallic ring + high snap
    ring = (
        np.sin(2 * math.pi * 2450 * t) * 0.4
        + np.sin(2 * math.pi * 3870 * t) * 0.35
        + np.sin(2 * math.pi * 5320 * t) * 0.2
    ) * np.exp(-t * 58)
    snap = np.diff(rng.normal(0, 1, n), prepend=0.0) * np.exp(-t * 210) * 0.4
    return (ring + snap) * 0.55


def sfx_trash_clang() -> np.ndarray:
    n = int(0.48 * SR)
    t = np.arange(n) / SR
    # Hollow metal lid clang (inharmonic ratios) + secondary rattle
    partials = [(310, 0.5, 9), (478, 0.42, 12), (692, 0.35, 16), (1120, 0.25, 22), (1790, 0.18, 28)]
    sig = np.zeros(n)
    for freq, amp, dec in partials:
        sig += amp * np.sin(2 * math.pi * freq * t) * np.exp(-t * dec)
    # Rattle bump at +0.09s
    bump = np.exp(-((t - 0.095) ** 2) / (2 * 0.014 ** 2))
    sig += bump * 0.45 * np.sin(2 * math.pi * 410 * t)
    noise = np.diff(rng.normal(0, 1, n), prepend=0.0) * np.exp(-t * 45) * 0.18
    return (sig + noise) * 0.52


def sfx_chime(notes=(72, 76, 79), step=0.055, dur=0.45) -> tuple[np.ndarray, float]:
    total = step * len(notes) + dur
    buf = np.zeros(int(total * SR))
    for i, m in enumerate(notes):
        s = tone_marimba(m, dur) * 0.55 + np.sin(2 * math.pi * midi_hz(m + 12) * np.arange(int(dur * SR)) / SR) * env_ad(int(dur * SR), 0.002, 0.16) * 0.25
        idx = int(i * step * SR)
        buf[idx:idx + len(s)] += s
    return buf, total


def sfx_glitch(dur: float = 0.28) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    # Stepped square-ish random frequency blips + bitcrush stutter
    step_sz = max(1, int(SR * 0.018))
    freqs = np.repeat(rng.choice([180, 320, 560, 920, 1480, 2100], size=(n // step_sz) + 1), step_sz)[:n]
    phase = 2 * math.pi * np.cumsum(freqs) / SR
    sq = np.sign(np.sin(phase)) * 0.35
    noise = rng.normal(0, 0.25, n)
    gate = (np.floor(t * 42) % 2 == 0).astype(np.float64) * 0.65 + 0.35
    sig = (sq + noise) * gate
    # Quantize to 6 levels for crunchy glitch texture
    sig = np.round(sig * 6.0) / 6.0
    return sig * env_adsr(n, 0.004, 0.02, 0.85, 0.04) * 0.55


def sfx_bonk() -> np.ndarray:
    n = int(0.28 * SR)
    t = np.arange(n) / SR
    # Playful cartoon hollow bonk (pitch dives down with woody bounce)
    freq = 165.0 + 340.0 * np.exp(-t * 28.0) - 35.0 * np.sin(2 * math.pi * 12 * t) * np.exp(-t * 14)
    phase = 2 * math.pi * np.cumsum(freq) / SR
    sig = np.sin(phase) * np.exp(-t * 12.5) + 0.3 * np.sin(phase * 2.1) * np.exp(-t * 24.0)
    return np.tanh(sig * 1.4) * 0.72


def sfx_boing(f_base=240.0, dur=0.35) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = f_base + 190.0 * (1.0 - np.exp(-t * 10.0)) + 48.0 * np.sin(2 * math.pi * 18.0 * t) * np.exp(-t * 6.0)
    phase = 2 * math.pi * np.cumsum(freq) / SR
    return np.sin(phase) * env_ad(n, 0.005, dur * 0.5) * 0.45


def sfx_stamp() -> np.ndarray:
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    thump = np.sin(2 * math.pi * (115.0 * np.exp(-t * 16) + 52) * t) * np.exp(-t * 24)
    slap = np.diff(rng.normal(0, 1, n), prepend=0.0) * np.exp(-t * 95) * 0.32
    return (thump * 0.8 + slap) * 0.7


def sfx_sweep(f0: float, f1: float, dur: float, gain: float = 0.25) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = np.geomspace(max(f0, 40), max(f1, 40), n)
    phase = 2 * math.pi * np.cumsum(freq) / SR
    return (np.sin(phase) * 0.7 + np.sin(2 * phase) * 0.2) * env_adsr(n, 0.015, 0.03, 0.85, 0.05) * gain


# =====================================================================
# 1. UPBEAT COZY BGM (120 BPM, 1 beat = 0.5s) from f58 (1.93s) to 29.75s
#    Duck during dead-air focus (f173..f240) and PAUSE at 99.99% (f750..f770)!
# =====================================================================
BPM = 120.0
BEAT = 60.0 / BPM  # 0.5 s = 15 frames
BAR = BEAT * 4     # 2.0 s

# Cheerful Japanese-pop / cartoon-tech progression:
# Fmaj7 - G6 - Em7 - Am7  (IV - V - iii - vi — ultra bouncy!)
CHORDS = [
    (41, [53, 57, 60, 64]),  # Fmaj7
    (43, [55, 59, 62, 64]),  # G6
    (40, [52, 55, 59, 62]),  # Em7
    (45, [57, 60, 64, 67]),  # Am7
]
MELODY_PATTERNS = [
    [(0.0, 72), (0.5, 76), (1.0, 79), (1.5, 76), (2.0, 81), (3.0, 79), (3.5, 76)],
    [(0.0, 74), (0.5, 79), (1.0, 81), (2.0, 79), (2.5, 74), (3.0, 76), (3.5, 74)],
    [(0.0, 71), (0.5, 74), (1.0, 79), (1.5, 76), (2.0, 74), (2.5, 71), (3.0, 76)],
    [(0.0, 72), (0.5, 76), (1.0, 81), (1.5, 84), (2.0, 81), (2.5, 79), (3.0, 76), (3.5, 72)],
]

bgm_l = np.zeros(N, dtype=np.float64)
bgm_r = np.zeros(N, dtype=np.float64)


def add_bgm(start_s: float, sig: np.ndarray, gain: float = 1.0, pan: float = 0.0):
    idx0 = max(0, int(start_s * SR))
    if idx0 >= N:
        return
    angle = (pan + 1.0) * math.pi * 0.25
    sl = sig * (math.cos(angle) * gain * 1.15)
    sr = sig * (math.sin(angle) * gain * 1.15)
    end = min(N, idx0 + len(sl))
    ln = end - idx0
    bgm_l[idx0:end] += sl[:ln]
    bgm_r[idx0:end] += sr[:ln]


bgm_start = f2s(58)  # 1.933s right on "开工!"
bar_idx = 0
t_cur = bgm_start
while t_cur < 28.0:
    bass_n, chord_ns = CHORDS[bar_idx % len(CHORDS)]
    mel_pat = MELODY_PATTERNS[bar_idx % len(MELODY_PATTERNS)]
    # Warm Rhodes chord hit (beats 0 & 2.5)
    for b_off, dur_c, g_c in [(0.0, 1.15, 0.14), (2.5, 0.75, 0.10)]:
        for j, cn in enumerate(chord_ns):
            add_bgm(t_cur + b_off * BEAT, tone_rhodes(cn, dur_c), g_c * 0.52, pan=(j - 1.5) * 0.25)

    # Bouncy bass (0, 1.5, 2, 3.5)
    for b_off, n_off in [(0.0, 0), (1.5, 7), (2.0, 0), (3.0, 12), (3.5, 7)]:
        add_bgm(t_cur + b_off * BEAT, tone_bass(bass_n + (0 if n_off < 12 else 0), 0.34), 0.24 if b_off in (0.0, 2.0) else 0.16)

    # Marimba melody
    for b_off, mn in mel_pat:
        add_bgm(t_cur + b_off * BEAT, tone_marimba(mn, 0.28), 0.18, pan=0.18 if (int(b_off * 2) % 2 == 0) else -0.18)

    # Drums (kick on 0, 2; snappy snare on 1, 3; crisp hats on 8ths)
    is_finale = t_cur >= f2s(796)
    is_beat_sync = f2s(610) <= t_cur <= f2s(698)
    kick_gain = 0.38 if (is_finale or is_beat_sync) else 0.30
    snare_gain = 0.25 if (is_finale or is_beat_sync) else 0.18
    for b in range(4):
        bt = t_cur + b * BEAT
        if b in (0, 2) or (is_finale and b == 3 and bar_idx % 2 == 1):
            add_bgm(bt, drum_kick(), kick_gain)
        if b in (1, 3):
            add_bgm(bt, drum_snare(), snare_gain)
        add_bgm(bt, drum_hat(0.05), 0.085, pan=0.28)
        add_bgm(bt + BEAT * 0.5, drum_hat(0.065 if b == 3 else 0.045, open_hat=(b == 3 and is_finale)), 0.075, pan=-0.28)

    t_cur += BAR
    bar_idx += 1

# Resolved final bright C major 9 chord at 28.0s - 29.85s!
for j, cn in enumerate([48, 55, 60, 64, 67, 71, 74]):
    add_bgm(28.0, tone_rhodes(cn, 1.85), 0.115 if j > 0 else 0.15, pan=(j - 3) * 0.2)
add_bgm(28.0, drum_kick(), 0.32)
add_bgm(28.0, tone_bass(36, 1.5), 0.24)

# Dynamic ducking / comedic pause envelope for BGM
bgm_env = np.ones(N, dtype=np.float64)
t_all = np.arange(N) / SR
# Gentle fade in
bgm_env *= np.clip((t_all - bgm_start) / 0.18, 0.0, 1.0)
# Duck gently during dead-air focus (f173..f240)
duck1 = (t_all >= f2s(170)) & (t_all <= f2s(246))
bgm_env[duck1] *= 0.28
# Comedic silence during 99.99% export freeze (f750..f770)
freeze_mask = (t_all >= f2s(749)) & (t_all < f2s(770))
bgm_env[freeze_mask] *= 0.0
# Boost happily for finale (f796..f890)
finale_boost = np.clip((t_all - f2s(796)) / 0.3, 0.0, 1.0)
bgm_env *= (0.86 + 0.24 * finale_boost)
# Smooth fade out at very end (29.55..30.0)
fade_end = np.clip((DURATION - t_all) / 0.45, 0.0, 1.0)
bgm_env *= fade_end

left += bgm_l * bgm_env
right += bgm_r * bgm_env

# =====================================================================
# 2. FRAME-EXACT CARTOON SFX ACROSS ALL 9 ACTS
# =====================================================================

# --- Act 1: Terminal typing (f0..f23), pencil draw-in (f20..f48), 小克 pop-in (f45..f56) ---
for i, fr in enumerate(range(0, 23, 2)):
    add_stereo(f2s(fr), sfx_keyclick(0.88 + (i % 4) * 0.09), gain=0.68, pan=-0.15 + (i % 3) * 0.15)
add_stereo(f2s(20), sfx_whoosh(0.28, rising=False), gain=0.38)
add_stereo(f2s(20), sfx_pencil_scribble(0.38), gain=0.95, pan=-0.2)
add_stereo(f2s(28), sfx_pop(260, 580, 0.10), gain=0.45, pan=-0.55)
add_stereo(f2s(30), sfx_pop(300, 660, 0.11), gain=0.48, pan=0.0)
add_stereo(f2s(36), sfx_pop(340, 740, 0.10), gain=0.45, pan=0.55)
add_stereo(f2s(38), sfx_pencil_scribble(0.34), gain=0.9, pan=0.2)
add_stereo(f2s(45), sfx_boing(260, 0.34), gain=0.55, pan=-0.45)
add_stereo(f2s(55), sfx_stamp(), gain=0.35, pan=-0.45)

# --- Act 2: Drag 4 clips (f58..f130) ---
chime_go, _ = sfx_chime((72, 76, 79, 84), step=0.045, dur=0.32)
add_stereo(f2s(58), chime_go, gain=0.38, pan=-0.35)
for start_f, end_f, f0, f1, pan in [
    (64, 75, 290, 620, -0.5),
    (79, 92, 330, 690, -0.25),
    (94, 106, 360, 740, 0.05),
    (108, 120, 410, 820, 0.3),
]:
    add_stereo(f2s(start_f), sfx_whoosh(f2s(end_f - start_f), rising=True), gain=0.26, pan=pan)
    add_stereo(f2s(end_f), sfx_pop(f0, f1, 0.12), gain=0.58, pan=pan)
chime_wave, _ = sfx_chime((64, 67, 72, 76, 79), step=0.045, dur=0.38)
add_stereo(f2s(120), chime_wave, gain=0.32, pan=0.0)

# --- Act 3: Trim dead air (f155..f258) ---
add_stereo(f2s(156), sfx_whoosh(0.45, rising=True), gain=0.22)
# Camera focus hunt beeps
add_stereo(f2s(175), tone_marimba(84, 0.09), gain=0.28, pan=0.0)
add_stereo(f2s(186), tone_marimba(84, 0.09), gain=0.24, pan=0.0)
# Scissors SNIP x2 ("嘶!")
add_stereo(f2s(198), sfx_snip(), gain=0.82, pan=-0.12)
add_stereo(f2s(209), sfx_snip(), gain=0.86, pan=0.08)
# Falling dead-air whistle + trash clang ("哐当!")
add_stereo(f2s(216), sfx_sweep(880, 200, 0.28, gain=0.34), gain=0.75, pan=0.0)
add_stereo(f2s(226), sfx_trash_clang(), gain=0.88, pan=0.0)
# Snap gap close + "清爽!"
add_stereo(f2s(232), sfx_whoosh(0.18, rising=False), gain=0.36, pan=0.1)
chime_fresh, _ = sfx_chime((74, 78, 81, 86), step=0.05, dur=0.35)
add_stereo(f2s(244), chime_fresh, gain=0.34, pan=-0.25)

# --- Act 4: Transitions (f260..f355) ---
add_stereo(f2s(260), sfx_keyclick(1.25), gain=0.65, pan=-0.5)
add_stereo(f2s(280), sfx_pop(360, 720, 0.10), gain=0.45, pan=-0.2)
add_stereo(f2s(292), sfx_whoosh(0.32, rising=True), gain=0.36, pan=0.0)
# "空心入网!" swish + sparkle
chime_swish, _ = sfx_chime((76, 81, 88), step=0.04, dur=0.38)
add_stereo(f2s(300), chime_swish, gain=0.42, pan=-0.1)
add_stereo(f2s(312), sfx_pop(480, 960, 0.11), gain=0.52, pan=0.0)
# Page flip paper flutter
add_stereo(f2s(326), sfx_pencil_scribble(0.30), gain=0.7, pan=0.0)
add_stereo(f2s(344), sfx_pop(300, 620, 0.10), gain=0.45, pan=0.1)
# Glitch RGB burst!
add_stereo(f2s(347), sfx_glitch(0.29), gain=0.82, pan=0.0)

# --- Act 5: Text typo + Ctrl+Z Undo (f360..f466) ---
add_stereo(f2s(360), sfx_keyclick(1.3), gain=0.65, pan=-0.5)
add_stereo(f2s(376), sfx_pop(380, 700, 0.10), gain=0.45, pan=0.0)
for i, fr in enumerate(range(379, 405, 5)):
    add_stereo(f2s(fr), sfx_keyclick(1.0 + i * 0.08), gain=0.48, pan=0.0)
# Confused "?"
add_stereo(f2s(406), sfx_sweep(340, 680, 0.19, gain=0.30), gain=0.85, pan=-0.2)
# Giant Ctrl+Z stomp + rewind ("撤销!")
add_stereo(f2s(430), sfx_stamp(), gain=0.82, pan=-0.2)
add_stereo(f2s(432), sfx_sweep(980, 320, 0.24, gain=0.30), gain=0.8, pan=-0.1)
# Stamp "已修正"
add_stereo(f2s(450), sfx_stamp(), gain=0.72, pan=0.25)
chime_fix, _ = sfx_chime((79, 84), step=0.05, dur=0.32)
add_stereo(f2s(451), chime_fix, gain=0.34, pan=0.25)

# --- Act 6: Sliders (f474..f604) ---
add_stereo(f2s(474), sfx_sweep(360, 1080, f2s(502 - 474), gain=0.16), gain=0.75, pan=0.35)
chime_glint, _ = sfx_chime((84, 88, 91), step=0.04, dur=0.3)
add_stereo(f2s(500), chime_glint, gain=0.34, pan=0.4)
# Saturation overflow "爆表!!" overdrive alarm!
add_stereo(f2s(512), sfx_sweep(260, 880, 0.22, gain=0.32), gain=0.85, pan=0.2)
n_sat = int(f2s(550 - 512) * SR)
t_sat = np.arange(n_sat) / SR
buzz = np.tanh(3.5 * (np.sin(2 * math.pi * 110 * t_sat) + 0.5 * np.sin(2 * math.pi * 165 * t_sat)))
buzz *= 0.11 * (0.65 + 0.35 * np.sin(2 * math.pi * 8 * t_sat)) * env_adsr(n_sat, 0.02, 0.04, 0.9, 0.08)
add_stereo(f2s(512), buzz, gain=0.85, pan=0.0)
# Dial back relief
add_stereo(f2s(550), sfx_sweep(760, 290, 0.36, gain=0.18), gain=0.8, pan=0.35)
# Zoom punch slider
add_stereo(f2s(562), sfx_sweep(220, 540, f2s(588 - 562), gain=0.15), gain=0.7, pan=0.35)
chime_ok, _ = sfx_chime((72, 79, 84), step=0.045, dur=0.38)
add_stereo(f2s(594), chime_ok, gain=0.38, pan=-0.1)

# --- Act 7: Beat sync markers ("▼ 卡点", f616..f668) ---
for i in range(18):
    fr = 616 + (i / 18.0) * 52.0
    add_stereo(f2s(fr), sfx_pop(620 + (i % 4) * 55, 860 + (i % 4) * 40, 0.05), gain=0.22, pan=-0.6 + (i / 18.0) * 1.2)
chime_beat, _ = sfx_chime((69, 76, 81), step=0.03, dur=0.35)
add_stereo(f2s(650), chime_beat, gain=0.45, pan=-0.35)

# --- Act 8: Export button, 99.99% awkward pause, completion chime & BONK! ---
add_stereo(f2s(722), sfx_pop(420, 880, 0.10), gain=0.62, pan=0.45)
for i in range(11):
    fr = 724 + i * 2.3
    add_stereo(f2s(fr), tone_marimba(67 + i * 1.2, 0.12), gain=0.18, pan=0.45)
# Awkward quiet clock ticks while stuck at 99.99%!
for fr in [753, 759, 765]:
    add_stereo(f2s(fr), sfx_keyclick(0.72 if fr == 759 else 0.92), gain=0.72, pan=0.3)
# 100% Completion "叮!" + confetti pop + "BONK!"
chime_done, _ = sfx_chime((72, 76, 79, 84, 88), step=0.045, dur=0.65)
add_stereo(f2s(770), chime_done, gain=0.62, pan=0.35)
add_stereo(f2s(770), sfx_pop(260, 740, 0.12), gain=0.58, pan=0.45)
add_stereo(f2s(772), sfx_bonk(), gain=0.88, pan=0.25)

# --- Act 9: Finale sticky note typing, underline, star & "拿捏了!" ---
for i, fr in enumerate(range(812, 836, 4)):
    add_stereo(f2s(fr), sfx_keyclick(1.05 + (i % 3) * 0.08), gain=0.38, pan=-0.45)
for i, fr in enumerate(range(844, 868, 4)):
    add_stereo(f2s(fr), sfx_keyclick(1.18 + (i % 3) * 0.09), gain=0.40, pan=-0.45)
# "拿捏了!" bright fanfare pop
chime_win, _ = sfx_chime((76, 79, 84, 88), step=0.035, dur=0.5)
add_stereo(f2s(858), chime_win, gain=0.5, pan=0.0)
# Red underline swipe
add_stereo(f2s(868), sfx_pencil_scribble(0.45), gain=0.85, pan=-0.4)
# Signature typing + golden star ding
for i, fr in enumerate(range(874, 891, 4)):
    add_stereo(f2s(fr), sfx_keyclick(1.08 + (i % 2) * 0.1), gain=0.34, pan=-0.4)
add_stereo(f2s(888), tone_marimba(91, 0.8), gain=0.45, pan=-0.25)

# =====================================================================
# 3. MASTER SOFT LIMITING, NORMALIZATION & ENCODE TO MP3
# =====================================================================
stereo = np.stack([left, right], axis=1)
# Soft saturation limiter to keep punchy without digital clipping
stereo = np.tanh(stereo * 1.12)
peak = float(np.max(np.abs(stereo)))
if peak > 0:
    stereo *= 0.89 / peak  # ~ -1.0 dBFS peak

pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)

proj_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
public_dir = os.path.join(proj_root, "public")
os.makedirs(public_dir, exist_ok=True)
wav_path = os.path.join(public_dir, "_soundtrack_tmp.wav")
mp3_path = os.path.join(public_dir, "soundtrack.mp3")

with wave.open(wav_path, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())

subprocess.run([
    "ffmpeg", "-y", "-i", wav_path,
    "-codec:a", "libmp3lame", "-b:a", "192k", "-ar", str(SR),
    mp3_path,
    "-loglevel", "error",
], check=True)
os.remove(wav_path)

rms = float(np.sqrt(np.mean(stereo ** 2)))
print(f"Generated {mp3_path}: {os.path.getsize(mp3_path)} bytes, peak={20*math.log10(max(peak,1e-9)):.1f}dB (post-norm -1.0dB), rms={20*math.log10(max(rms,1e-9)):.1f}dBFS")
