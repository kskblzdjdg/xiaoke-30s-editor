# 小克 30 秒剪完一条片 · 手绘剪辑软件小剧场 (Remotion Replica)

A standalone Remotion (`4.0.438`) recreation of the 30-second hand-drawn cartoon video editor short (**1920×1080**, **30 fps**, **900 frames**).

## Storyboard (9 Acts)

1. **Terminal Typing & Pencil Draw-In** (`0:00 – 0:02`): `小克.js — 终端` types out the editor code, shrinks away, and a hand-drawn yellow pencil traces the outer editor window and timeline while 小克 pops out and lands on the ruler.
2. **Drag Clips onto Timeline** (`0:02 – 0:05`): 小克 stretches its rubber-hose arm to drag `夜景.mp4`, `拉面.mp4`, `柴犬.mov`, and `小克蹦迪.mp4` onto the timeline, followed by the `♪ bgm_小克.wav` audio waveform.
3. **Trim Dead Air** (`0:05 – 0:08.5`): Detects the blurry out-of-focus ramen section (`对焦中` / `这段在发呆 zzz`), snips both sides with scissors (`嘶!`), drops it into a cartoon trash can (`哐当!`), and snaps the clips together (`清爽!`).
4. **Transitions** (`0:08.5 – 0:12`): Switches to the `转场` tab and drags/tosses `旋转`, `翻页` (`空心入网!`), and `故障` (full-screen chromatic glitch burst!) onto the clip seams.
5. **Text Card & Ctrl+Z Undo** (`0:12 – 0:15.5`): Drops `前方高能` over `柴犬.mov`, mistypes `前方高能频`, gets a `?`, stomps a giant `Ctrl+Z` keycap (`撤销!`), fixes it to `前方高能预警`, and stamps `已修正`.
6. **Color & Effect Sliders** (`0:15.5 – 0:20`): Drags `闪光` to `70%`, slams `饱和度` into `爆表!!` (`饱和度:拉满`, sunglasses on, `……太亮了`), dials it back to `110%`, and raises `缩放冲击` to `60%` (`稳了`).
7. **Beat Sync** (`0:20 – 0:23`): Pulls the yellow `▼ 卡点` marker across the waveform (`卡点!`) to drop beat triangles beneath `bgm_小克.wav`.
8. **Export & 99.99% Freeze** (`0:23 – 0:26.5`): Hits `⬆ 导出`, watches the striped progress bar freeze at `渲染中 99.99%` (`……`), then celebrates `完成 ✓` (`叮!`, `BONK!`).
9. **Grand Finale Showcase** (`0:26.5 – 0:30`): Softens the editor behind a cream spotlight veil while the phone plays the final cut with social overlay (`@小克 · Opus 5.5`, `#AI剪辑 #卡点 #code2video`, `拿捏了!`), confetti rains down, and a taped sticky note types `30 秒剪完， / Opus 5.5 / — 小克 收工✧`.

## Tech Stack

- [Remotion 4.0.438](https://www.remotion.dev/) + React 19 + TypeScript
- Pure procedural SVG + CSS animations (no external image or video assets required)
- Original procedural soundtrack (`public/soundtrack.mp3`, generated deterministically via `scripts/generate_audio.py`) with 120 BPM lo-fi cartoon BGM and frame-exact SFX synced across all 9 acts
- Deterministic seeded pseudo-random particles and waveforms

## Project Structure

```text
public/
└── soundtrack.mp3           # Original procedural BGM + frame-synced SFX (30.0s, 192 kbps MP3)
scripts/
└── generate_audio.py        # Deterministic numpy + ffmpeg soundtrack generator
src/
├── index.ts                 # Remotion entry point
├── Root.tsx                 # Composition registration (XiaoKeEditor, 1920x1080, 30fps, 900f)
├── theme.ts                 # Palette, measured layout geometry, easing & math helpers
├── XiaoKeEditor.tsx         # Main timeline, camera choreography, mascot & SFX orchestrator
└── components/
    ├── ClipsArt.tsx         # Hand-drawn SVG artwork for NightCity, Ramen, Shiba & Disco clips
    ├── Mascot.tsx           # 小克 character, expressions, sunglasses, rubber-hose arms & bubbles
    ├── EditorShell.tsx      # Hand-drawn editor frame, panels, sliders, phone preview & timeline
    ├── ComicFx.tsx          # Outlined comic SFX, stamp, pencil, trash can, Ctrl+Z, confetti & glitch
    ├── TerminalIntro.tsx    # Opening code terminal window
    └── FinaleNote.tsx       # Taped lined sticky note ending card
```

## Run & Render

```bash
# Install dependencies
npm install

# Type-check
npm run typecheck

# Open interactive Remotion Studio preview
npm run dev

# (Optional) Regenerate public/soundtrack.mp3 from scratch
python scripts/generate_audio.py

# Render 1080p MP4 to out/video.mp4 (with audio)
npm run render

# Render a single frame still (example: frame 895)
npm run still -- out/frame-895.png --frame=895
```

## Reference

- Motionface Recording ID: `bfa66bb1-df13-4166-88a0-54a8b7fd531f`
- Reference Page: https://motionface.cc/?recording=bfa66bb1-df13-4166-88a0-54a8b7fd531f
