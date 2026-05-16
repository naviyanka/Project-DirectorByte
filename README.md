# DirectorByte - AI Film Generation Platform

A comprehensive, end-to-end AI film production pipeline that transforms stories into complete films. Built with Next.js 16, Genkit, Google Vertex AI, and Firebase.

## Project Overview

DirectorByte is a sophisticated 5-phase autonomous film generation system:

1. **Phase 1: Core Story Engine** - Story input → Gemini expansion → Structured scenes → Firestore → UI
2. **Phase 2: Keyframe Engine** - Scenes → Image prompts → Imagen generation → Storyboard UI
3. **Phase 3: Video Generation** - Scenes + keyframes → Motion prompts → Veo videos → Async queue
4. **Phase 4: Autonomous Pipeline** - Event-driven orchestration with critic agent & quality review
5. **Phase 5: AI Film Studio** - Voiceover, subtitles, music, thumbnails, approval, export

## Tech Stack

- **Frontend**: Next.js 16 + React 19 + TypeScript
- **AI/ML**: 
  - Genkit (orchestration framework)
  - Google Gemini 2.0 Flash (text generation)
  - Google Imagen (image generation)
  - Google Veo (video generation)
  - Google Vertex AI (inference API)
- **Database**: Firebase Firestore
- **Storage**: Google Cloud Storage (GCS)
- **Messaging**: Google Cloud Pub/Sub
- **Styling**: Tailwind CSS + shadcn/ui

## Project Structure

```
directorbyte/
├── app/
│   ├── page.tsx                          # Redirect to /projects
│   ├── projects/
│   │   ├── page.tsx                      # Projects list & home
│   │   ├── new/
│   │   │   └── page.tsx                  # Create new project
│   │   ├── actions.ts                    # Server actions (CRUD)
│   │   └── [id]/
│   │       ├── page.tsx                  # Project detail (Phase 1)
│   │       ├── keyframe-actions.ts       # Keyframe generation actions
│   │       ├── video-actions.ts          # Video generation actions
│   │       ├── storyboard/
│   │       │   └── page.tsx              # Phase 2 (Storyboard UI)
│   │       ├── video/
│   │       │   └── page.tsx              # Phase 3 (Video generation)
│   │       └── approve/
│   │           └── page.tsx              # Phase 4 (Approval dashboard)
│   ├── globals.css                       # Tailwind styles
│   └── layout.tsx                        # Root layout
├── lib/
│   ├── genkit/
│   │   ├── story-flow.ts                 # Phase 1B (Gemini story expansion)
│   │   ├── prompt-agents.ts              # Prompt generation agents
│   │   ├── imagen-flow.ts                # Phase 2B (Imagen keyframes)
│   │   ├── veo-flow.ts                   # Phase 3B (Veo videos)
│   │   └── critic-agent.ts               # Phase 4B (Quality review)
│   ├── firebase/
│   │   └── admin.ts                      # Firebase Admin SDK setup
│   ├── gcp/
│   │   ├── vertex-ai.ts                  # Vertex AI clients
│   │   ├── storage.ts                    # Cloud Storage utilities
│   │   └── pubsub.ts                     # Pub/Sub utilities
│   ├── db/
│   │   ├── schemas.ts                    # Firestore data types (Zod)
│   │   └── queries.ts                    # Firestore CRUD helpers
│   └── utils/
├── components/
│   ├── story-input-form.tsx              # Phase 1C (Story input)
│   ├── scene-viewer.tsx                  # Phase 1C (Scene display)
│   ├── scene-card.tsx                    # Scene card component
│   ├── storyboard-grid.tsx               # Phase 2C (Keyframe grid)
│   ├── video-player.tsx                  # Phase 3 (Video player)
│   └── ui/                               # shadcn/ui components
├── public/                               # Static assets
├── service-account.json                  # GCP service account credentials
├── .env.local                            # Environment configuration
├── genkit.config.ts                      # Genkit configuration
├── next.config.ts                        # Next.js configuration
├── tsconfig.json                         # TypeScript configuration
└── package.json                          # Dependencies

```

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)
- GCP project with APIs enabled:
  - Vertex AI API
  - Firestore API
  - Cloud Storage API
  - Cloud Pub/Sub API
