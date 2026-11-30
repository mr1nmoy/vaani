# Vaani

Vaani is a voice-first PWA prototype for ASHA workers. You talk about a household visit, and Vaani turns it into a visit record and a follow-up task. Nothing is saved until you have reviewed it.

## Quick start for judges (one Docker command)

**You need:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running (macOS or Windows), or Docker Engine with the Compose plugin on Linux. You don't need anything else: no `.env` file and no API keys.

1. Clone the repository:

   ```bash
   git clone https://github.com/mr1nmoy/vaani.git
   ```

2. Go into the folder:

   ```bash
   cd vaani
   ```

3. Build and start the app:

   ```bash
   docker compose up --build
   ```

   The first build downloads the small `nginx:alpine` image and takes about a minute. It is ready when the log says `start worker processes`.

4. Open **http://localhost:8080** in Chrome. Vaani is a mobile app, so it looks best at phone width: open DevTools and turn on the device toolbar (Cmd + Shift + M on macOS, Ctrl + Shift + M on Windows).

5. To stop it, press **Ctrl + C** in the terminal. To also remove the container, run `docker compose down`.

**If something goes wrong**

- **Port 8080 is already in use:** change `"8080:80"` to `"8081:80"` in `docker-compose.yml` and open http://localhost:8081.
- **You see an older version after rebuilding:** the service worker cached it. Do a hard refresh (Cmd + Shift + R, or Ctrl + Shift + R).
- **Voice input:** the microphone works on `localhost` in Chrome after you allow the permission. With no microphone, use the sample notes on the Record screen.
- **Internet:** fonts, Leaflet and the street-map tiles load from the internet. Offline, the app shows its drawn village map instead.
- **Without Compose:** run `docker build -t vaani . && docker run --rm -p 8080:80 vaani`.

## Run it without Docker

```bash
python3 -m http.server 5173
```

Open http://localhost:5173. On a phone on the same Wi-Fi, use your computer's IP address. To install it as an app, add it to the home screen. Installing needs HTTPS or localhost.

## How the Docker setup works

`Dockerfile` copies the static files into `nginx:1.27-alpine` and uses `nginx.conf`. `docker-compose.yml` builds it and maps port 8080 to 80. `.dockerignore` keeps the image to the app files only. `sw.js` and `index.html` are served with `no-cache`, so updates show up right away. Photos are cached for a day.

## What's in the app

- **Today:** a quick count of tasks due today, overdue tasks and high-risk households, plus the main "Record a visit" button. It also has quick actions, an illustrated village map of today's visits in nearest-first order, and follow-ups due.
- **Plan for the day:** a full-screen map with numbered stops and a card for the next stop, with Record and Call buttons.
- **Households:** search, filter chips (Due today, Overdue, High risk, ANC, Newborn, Immunisation), and a profile for each household. The profile has quick actions (Call, SMS reminder, Directions) and the visit history.
- **SMS reminder:** a ready-to-send message in English, हिन्दी, ಕನ್ನಡ, தமிழ் or বাংলা. It opens the phone's own SMS app, and nothing is sent until the worker presses send there. Have a native speaker check the regional-language wording before a pilot.
- **Photos:** The `.jpg` files next to `index.html` are AI-generated portraits of people who do not exist (made with Figma's image generator). They are used for the households, Geeta and the other ASHA workers, so no real person is shown next to a health condition.
- **Map:** when online, the plan uses a real street map (Esri World Street Map tiles built on OpenStreetMap data, via Leaflet; OpenStreetMap’s own tile servers block apps like this). It shows photo pins and a walking route from the public OSRM router (routing.openstreetmap.de), placed over a real town (Biswan, Uttar Pradesh) as a stand-in for the fictional ward. Offline, the drawn map is shown instead.
- **Wins so far:** visits recorded, follow-ups closed, estimated minutes saved, the share of follow-ups closed on time, and badges. Below those:
  - **Brownie points:** +10 per visit, +5 per follow-up closed, plus a bonus per lesson. Points move you through five levels (Shuruaat → Champion).
  - **Learn and earn:** six one-minute tips on using Vaani well.
  - **PHC leaderboard:** ranks the ASHA workers at the same PHC by points only, with no family details.

## Voice input

- **Phone mic (default).** Tapping **Record a visit** starts dictation immediately using the phone's speech recognition (Web Speech API). Words pop onto the screen as they are recognised. If speech stops for a pause, listening restarts automatically. If a segment is heard with low confidence, Vaani asks "I could not clearly hear the last part" instead of guessing.
- **Language toggle** (हिन्दी / English) at the top of the Record screen sets the dictation language (`hi-IN` / `en-IN`) and the screen language. Hindi dictation comes out in Devanagari. Switching languages while listening restarts dictation in the new language.
- **Fallback.** If the browser has no speech recognition, or microphone access is blocked, Vaani opens a text field. You can use the keyboard's own mic there, or type.
- **Samples** play a scripted note so you can demo without a mic. Each language shows its own samples.

## How it understands a visit

`parser.js` runs entirely on the device, so it works offline. It uses rules, not an LLM. It pulls out:
- the person, matched against your households
- the visit type
- observations and actions taken
- follow-ups: who is involved and when

It flags for confirmation, rather than guessing:
- names it only half-recognises (सुनिता → Sunita Yadav?)
- numbers such as weight and BP
- vague days ("next week", an ambiguous "कल")
- follow-ups with no date

Saving stays locked until these are confirmed. The parser is tuned to the demo vocabulary. Swapping in an LLM extraction step is the natural next step for real speech.

## Files

| File | What it holds |
|---|---|
| `app/index.html`, `manifest.webmanifest`, `sw.js` | PWA shell; the service worker caches the app for offline use |
| `app/styles.css` | Built on `DESIGN-miro.md`: white canvas, Noto Sans (Roobert PRO fallback) + Noto Sans Devanagari, black pill CTAs, canary-yellow brand mark and active tab, sticky-note pastel quick-action cards, soft-yellow tags for things to confirm, brand blue `#4262ff` for voice, links and focus |
| `app/art.js` | Hand-drawn SVG illustrations (ASHA worker, village, diya, toran, trophy), icons, and the street-map style ward map. Routes on the map follow the roads (shortest path on a small road network) |
| `app/i18n.js` | English and Hindi UI strings |
| `app/data.js` | Fictional households, visits and tasks |
| `parser.js` | Turns a transcript into a draft visit record |
| `app/app.js` | Screens: Today, Record, Review, Tasks, Households |

## Boundaries

All data is fictional. Vaani does not diagnose, prescribe, or send anything to government health systems. Data is stored only in the browser's localStorage. To restore the sample data, use **Reset demo data** at the bottom of Today.
