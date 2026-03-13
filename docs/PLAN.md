# 🏠 NestAI — Hackathon Build Plan

> **One-liner:** AI-powered housing tools that help landlords list, stage, and visualize properties in seconds.

## Team (4 people)

| Role | Owner | Focus |
|------|-------|-------|
| **P1 — Frontend Lead** | _____  | React app, routing, UI/UX, component assembly |
| **P2 — Video-to-Listing** | _____ | Video upload, frame extraction, vision API, listing generation |
| **P3 — Virtual Staging** | _____ | Image upload, style selection, image gen API, before/after display |
| **P4 — Layout Scanner** | _____ | Room photo upload, dimension estimation, floor plan sketch output |

## Features

### Feature 1: Video to Listing (Hero Feature)
**What:** Record a walkthrough video → AI extracts best frames, identifies rooms/features → generates a complete rental listing ready for Zillow/Craigslist.

**Pipeline:**
1. User uploads video (or records in-browser)
2. Backend extracts key frames via ffmpeg (1 frame/sec, then AI picks best 5-8)
3. Vision model analyzes frames → room count, features, condition, appliances
4. User fills quick form: address, price, pet policy, lease term (30 sec)
5. LLM generates listing: headline + description + details + nearby highlights
6. Output: formatted listing text + curated photos, copy-paste ready

**Tech:**
- ffmpeg for frame extraction
- Claude Vision or GPT-4o for frame analysis
- Claude/GPT for listing text generation
- Google Places API (optional) for nearby amenities

### Feature 2: Virtual Staging
**What:** Upload a photo of an empty room → pick a style → AI generates a staged version with furniture and decor.

**Pipeline:**
1. User uploads room photo
2. User selects style: Modern / Minimalist / Cozy / Mid-Century / Scandinavian
3. Image gen API generates staged version
4. Display before/after slider

**Tech:**
- OpenAI DALL-E (edit/inpaint) OR Gemini image gen OR Stability AI
- Frontend: before/after image slider component

### Feature 3: Room Layout Scanner
**What:** Upload a room photo → AI estimates dimensions and generates a simple floor plan sketch.

**Pipeline:**
1. User uploads room photo
2. Vision model estimates room dimensions, identifies doors/windows/fixtures
3. Generate a simple 2D floor plan (SVG or canvas)
4. Display with measurements

**Tech:**
- Claude Vision or GPT-4o for spatial analysis
- Canvas/SVG rendering for floor plan output
- Could also return a JSON of room dimensions

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Frontend | React + Vite + TailwindCSS |
| Backend | Python FastAPI |
| Video Processing | ffmpeg (subprocess) |
| Vision AI | Claude Vision API (Anthropic) or GPT-4o Vision |
| Text Generation | Claude API or GPT API |
| Image Generation | OpenAI DALL-E 3 / Gemini / Stability AI |
| Storage | Local filesystem (hackathon — no DB needed) |

## API Keys Needed
- [ ] Anthropic API key (Claude Vision + text gen)
- [ ] OpenAI API key (DALL-E for staging, or GPT-4o as backup vision)
- [ ] Google Places API key (optional, for nearby amenities)

---

## Timeline (Friday)