- Service account with appropriate roles

### Installation

1. **Clone and install dependencies**:
   ```bash
   pnpm install
   ```

2. **Set up environment variables** (`.env.local`):
   ```
   GOOGLE_CLOUD_PROJECT=your-gcp-project-id
   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
   FIREBASE_PROJECT_ID=your-firebase-project-id
   FIREBASE_STORAGE_BUCKET=your-firebase-bucket
   GCS_KEYFRAMES_BUCKET=your-keyframes-bucket
   GCS_VIDEOS_BUCKET=your-videos-bucket
   GCS_OUTPUT_BUCKET=your-output-bucket
   VERTEX_AI_LOCATION=us-central1
   ```

3. **Add service account file**:
   ```bash
   # Copy your GCP service account JSON to the project root
   cp /path/to/service-account.json ./service-account.json
   ```

4. **Start development server**:
   ```bash
   pnpm dev
   ```

5. **Open browser**:
   ```
   http://localhost:3000
   ```

## Usage

### Creating a Project

1. Navigate to `/projects`
2. Click "Create Project"
3. Enter project title, description, and story
4. Submit to create and auto-redirect to project page

### Phase 1: Story Generation

On the project page:
1. Enter or paste story in the "Generate Story" form
2. Click "Generate Story & Scenes"
3. Wait for Gemini to expand the story and create scenes
4. View scenes in the Scene Viewer on the right

### Phase 2: Keyframe Generation

1. Click "Phase 2: Keyframes" button (appears after Phase 1)
2. Navigate to storyboard page
3. Click "Generate Keyframes"
4. Wait for Imagen to generate keyframe images for each scene
5. View storyboard grid with generated images

### Phase 3: Video Generation

1. Click "Phase 3: Videos" button (appears after Phase 2)
2. Click "Generate Videos"
3. Videos are queued in Pub/Sub for async generation
4. Page auto-refreshes to show progress
5. Watch video player once available

### Phase 4: Review & Approval

1. Click "Phase 4: Approve" button (appears after Phase 3)
2. Review quality scores and approval status for each scene
3. Scenes with score >= 70 are auto-approved
4. Once all scenes approved, proceed to export

## Key Features

### Story Expansion with Gemini
- Multi-step process: story input → expansion → scene breakdown → structured JSON
- Generates scene titles, descriptions, duration, emotions, cinematography notes
- All results stored in Firestore

### Image Generation with Imagen
- Converts scene descriptions to detailed image prompts
- Generates 16:9 aspect ratio keyframes
- Stores in GCS with URL in Firestore

### Video Generation with Veo
- Creates motion prompts from scenes and keyframes
- Generates video clips from images
- Async processing via Pub/Sub for scalability
- Tracks status in Firestore

### Quality Review Pipeline
- Critic agent evaluates each scene
- Scores: Story Coherence, Visual Consistency, Pacing (0-100)
- Auto-approval for scores >= 70
- Quality metadata stored per scene

### Real-time Updates
- Firestore listeners for live UI updates
- Auto-refresh on generation completion
- Progress tracking via Pub/Sub status

## Firestore Schema

### Collections

