# Changelog

## v1.0.2 (2026-12-19)

- **Video Effects / Filters**: Added 10 color & tone video effects (`None`, `Cinematic Contrast`, `Warm Golden`, `Cool Crisp`, `B&W Noir`, `Vivid Pop`, `Vintage Film`, `Dark Moody`, `High Contrast`, `Soft Bright`) synced between live preview and burned-in MP4 export.
- **Cleaner Style Controls**: Moved all 20 text animation effects and video effects into clean dropdown menus.
- **UI & Navigation Polish**:
  - Moved Settings to a bottom-corner Gear icon.
  - Editor tab now appears only when a video is loaded.
  - Added a 0%–100% startup splash screen with **"Developed by Sheri"** branding.
- **License & Release Notes**:
  - Settings > License now displays the **activated email address** alongside the masked license key.
  - Settings > About always shows the latest release notes.
- **Silent Auto-Update**: Background updates install silently without reopening the NSIS setup wizard.

## v1.0.1 (2026-12-19)

- Enabled direct GitHub Release publishing (`releaseType: release`) and silent `quitAndInstall(true, true)`.
- Connected Stripe + Cloudflare Worker licensing backend.

## v1.0.0 (2026-12-18)

- Initial release of **Capsify** (`com.capsify.app`), an English-first offline AI auto-caption desktop app for Shorts, Reels, and TikTok creators.
- Bundled `whisper.cpp` (`whisper-cli.exe`), `ffmpeg-static`, `ffprobe-static`, `tiny`/`base` models, and 6 Google Fonts (Latin, Devanagari, Arabic/Urdu).
- 12 caption presets, custom user presets, 20 animation effects, drag-to-position captions, and `1080×1920` / `Original` / `1080×1080` MP4 + SRT/VTT/ASS export.
- `.capsify` project save/open, 30s autosave, crash recovery, and bundled 10s English sample clip (`Try with sample`).
- Optional **Roman script (Hinglish)** mode and RTL support for Hindi/Urdu/Arabic.
- Pro sequential batch queue (up to 20 videos) and GitHub Releases auto-updater (`electron-updater`).
