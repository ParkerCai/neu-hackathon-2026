"""
NestAI — Hackathon Backend
AI-powered housing tools: Video-to-Listing, Virtual Staging, Layout Scanner
"""

import os
import json
import uuid
import base64
import subprocess
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

app = FastAPI(title="NestAI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Setup directories
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
(UPLOAD_DIR / "videos").mkdir(exist_ok=True)
(UPLOAD_DIR / "frames").mkdir(exist_ok=True)
(UPLOAD_DIR / "staging").mkdir(exist_ok=True)
(UPLOAD_DIR / "scanner").mkdir(exist_ok=True)

# Serve uploaded files
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# OpenAI client
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def encode_image_base64(path: str) -> str:
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


# ─────────────────────────────────────────────
# Health
# ─────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "running", "project": "NestAI"}


@app.get("/health")
def health():
    return {"ok": True}


# ─────────────────────────────────────────────
# Feature 1: Video to Listing
# ─────────────────────────────────────────────

@app.post("/api/video-to-listing")
async def video_to_listing(
    video: UploadFile = File(...),
    address: str = Form(""),
    price: str = Form(""),
    pet_policy: str = Form("No pets"),
    lease_term: str = Form("12 months"),
    utilities: str = Form("Tenant pays all utilities"),
):
    # Save uploaded video
    vid_id = str(uuid.uuid4())[:8]
    vid_path = UPLOAD_DIR / "videos" / f"{vid_id}_{video.filename}"
    with open(vid_path, "wb") as f:
        content = await video.read()
        f.write(content)

    # Extract frames with ffmpeg (1 every 2 seconds)
    frame_dir = UPLOAD_DIR / "frames" / vid_id
    frame_dir.mkdir(exist_ok=True)
    frame_pattern = str(frame_dir / "frame_%03d.jpg")

    try:
        subprocess.run(
            [
                "ffmpeg", "-i", str(vid_path),
                "-vf", "fps=0.5",  # 1 frame every 2 seconds
                "-q:v", "2",
                "-frames:v", "20",  # max 20 frames
                frame_pattern,
            ],
            capture_output=True,
            timeout=30,
            check=True,
        )
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as e:
        raise HTTPException(status_code=500, detail=f"ffmpeg error: {str(e)}")

    # Collect extracted frames
    frames = sorted(frame_dir.glob("frame_*.jpg"))
    if not frames:
        raise HTTPException(status_code=400, detail="No frames extracted from video")

    # Pick up to 6 best frames to send to vision API (to control token usage)
    selected_frames = frames[:6] if len(frames) > 6 else frames

    # Build vision messages with multiple frames
    image_messages = []
    for frame_path in selected_frames:
        b64 = encode_image_base64(str(frame_path))
        image_messages.append({
            "type": "image_url",
            "image_url": {"url": f"data:image/jpeg;base64,{b64}", "detail": "low"},
        })

    # Step 1: Analyze frames with GPT-4o Vision
    analysis_response = client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {
                "role": "system",
                "content": "You are a real estate analyst. Analyze these property walkthrough frames and provide a detailed JSON analysis.",
            },
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": """Analyze these property walkthrough frames. Return a JSON object with:
{
  "rooms": [{"name": "...", "features": ["..."]}],
  "total_bedrooms": 0,
  "total_bathrooms": 0,
  "overall_condition": "excellent/good/fair/needs work",
  "key_features": ["hardwood floors", "natural light", etc.],
  "property_style": "modern/traditional/contemporary/etc.",
  "estimated_sqft": "estimate or unknown"
}
Return ONLY the JSON, no markdown.
"""},
                    *image_messages,
                ],
            },
        ],
        max_tokens=1000,
    )

    analysis_text = analysis_response.choices[0].message.content.strip()
    # Try to parse JSON, handle if wrapped in markdown
    if analysis_text.startswith("```"):
        analysis_text = analysis_text.split("```")[1]
        if analysis_text.startswith("json"):
            analysis_text = analysis_text[4:]
    try:
        analysis = json.loads(analysis_text)
    except json.JSONDecodeError:
        analysis = {"raw_analysis": analysis_text}

    # Step 2: Generate listing text
    listing_prompt = f"""Based on this property analysis, generate a professional rental listing.

Property Analysis: {json.dumps(analysis)}
Address: {address or 'TBD'}
Monthly Rent: {price or 'Contact for pricing'}
Pet Policy: {pet_policy}
Lease Term: {lease_term}
Utilities: {utilities}

Return a JSON object with:
{{
  "headline": "Compelling listing headline with price, bed/bath, and key feature",
  "description": "2-3 paragraph professional description highlighting the property's best features. Write like a top real estate agent — specific, compelling, action-oriented.",
  "details": {{
    "bedrooms": "...",
    "bathrooms": "...",
    "sqft": "...",
    "pet_policy": "...",
    "lease_term": "...",
    "utilities": "...",
    "parking": "...",
    "available": "Immediately"
  }}
}}
Return ONLY the JSON, no markdown."""

    listing_response = client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {"role": "system", "content": "You are an expert real estate copywriter."},
            {"role": "user", "content": listing_prompt},
        ],
        max_tokens=1500,
    )

    listing_text = listing_response.choices[0].message.content.strip()
    if listing_text.startswith("```"):
        listing_text = listing_text.split("```")[1]
        if listing_text.startswith("json"):
            listing_text = listing_text[4:]
    try:
        listing = json.loads(listing_text)
    except json.JSONDecodeError:
        listing = {
            "headline": "Beautiful Property for Rent",
            "description": listing_text,
            "details": {},
        }

    # Photo URLs (relative, served by static mount)
    photo_urls = [f"/uploads/frames/{vid_id}/{f.name}" for f in selected_frames]

    return {
        "headline": listing.get("headline", ""),
        "description": listing.get("description", ""),
        "details": listing.get("details", {}),
        "photos": photo_urls,
        "analysis": analysis,
    }


# ─────────────────────────────────────────────
# Feature 2: Virtual Staging
# ─────────────────────────────────────────────

@app.post("/api/virtual-staging")
async def virtual_staging(
    image: UploadFile = File(...),
    style: str = Form("modern"),
):
    # Save uploaded image
    img_id = str(uuid.uuid4())[:8]
    ext = image.filename.split(".")[-1] if "." in image.filename else "jpg"
    orig_path = UPLOAD_DIR / "staging" / f"{img_id}_original.{ext}"
    with open(orig_path, "wb") as f:
        content = await image.read()
        f.write(content)

    # Step 1: Describe the room
    b64 = encode_image_base64(str(orig_path))
    describe_response = client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "Describe this room in detail for a virtual staging artist. Include: room type, dimensions feel (small/medium/large), lighting, floor type, wall color, window placement, any existing fixtures. Be specific and concise. 2-3 sentences max."},
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}", "detail": "low"}},
                ],
            },
        ],
        max_tokens=300,
    )
    room_desc = describe_response.choices[0].message.content.strip()

    # Style descriptions
    style_prompts = {
        "modern": "sleek modern furniture with clean lines, neutral tones with pops of black and chrome, minimalist art, recessed lighting",
        "minimalist": "very minimal Japandi-style furniture, white and light wood tones, single accent piece, lots of negative space",
        "cozy": "warm and inviting with plush sofa, knit throws, warm lighting, bookshelves, plants, earth tones",
        "scandinavian": "light wood furniture, white walls, hygge atmosphere, simple greenery, functional and beautiful",
        "mid-century": "mid-century modern furniture with walnut wood, retro patterns, Eames-style chairs, warm amber lighting, teak credenza",
    }

    style_desc = style_prompts.get(style, style_prompts["modern"])

    # Step 2: Generate staged image with DALL-E 3
    dalle_prompt = f"Professional real estate photography of a beautifully staged room. {room_desc} The room is now furnished in a {style} style: {style_desc}. Photorealistic, high-end interior design magazine quality, natural lighting, 4K quality."

    try:
        image_response = client.images.generate(
            model="dall-e-3",
            prompt=dalle_prompt,
            size="1024x1024",
            quality="standard",
            n=1,
        )

        # Download and save the generated image
        import urllib.request
        staged_url = image_response.data[0].url
        staged_path = UPLOAD_DIR / "staging" / f"{img_id}_staged.png"
        urllib.request.urlretrieve(staged_url, str(staged_path))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image generation error: {str(e)}")

    return {
        "original": f"/uploads/staging/{img_id}_original.{ext}",
        "staged": f"/uploads/staging/{img_id}_staged.png",
        "style": style,
        "room_description": room_desc,
    }


# ─────────────────────────────────────────────
# Feature 3: Layout Scanner
# ─────────────────────────────────────────────

@app.post("/api/layout-scanner")
async def layout_scanner(
    image: UploadFile = File(...),
):
    # Save uploaded image
    img_id = str(uuid.uuid4())[:8]
    ext = image.filename.split(".")[-1] if "." in image.filename else "jpg"
    img_path = UPLOAD_DIR / "scanner" / f"{img_id}.{ext}"
    with open(img_path, "wb") as f:
        content = await image.read()
        f.write(content)

    b64 = encode_image_base64(str(img_path))

    # Analyze room with GPT-4o Vision
    analysis_response = client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {
                "role": "system",
                "content": "You are an expert architect and spatial analyst. Estimate room dimensions from photos.",
            },
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": """Analyze this room photo and estimate its layout. Return a JSON object:
{
  "dimensions": {
    "width_ft": <number>,
    "length_ft": <number>,
    "height_ft": <number>
  },
  "area_sqft": <number>,
  "features": ["list of detected features like 'window (north wall)', 'door (east wall)', 'closet', etc."],
  "room_type": "bedroom/living room/kitchen/bathroom/etc.",
  "shape": "rectangular/L-shaped/square/irregular",
  "walls": [
    {"side": "north", "length_ft": <number>, "features": ["window"]},
    {"side": "east", "length_ft": <number>, "features": ["door"]},
    {"side": "south", "length_ft": <number>, "features": []},
    {"side": "west", "length_ft": <number>, "features": ["closet"]}
  ]
}
Estimate dimensions based on visual cues (door heights ~6.8ft, standard outlets, furniture sizes, ceiling height).
Return ONLY the JSON, no markdown."""},
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}", "detail": "high"}},
                ],
            },
        ],
        max_tokens=1000,
    )

    analysis_text = analysis_response.choices[0].message.content.strip()
    if analysis_text.startswith("```"):
        analysis_text = analysis_text.split("```")[1]
        if analysis_text.startswith("json"):
            analysis_text = analysis_text[4:]
    try:
        analysis = json.loads(analysis_text)
    except json.JSONDecodeError:
        analysis = {
            "dimensions": {"width_ft": 12, "length_ft": 14, "height_ft": 9},
            "features": ["Unable to parse — see raw analysis"],
            "raw": analysis_text,
        }

    # Generate SVG floor plan from analysis
    svg = generate_floor_plan_svg(analysis)

    return {
        "dimensions": analysis.get("dimensions", {}),
        "area_sqft": analysis.get("area_sqft", "N/A"),
        "room_type": analysis.get("room_type", "Room"),
        "features": analysis.get("features", []),
        "floor_plan_svg": svg,
    }


def generate_floor_plan_svg(analysis: dict) -> str:
    """Generate a simple SVG floor plan from room analysis."""
    dims = analysis.get("dimensions", {})
    width_ft = dims.get("width_ft", 12)
    length_ft = dims.get("length_ft", 14)
    walls = analysis.get("walls", [])
    room_type = analysis.get("room_type", "Room")

    # Scale: 1 ft = 30 px
    scale = 30
    padding = 60
    svg_w = int(width_ft * scale + padding * 2)
    svg_h = int(length_ft * scale + padding * 2)

    room_x = padding
    room_y = padding
    room_w = int(width_ft * scale)
    room_h = int(length_ft * scale)

    elements = []

    # Background
    elements.append(f'<rect width="{svg_w}" height="{svg_h}" fill="#f8fafc" />')

    # Room outline
    elements.append(
        f'<rect x="{room_x}" y="{room_y}" width="{room_w}" height="{room_h}" '
        f'fill="#e2e8f0" stroke="#334155" stroke-width="3" />'
    )

    # Dimension labels
    # Width (top)
    mid_x = room_x + room_w // 2
    elements.append(
        f'<text x="{mid_x}" y="{room_y - 15}" text-anchor="middle" '
        f'font-size="14" fill="#334155" font-family="sans-serif" font-weight="bold">{width_ft} ft</text>'
    )
    # Dimension arrows (top)
    elements.append(
        f'<line x1="{room_x}" y1="{room_y - 8}" x2="{room_x + room_w}" y2="{room_y - 8}" '
        f'stroke="#64748b" stroke-width="1" marker-start="url(#arrow)" marker-end="url(#arrow)" />'
    )

    # Length (left)
    mid_y = room_y + room_h // 2
    elements.append(
        f'<text x="{room_x - 15}" y="{mid_y}" text-anchor="middle" '
        f'font-size="14" fill="#334155" font-family="sans-serif" font-weight="bold" '
        f'transform="rotate(-90, {room_x - 15}, {mid_y})">{length_ft} ft</text>'
    )

    # Draw features on walls
    wall_map = {w.get("side", ""): w for w in walls}
    feature_colors = {"window": "#60a5fa", "door": "#f59e0b", "closet": "#a78bfa"}

    # North wall features
    if "north" in wall_map:
        for i, feat in enumerate(wall_map["north"].get("features", [])):
            fx = room_x + room_w // (len(wall_map["north"]["features"]) + 1) * (i + 1)
            color = feature_colors.get(feat.split(" ")[0].lower(), "#94a3b8")
            if "window" in feat.lower():
                elements.append(f'<rect x="{fx - 20}" y="{room_y - 2}" width="40" height="4" fill="{color}" rx="1" />')
                elements.append(f'<text x="{fx}" y="{room_y + 20}" text-anchor="middle" font-size="10" fill="#64748b">window</text>')
            elif "door" in feat.lower():
                elements.append(f'<rect x="{fx - 15}" y="{room_y - 2}" width="30" height="4" fill="{color}" rx="1" />')
                elements.append(f'<text x="{fx}" y="{room_y + 20}" text-anchor="middle" font-size="10" fill="#64748b">door</text>')

    # East wall features
    if "east" in wall_map:
        for i, feat in enumerate(wall_map["east"].get("features", [])):
            fy = room_y + room_h // (len(wall_map["east"]["features"]) + 1) * (i + 1)
            color = feature_colors.get(feat.split(" ")[0].lower(), "#94a3b8")
            if "window" in feat.lower():
                elements.append(f'<rect x="{room_x + room_w - 2}" y="{fy - 20}" width="4" height="40" fill="{color}" rx="1" />')
            elif "door" in feat.lower():
                elements.append(f'<rect x="{room_x + room_w - 2}" y="{fy - 15}" width="4" height="30" fill="{color}" rx="1" />')

    # South wall features
    if "south" in wall_map:
        for i, feat in enumerate(wall_map["south"].get("features", [])):
            fx = room_x + room_w // (len(wall_map["south"]["features"]) + 1) * (i + 1)
            color = feature_colors.get(feat.split(" ")[0].lower(), "#94a3b8")
            if "window" in feat.lower():
                elements.append(f'<rect x="{fx - 20}" y="{room_y + room_h - 2}" width="40" height="4" fill="{color}" rx="1" />')
            elif "door" in feat.lower():
                elements.append(f'<rect x="{fx - 15}" y="{room_y + room_h - 2}" width="30" height="4" fill="{color}" rx="1" />')

    # West wall features
    if "west" in wall_map:
        for i, feat in enumerate(wall_map["west"].get("features", [])):
            fy = room_y + room_h // (len(wall_map["west"]["features"]) + 1) * (i + 1)
            color = feature_colors.get(feat.split(" ")[0].lower(), "#94a3b8")
            if "closet" in feat.lower():
                elements.append(f'<rect x="{room_x}" y="{fy - 20}" width="25" height="40" fill="#ddd6fe" stroke="#a78bfa" stroke-width="1" />')
                elements.append(f'<text x="{room_x + 12}" y="{fy + 4}" text-anchor="middle" font-size="8" fill="#7c3aed">closet</text>')
            elif "window" in feat.lower():
                elements.append(f'<rect x="{room_x - 2}" y="{fy - 20}" width="4" height="40" fill="{feature_colors["window"]}" rx="1" />')

    # Room label
    elements.append(
        f'<text x="{room_x + room_w // 2}" y="{room_y + room_h // 2}" text-anchor="middle" '
        f'font-size="16" fill="#475569" font-family="sans-serif" font-weight="bold">{room_type}</text>'
    )
    area = analysis.get("area_sqft", width_ft * length_ft)
    elements.append(
        f'<text x="{room_x + room_w // 2}" y="{room_y + room_h // 2 + 20}" text-anchor="middle" '
        f'font-size="12" fill="#94a3b8" font-family="sans-serif">{area} sq ft</text>'
    )

    # Legend
    legend_y = svg_h - 25
    elements.append(f'<rect x="10" y="{legend_y}" width="12" height="12" fill="#60a5fa" rx="2" />')
    elements.append(f'<text x="26" y="{legend_y + 10}" font-size="10" fill="#64748b">Window</text>')
    elements.append(f'<rect x="80" y="{legend_y}" width="12" height="12" fill="#f59e0b" rx="2" />')
    elements.append(f'<text x="96" y="{legend_y + 10}" font-size="10" fill="#64748b">Door</text>')
    elements.append(f'<rect x="140" y="{legend_y}" width="12" height="12" fill="#ddd6fe" stroke="#a78bfa" rx="2" />')
    elements.append(f'<text x="156" y="{legend_y + 10}" font-size="10" fill="#64748b">Closet</text>')

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {svg_w} {svg_h}" width="{svg_w}" height="{svg_h}">
  <defs>
    <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
      <path d="M0,0 L6,3 L0,6 Z" fill="#64748b" />
    </marker>
  </defs>
  {"".join(elements)}
</svg>'''

    return svg


# ─────────────────────────────────────────────
# Run
# ─────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