**projects/**
- `id`: Project UUID
- `title`: Project name
- `description`: Optional description
- `originalStory`: User-provided story
- `storyExpansion`: Gemini-expanded narrative
- `userId`: Owner user ID
- `status`: 'draft' | 'story-generated' | 'keyframes-generated' | 'videos-generated' | 'completed'
- `createdAt`, `updatedAt`: Timestamps
- `sceneCount`: Total scenes
- `completedScenes`: Finished processing count

**projects/{projectId}/scenes/**
- `sceneIndex`: 1-based scene number
- `title`: Scene name
- `description`: Scene narrative
- `duration`: Seconds (int)
- `emotions`: Array of emotion tags
- `cinematography`: Camera/lighting directions
- `keyframeUrl`: GCS URL to image (Phase 2)
- `keyframePrompt`: Image generation prompt
- `videoUrl`: GCS URL to video (Phase 3)
- `videoStatus`: 'pending' | 'generating' | 'completed' | 'failed'
- `motionPrompt`: Video generation prompt
- `qualityScore`: 0-100 (Phase 4)
- `approvalStatus`: 'pending' | 'approved' | 'revision'

**quality_reviews/**
- `projectId`, `sceneId`: References
- `storyCoherence`, `visualConsistency`, `pacing`: 0-100 scores
- `overallScore`: Average of three
- `notes`: Review commentary
- `approved`: Boolean
- `revisionNotes`: Optional feedback
- `createdAt`: Timestamp

## API Routes & Server Actions

### Project Management (`app/projects/actions.ts`)
- `createProjectAction()` - Create new project
- `getProjectAction()` - Fetch project + scenes
- `listProjectsAction()` - User's projects
- `deleteProjectAction()` - Delete project
- `generateStoryAction()` - Trigger Phase 1B
- `updateSceneAction()` - Update scene metadata

### Keyframe Generation (`app/projects/[id]/keyframe-actions.ts`)
- `generateKeyframesAction()` - Batch keyframe generation

### Video Generation (`app/projects/[id]/video-actions.ts`)
- `generateVideosAction()` - Batch video generation with Pub/Sub queueing

## Environment & Deployment

### Required GCP APIs

Enable in Google Cloud Console:
```
- Vertex AI API
- Cloud Firestore API
- Cloud Storage API
- Cloud Pub/Sub API
```

### Service Account Permissions

Assign roles to service account:
- `roles/aiplatform.user` - Vertex AI access
- `roles/datastore.user` - Firestore access
- `roles/storage.objectAdmin` - GCS access
- `roles/pubsub.editor` - Pub/Sub access

### Deployment to Vercel

1. Connect GitHub repository to Vercel
2. Add environment variables in project settings
3. Deploy branch - Next.js will auto-detect
4. Background jobs can run on Cloud Run

### Local Development Firestore

For local testing with Firestore emulator:
```bash
gcloud beta emulators firestore start
export FIRESTORE_EMULATOR_HOST=localhost:8080
```

## Development Workflow

### Running Tests

```bash
# Unit tests for Genkit flows
pnpm test lib/genkit

# Integration tests
pnpm test:integration

# E2E tests
pnpm test:e2e
```

### Code Style

- ESLint + Prettier configured
- TypeScript strict mode enabled
- Zod for runtime type validation

```bash
pnpm lint
pnpm format
```

### Debugging

Enable debug logs:
```bash
export DEBUG=directorbyte:*
pnpm dev
```

Check `/logs` for runtime errors and flow execution traces.

## Future Enhancements

### Phase 5 Implementation
- Voiceover generation with Cloud Text-to-Speech
- Subtitle generation with SRT/VTT support
- Music selection and integration
- Custom thumbnail generation
- Multi-format export (MP4, WebM, etc.)

### Scaling & Performance
- Parallel video generation with Pub/Sub workers
- Caching layer with Redis (Upstash)
- Video transcoding pipeline
- CDN distribution for generated assets

### User Features
- Project collaboration & sharing
- Custom style guidelines per project
- Template library for quick starts
- Analytics dashboard
- Webhook support for external integrations

## Troubleshooting

### Gemini API Errors
- Verify Vertex AI API is enabled
- Check service account permissions
- Ensure story text is >= 10 characters

### Imagen Generation Fails
- Confirm image generation quota
- Check prompt length (max 4000 chars)
- Verify GCS buckets exist and are accessible

### Videos Not Generating
- Check Pub/Sub topic exists
- Verify Cloud Run worker subscribed
- Monitor Cloud Logging for job errors

### Firestore Quota Exceeded
- Review write operations per second
- Batch updates when possible
- Consider sharding collection if needed

## Support & Documentation

- **Genkit Docs**: https://genkit.dev
- **Vertex AI**: https://cloud.google.com/vertex-ai/docs
- **Firebase**: https://firebase.google.com/docs
- **Next.js 16**: https://nextjs.org/docs
- **TypeScript**: https://www.typescriptlang.org/docs

## License

MIT

## Credits

Built with DirectorByte framework. Powered by Google Cloud AI.
