# Capsify

**English-first offline AI auto-captions for Shorts, Reels, and TikTok creators.**

Built with Electron, React, TypeScript, Tailwind CSS, `ffmpeg-static`, and `whisper.cpp`.

## Feature List

- **100% Offline AI Transcription**: Powered by `whisper.cpp` with word-level timestamps — no cloud uploads, no per-minute fees.
- **English-First + 20+ Languages**: Defaults to English with Auto-Detect plus Spanish, French, German, Portuguese, Italian, Turkish, Indonesian, Arabic, Hindi, Urdu, and more. Includes an optional **Roman script (Hinglish)** toggle for Hindi/Urdu.
- **Live Synced Caption Editor**: Edit transcript lines, adjust timestamps, split/merge/delete lines, 50-step undo/redo, clickable word-to-seek pills, and drag-anywhere caption positioning.
- **12 Built-In Presets + Custom Presets + 20 Animations**: Word Highlight, Karaoke, Pop-In Bounce, Outline Bold (MrBeast), Minimal White, Boxed, Neon Glow, Gradient Pop, Typewriter, Shadow Lift, Two-Line Classic, Subtitle Bar, plus 20 word/line animations and custom saved presets.
- **6 Bundled Google Fonts**: Montserrat Bold, Poppins Bold (Latin + Devanagari), Noto Sans Arabic Bold, Cairo Bold, Inter Bold, Bebas Neue.
- **Save & Open Projects (`.capsify`)**: Autosave every 30s, crash recovery, `Ctrl+S`, and recent projects list.
- **Flexible Export**: Burned-in MP4 (`1080×1920`, `Original`, `1080×1080`) plus SRT, VTT, and ASS subtitle files.
- **Pro Batch Mode**: Process up to 20 videos sequentially with one preset and per-item retry.
- **Downloadable Models**: Ships with `tiny` and `base`; download `small` and `medium` from Hugging Face in Settings.

## Setup & Development

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Fetch Whisper binary, bundled models (`tiny`, `base`), Google Fonts, and icon**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/fetch-assets.ps1
   powershell -ExecutionPolicy Bypass -File scripts/generate-icon.ps1
   ```
3. **Configure environment**:
   Copy `.env.example` to `.env` and fill in your `CAPSIFY_*` values (Lemon Squeezy product/variant IDs, support email, GitHub owner/repo).
4. **Run in development mode**:
   ```bash
   npm run dev
   ```

## Build & Release (Windows 10/11 64-bit)

- **Typecheck**: `npm run typecheck`
- **Build app**: `npm run build`
- **Build NSIS `.exe` installer** (`release/Capsify-Setup-${version}.exe`): `npm run dist`
- **Bump version & publish to GitHub Releases**: `npm run release`
