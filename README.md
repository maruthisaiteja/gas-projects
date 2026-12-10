# GSA PROJECTS — Scroll-Driven Flagship Web Application

Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + GSAP ScrollTrigger + Lenis + Framer Motion + React Three Fiber (`three.js`) web experience for **GSA PROJECTS** (*An ISO 9001:2015, 14001:2015, 45001:2018 Certified Company*).

## Local Development

```bash
npm install
npm run dev
```

Runs on **http://localhost:4175** (`next dev -p 4175`).

### Verification Commands

```bash
npm run lint
npm run typecheck
npm run build
```

## Swapping Content (`src/data/gsa.json`)

All headlines, ISO certification ring copy, 9 service disciplines, 5 build-process tags, impact counters, testimonials, and Vijayawada / Challapalli office contact details live in `src/data/gsa.json`.

- **Chapter 5 Optional Counters:** `projectsCompleted` and `clientsServed` are `null` by default and hidden in the UI until populated with verified numbers (see `MISSING.md`).

## Swapping Video Clips (`public/clips/` & `public/posters/`)

Keep original `.mp4` sources in `public/clips/c1.mp4` .. `c5.mp4`, then re-generate scrub-optimized desktop (`-g 1`), mobile `720p`, and first/last poster frames:

```bash
for i in 1 2 3 4 5; do
  ffmpeg -y -i "public/clips/c${i}.mp4" -c:v libx264 -g 1 -keyint_min 1 -pix_fmt yuv420p -an -movflags +faststart -crf 21 "public/clips/c${i}-scrub.mp4"
  ffmpeg -y -i "public/clips/c${i}.mp4" -vf "scale=1280:720" -c:v libx264 -crf 26 -g 2 -pix_fmt yuv420p -an -movflags +faststart "public/clips/c${i}-720.mp4"
  ffmpeg -y -i "public/clips/c${i}.mp4" -vframes 1 -q:v 2 "public/posters/c${i}-first.jpg"
  ffmpeg -y -sseof -0.12 -i "public/clips/c${i}.mp4" -vframes 1 -q:v 2 "public/posters/c${i}-last.jpg"
done
```

## Deploy to Google Cloud Run

```bash
gcloud auth configure-docker
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/gsa-projects
gcloud run deploy gsa-projects \
  --image gcr.io/YOUR_PROJECT_ID/gsa-projects \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080
```
