# Mini-Me 3D

Your personal **3D AI Self** assistant — manage daily tasks, notes, and doubts via text or voice, and dress your 3D Self to match your outfit photo.

## Features (Phase 1 & 2 Web Prototype)
- **Interactive 3D Mini-Me** (Three.js) with breathing, blinking, waving, drag-to-rotate, and **lip-sync animation** while speaking
- **Text & Voice Chat** (Web Speech API STT & TTS — zero API cost)
- **Daily Tasks & Notes** stored locally (`localStorage`) with natural chat commands:
  - *"Add task: Study Rust ownership"*
  - *"Save note: Add Tamil voice mode"*
  - *"Show tasks"* / *"Show notes"*
- **Outfit Matcher**: Upload a photo of today's dress to extract its dominant & accent colors and apply them to **T-shirt, Hoodie, Shirt, or Dress** templates (`plain`, `stripes`, `dots`)

## Quick Start
Open `web/index.html` with any static server:
```bash
cd web
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.

## Roadmap
- [x] Phase 1: Interactive 3D Self + Chat + Voice + Tasks/Notes
- [x] Phase 2: Dress photo color/style outfit matcher
- [ ] Phase 3: Rust (`axum` + `tokio` + `sqlx`) backend + Gemini Vision & tool calling
- [ ] Phase 4: Tauri 2.0 wrapper + GitHub Actions Android/iOS builds
