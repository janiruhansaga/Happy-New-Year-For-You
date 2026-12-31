# A Little Surprise For You ❤️

A romantic, cinematic New Year 2027 web experience dedicated to **Sithmi** — crafted with HTML5, CSS3, Vanilla JavaScript (ES6+), GSAP, and a lightweight Canvas 2D particle & firework engine.

---

## Project Structure

```text
Happy-New-Year-For-You/
├── index.html                   # Seven-scene semantic HTML structure
├── README.md
├── public/
│   ├── images/
│   │   ├── photo1.jpg           # Add your first real photograph here
│   │   └── photo2.jpg           # Add your second real photograph here
│   └── audio/
│       └── background-music.mp3 # Add your soft instrumental track here
└── src/
    ├── css/
    │   ├── style.css            # Visual design system & scene styles
    │   └── responsive.css       # Mobile-first & multi-device breakpoints
    └── js/
        ├── config.js            # Central editable config (letter, captions, paths)
        ├── music.js             # Smooth fade-in/out background music controller
        ├── particles.js         # Lightweight Canvas stardust, heart, petals & fireworks
        ├── animations.js        # GSAP scene choreography & transitions
        └── main.js              # Experience orchestrator & Jan 1, 2027 countdown
```

---

## Running Locally

Because the app uses native ES Modules (`<script type="module">`), serve the directory over a local HTTP server:

```bash
# Option 1: Python 3
python3 -m http.server 8080

# Option 2: Node.js (npx)
npx serve . -l 8080
```

Then open `http://localhost:8080` in your browser.

---

## Adding Your Photographs

Place your two real photographs inside `public/images/` with these exact filenames:

- `public/images/photo1.jpg` — Scene 03 (*"One special moment..."*)
- `public/images/photo2.jpg` — Scene 05 (*"Another little memory to keep close to my heart."*)

Original aspect ratios (portrait, landscape, or square) are automatically preserved without cropping or stretching. Until the files are added, dignified temporary placeholders are shown cleanly.

---

## Adding Background Music

Place a soft romantic instrumental track at:

- `public/audio/background-music.mp3`

Playback starts smoothly with a gentle fade-in only after clicking **OPEN YOUR SURPRISE** (respecting browser autoplay rules), includes a top-right play/pause toggle that remembers the visitor's choice during the session, and degrades gracefully if the audio file is absent.

---

## Editing the Personal Message & WhatsApp Reply

Open `src/js/config.js` and edit:

- `SITE_CONFIG.letter.message` — the personal love letter (plus captions, asset paths, or any scene text).
- `SITE_CONFIG.finale.promise.whatsappNumber` — your WhatsApp phone number in international format (e.g., `94771234567` for Sri Lanka) so her reply to *"Will you stay with me forever? ❤️"* opens directly as a WhatsApp message to you.

Everything on the site updates automatically from that single object.

---

## Deploying

No build step is required. You can deploy the repository directly to **GitHub Pages**, **Vercel**, or **Netlify** as a static site.