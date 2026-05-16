# DirectorByte Quick Start Guide

Get your AI film generation platform running in 5 minutes.

## Prerequisites

✓ You have GCP credentials (service-account.json already added to project)
✓ GCP APIs are enabled (Vertex AI, Firestore, Storage, Pub/Sub)
✓ Node.js 18+ and pnpm installed

## 1. Install & Setup (1 min)

```bash
# Install dependencies
pnpm install

# .env.local is already configured with your GCP project
# Just verify these values are set:
# - GOOGLE_CLOUD_PROJECT=directorbyte-dev
# - All GCS bucket names are correct

# Start the development server
pnpm dev
```

Visit: **http://localhost:3000**

You'll be redirected to `/projects`

## 2. Create Your First Project (1 min)

1. Click **"Create Project"**
2. Enter:
   - **Title**: "My First Film"
   - **Description**: "An AI-generated test film"
   - **Story**: Paste or type a short story (minimum 10 chars)

   Example story:
   ```
   A lone astronaut wakes up on an alien planet. The landscape is 
   hauntingly beautiful with floating crystals. She discovers an 
   ancient structure and realizes she's not alone. A mysterious 
   figure emerges from the shadows. They communicate silently, 
   understanding each other without words.
   ```

3. Click **"Create Project"** → Auto-redirects to project page

## 3. Generate Story & Scenes (2 min)

On your project page:

1. In the left sidebar, paste your story into the **"Enter Your Story"** form
2. Click **"Generate Story & Scenes"**
3. Watch the magic:
   - Gemini expands your story with cinematic details
   - Breaks it into 5-10 structured scenes
   - Each scene gets: title, description, duration, emotions, cinematography notes

4. View the scenes in the **Scene Viewer** on the right
5. Click "Next" to navigate through scenes and read full details

## 4. Generate Keyframes (2 min, optional)

Once scenes are generated:

1. Click **"Phase 2: Keyframes"** button in the left sidebar
2. On the storyboard page, click **"Generate Keyframes"**
3. Imagen generates visual keyframes for each scene
4. View the storyboard grid as images appear
5. Click any keyframe to see full details and image prompt

## 5. Generate Videos (2 min, optional)

Once keyframes are done:

1. Click **"Phase 3: Videos"** button
2. Click **"Generate Videos"**
3. Page auto-refreshes every 5 seconds
4. Watch the video player appear as clips are ready
5. Press play to view your AI-generated video

## 6. Review & Approve (1 min, optional)

Once videos are ready:

1. Click **"Phase 4: Approve"** button
2. See quality scores for each scene
3. Scenes with score >= 70 are auto-approved
4. Once all approved, you can export

## Key Buttons Location

```
Projects Page
    ↓
Click "Create Project" (top right)
    ↓
[New Project Form]
    ↓
[Project Detail Page]
    ├─ LEFT SIDEBAR:
    │  ├─ Story Input Form
    │  ├─ Phase Navigation Buttons
    │  │  ├─ Phase 1: Story
    │  │  ├─ Phase 2: Keyframes
    │  │  ├─ Phase 3: Videos
    │  │  └─ Phase 4: Approve
    │  └─ Original Story View
    │
    └─ MAIN AREA:
       ├─ Scene Viewer (Phase 1)
       ├─ Expanded Story (Phase 1)
```

## Testing Tips

### Quick Test Story (30 seconds to scenes)

```
A detective arrives at a crime scene. The victim is a famous 
artist. Clues lead to a hidden studio. A shocking discovery 
changes everything. Justice prevails.
```

### Story with Rich Description (better results)

```
The morning mist clung to the Victorian mansion as Detective 
Sarah approached the wrought-iron gates. Inside, the body of 
renowned sculptor Marcus Chen lay draped beneath a velvet cloth. 
His studio, once filled with vibrant works, now felt cold and 
empty. A cryptic note was found clutched in his hand. As Sarah 
examined the studio walls, she discovered hidden sketches 
revealing a conspiracy that reached into the highest circles of 
the art world.
```

## What Happens Behind the Scenes

### Phase 1 (Story Generation)
```
Your Story → Gemini (Expand & Structure) → 
JSON Scenes → Firestore Storage → Scene Viewer UI
```

### Phase 2 (Keyframes)
```
Scene Details → Gemini (Create Image Prompt) → 
Imagen (Generate) → GCS Upload → Storyboard Grid
```

### Phase 3 (Videos)
```
Scene + Keyframe → Gemini (Motion Prompt) → 
Veo (Generate) → GCS Upload → Video Player
```

### Phase 4 (Approval)
```
All Scenes → Critic Agent (Evaluate) → 
Quality Scores → Approval Dashboard
```

## Monitoring Progress

**Scenes Page** shows real-time status:
- Total scenes count
- Keyframes generated (Phase 2)
- Videos ready (Phase 3)
- Approval status (Phase 4)

**Auto-refresh** enabled during generation:
- Every 2 seconds during story generation
- Every 5 seconds during video generation

## Common Questions

### How long does story generation take?
**30 seconds - 2 minutes** depending on story length

### How long for keyframes?
**~30 seconds per scene** (depends on Imagen quota)

### How long for videos?
**Queued asynchronously** - can take 5-10 minutes per scene

### Can I see logs?
Yes! Terminal shows `[v0]` prefixed logs:
```
[v0] Starting story generation for project: ...
[v0] Generated 8 scenes successfully
[v0] Uploading keyframe to GCS
```

### What if something fails?
Check the error message in the UI. Common issues:
- **Story too short**: Minimum 10 characters
- **Quota exceeded**: Wait a few hours (Imagen has daily limits)
- **Network error**: Check GCP credentials and API status

## Architecture at a Glance

```
┌─────────────────────────────────────────┐
│        Next.js 16 Frontend              │
│  (Story Input, Scene Viewer, Video UI)  │
└──────────────┬──────────────────────────┘
               │
        ┌──────┴──────┐
        │             │
   Firestore      Genkit Flows
   (Data Store)   (AI Orchestration)
        │             │
        └──────┬──────┘
               │
    ┌──────────┼──────────┐
    │          │          │
 Gemini     Imagen      Veo
 (Text)    (Images)  (Videos)
```

## Next Steps

1. ✅ Create a project
2. ✅ Generate a story
3. ✅ Generate keyframes (optional)
4. ✅ Generate videos (optional)
5. ✅ Review and approve (optional)

For **Phase 5** (voiceover, music, export), see `README.md`

For **advanced configuration**, see `IMPLEMENTATION_SUMMARY.md`

---

**That's it! You now have a working AI film generation pipeline.**

Start simple, iterate, and watch your stories come to life. 🎬