| Time (PST) | Activity |
|------------|----------|
| 9:30 | Arrive, setup, clone repo |
| 10:00–11:00 | Keynote (listen, don't code) |
| 11:00–11:15 | Sync: assign roles, confirm API keys work, run dev servers |
| 11:15–12:30 | **BUILD SPRINT** — everyone on their feature |
| 12:30–12:45 | Integration — connect all 3 features to frontend |
| 12:45–1:00 | Test full demo flow end-to-end |
| 1:00–1:30 | **PITCH PREP** — slides (Gamma), practice run |
| 1:30–2:30 | Pitch presentations |

## Work Breakdown

### P1 — Frontend Lead
**Goal:** Clean, working UI that connects all 3 features.

```
11:00  Setup React + Vite + Tailwind, create page routes
11:15  Build landing page with 3 feature cards
11:30  Build Video-to-Listing page (video upload + form + listing output)
11:50  Build Virtual Staging page (image upload + style picker + before/after)
12:10  Build Layout Scanner page (image upload + floor plan display)
12:30  Integration testing with backend endpoints
12:45  Polish UI, responsive checks
1:00   Help with slides
```

**Pages to build:**
- `/` — Landing page with 3 feature cards
- `/video-to-listing` — Video upload → form → generated listing
- `/virtual-staging` — Image upload → style select → staged image
- `/layout-scanner` — Image upload → floor plan output

### P2 — Video-to-Listing Backend
**Goal:** Working endpoint that takes a video and returns a listing.

```
11:00  Setup ffmpeg, test frame extraction
11:15  Build POST /api/video-to-listing endpoint
11:30  Implement frame extraction (1 frame/sec from video)
11:45  Implement vision API call to analyze frames
12:00  Implement listing generation prompt
12:15  Add quick-form fields (price, address, pets) to the generation
12:30  Test end-to-end with sample video
12:45  Bug fixes, edge cases
1:00   Help with pitch
```

**Endpoints:**
- `POST /api/video-to-listing` — accepts video file + form data, returns listing JSON
  ```json
  {
    "headline": "...",
    "description": "...",
    "details": { "bedrooms": 2, "bathrooms": 1, ... },
    "photos": ["frame1.jpg", "frame2.jpg", ...],
    "nearby": ["..."]
  }
  ```

### P3 — Virtual Staging Backend
**Goal:** Working endpoint that takes a room photo + style and returns a staged image.

```
11:00  Test image gen API (DALL-E / Gemini), find best prompt pattern
11:15  Build POST /api/virtual-staging endpoint
11:30  Implement style-based prompt templates
11:45  Test with sample empty room photos
12:00  Add multiple style options, tune prompts for quality
12:15  Implement image caching (save generated images locally)
12:30  Test end-to-end with frontend
12:45  Bug fixes
1:00   Help with pitch
```

**Endpoints:**
- `POST /api/virtual-staging` — accepts image + style, returns staged image URL
  ```json
  {
    "original": "url_to_original",
    "staged": "url_to_staged_image",
    "style": "modern"
  }
  ```

### P4 — Layout Scanner Backend
**Goal:** Working endpoint that takes a room photo and returns dimensions + floor plan data.

```
11:00  Test vision API with room photos, find best prompt for dimensions
11:15  Build POST /api/layout-scanner endpoint
11:30  Implement room analysis (dimensions, doors, windows, fixtures)
11:45  Build floor plan SVG/JSON generator from analysis output
12:00  Test with various room photos (small rooms, large rooms, odd shapes)
12:15  Add measurement labels to floor plan output
12:30  Test end-to-end with frontend
12:45  Bug fixes
1:00   Help with pitch
```

**Endpoints:**
- `POST /api/layout-scanner` — accepts image, returns analysis + floor plan
  ```json
  {
    "dimensions": { "width_ft": 12, "length_ft": 15, "height_ft": 9 },
    "features": ["window_north", "door_east", "closet_west"],
    "floor_plan_svg": "<svg>...</svg>"
  }
  ```

---

## Pitch Structure (4 minutes)

| Time | Content |
|------|---------|
| 0:00–0:30 | **Problem:** Listing a rental property takes hours. Photos, descriptions, pricing research, staging — landlords hate it. |
| 0:30–1:00 | **Solution:** NestAI — walk through your property with your phone, and AI handles the rest. |
| 1:00–2:30 | **Demo:** Show all 3 features live. Video→Listing first (hero), then staging (wow factor), then layout scanner. |
| 2:30–3:15 | **How it works:** Quick architecture slide. Multi-stage AI pipeline, not a ChatGPT wrapper. |
| 3:15–3:45 | **Product potential:** TAM ($20B rental market), monetization (freemium, per-listing fee), expansion (commercial real estate, Airbnb hosts). |
| 3:45–4:00 | **Close:** "We built this in 2 hours. Imagine what it becomes in 2 months." |

## Demo Script

1. Open app → show clean landing page with 3 feature cards
2. Click "Video to Listing" → upload a 30-second walkthrough video
3. While processing: "Our AI extracts the best frames, identifies every room and feature..."
4. Show generated listing with photos → "Copy this, paste it on Zillow. Done."
5. Click "Virtual Staging" → upload empty room photo → pick "Modern" style
6. Show before/after slider → "Empty room to furnished in 10 seconds."
7. Click "Layout Scanner" → upload room photo → show floor plan with dimensions
8. Back to slides → architecture, market, close.

## Sample Data (bring to hackathon)
- [ ] 1-2 walkthrough videos of apartments/rooms (30-60 sec each)
- [ ] 3-4 photos of empty rooms (for staging demo)
- [ ] 2-3 room photos from different angles (for layout scanner)

**Record a video of the hackathon venue rooms as backup demo content!**

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| API rate limits | Pre-generate some outputs as fallback |
| Slow image generation | Show loading animation, have pre-generated staged images ready |
| Layout scanner inaccurate | Frame it as "AI estimation" — accuracy improves with more data |
| Video too large to upload | Limit to 60 sec / compress client-side |
| WiFi issues at venue | Have demo outputs cached locally |

## Pre-generated Fallbacks
Create these before the hackathon in case APIs are slow during demo:
- [ ] Sample listing output (JSON + formatted text)
- [ ] Sample staged room image (before/after pair)
- [ ] Sample floor plan SVG
