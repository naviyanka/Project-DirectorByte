import { z } from 'zod';

// ============================================================================
// PHASE 1: Core Story Engine
// ============================================================================

export const SceneSchema = z.object({
  id: z.string().optional(),
  sceneIndex: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().min(1),
  duration: z.number().positive(), // in seconds
  emotions: z.array(z.string()).optional(),
  cinematography: z.string().optional(),
  visualContext: z.string().optional(), // Continuity: context for this specific shot
  continuityNotes: z.string().optional(), // Continuity: how it connects to previous/next
  // Phase 2
  keyframeUrl: z.string().url().optional(),
  keyframePrompt: z.string().optional(),
  // Phase 3
  videoUrl: z.string().url().optional(),
  videoStatus: z.enum(['pending', 'generating', 'completed', 'failed']).default('pending'),
  videoError: z.string().optional(),
  motionPrompt: z.string().optional(),
  // Phase 4
  qualityScore: z.number().min(0).max(100).optional(),
  qualityNotes: z.string().optional(),
  approvalStatus: z.enum(['pending', 'approved', 'revision']).default('pending'),
});

export type Scene = z.infer<typeof SceneSchema>;

export const ProjectSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  originalStory: z.string().min(1),
  storyExpansion: z.string().optional(),
  visualStyleGuide: z.string().optional(), // Global Continuity Engine
  targetDuration: z.number().int().default(60), // Target duration in seconds (default 1 min)
  language: z.string().default('English'), // Output language for narration
  userId: z.string(),
  status: z
    .enum(['draft', 'story-generated', 'keyframes-generated', 'videos-generated', 'completed'])
    .default('draft'),
  createdAt: z.date(),
  updatedAt: z.date(),
  // Phase 2-4
  sceneCount: z.number().int().positive().default(0),
  completedScenes: z.number().int().default(0),
  // Phase 5
  voiceoverUrl: z.string().url().optional(),
  subtitlesUrl: z.string().url().optional(),
  musicUrl: z.string().url().optional(),
  thumbnailUrl: z.string().url().optional(),
  finalVideoUrl: z.string().url().optional(),
  transcoderJobId: z.string().optional(), // Tracking the GCP Transcoder job
  exportProgress: z.number().min(0).max(100).default(0), // Real-time render progress
  exportStatus: z.enum(['pending', 'ready', 'exporting', 'exported', 'failed']).default('pending'),
});

export type Project = z.infer<typeof ProjectSchema>;

// ============================================================================
// PHASE 2: Keyframe Engine
// ============================================================================

export const KeyframeJobSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  sceneId: z.string(),
  status: z.enum(['pending', 'generating', 'completed', 'failed']),
  prompt: z.string(),
  imageUrl: z.string().url().optional(),
  error: z.string().optional(),
  createdAt: z.date(),
  completedAt: z.date().optional(),
  retries: z.number().int().default(0),
});

export type KeyframeJob = z.infer<typeof KeyframeJobSchema>;

// ============================================================================
// PHASE 3: Video Generation
// ============================================================================

export const VideoJobSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  sceneId: z.string(),
  status: z.enum(['pending', 'generating', 'completed', 'failed']),
  motionPrompt: z.string(),
  videoUrl: z.string().url().optional(),
  error: z.string().optional(),
  createdAt: z.date(),
  completedAt: z.date().optional(),
  retries: z.number().int().default(0),
  estimatedDuration: z.number().optional(),
});

export type VideoJob = z.infer<typeof VideoJobSchema>;

export const PubSubJobSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  sceneId: z.string(),
  jobType: z.enum(['image-generation', 'video-generation', 'quality-review']),
  status: z.enum(['queued', 'processing', 'completed', 'failed']),
  data: z.record(z.any()),
  createdAt: z.date(),
  updatedAt: z.date(),
  retries: z.number().int().default(0),
  maxRetries: z.number().int().default(3),
});

export type PubSubJob = z.infer<typeof PubSubJobSchema>;

// ============================================================================
// PHASE 4: Autonomous Pipeline
// ============================================================================

export const QualityReviewSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  sceneId: z.string(),
  storyCoherence: z.number().min(0).max(100),
  visualConsistency: z.number().min(0).max(100),
  pacing: z.number().min(0).max(100),
  overallScore: z.number().min(0).max(100),
  notes: z.string(),
  approved: z.boolean(),
  revisionNotes: z.string().optional(),
  createdAt: z.date(),
});

export type QualityReview = z.infer<typeof QualityReviewSchema>;

// ============================================================================
// PHASE 5: AI Film Studio
// ============================================================================

export const ExportPackageSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  status: z.enum(['pending', 'ready', 'exported']),
  videoUrl: z.string().url(),
  subtitlesUrl: z.string().url().optional(),
  audioTracks: z
    .array(
      z.object({
        type: z.enum(['voiceover', 'music', 'sfx']),
        url: z.string().url(),
      })
    )
    .optional(),
  thumbnailUrl: z.string().url().optional(),
  metadata: z.object({
    title: z.string(),
    duration: z.number(),
    frameRate: z.number(),
    resolution: z.string(),
  }),
  createdAt: z.date(),
  exportedAt: z.date().optional(),
});

export type ExportPackage = z.infer<typeof ExportPackageSchema>;
