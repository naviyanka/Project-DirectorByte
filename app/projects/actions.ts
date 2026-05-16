'use server';

import {
  createProject,
  getProject,
  listProjectsByUser,
  updateProject,
  deleteProject,
  createScene,
  listScenesByProject,
  updateScene,
} from '@/lib/db/queries';
import { Scene, Project } from '@/lib/db/schemas';
import { storyGenerationFlow } from '@/lib/genkit/story-flow';
import { revalidatePath } from 'next/cache';

/**
 * Create a new project
 */
export async function createProjectAction(
  userId: string,
  title: string,
  description: string,
  story: string,
  targetDuration: number = 60,
  language: string = 'English'
): Promise<{ id: string; error?: string }> {
  try {
    if (!title.trim()) {
      return { id: '', error: 'Project title is required' };
    }

    if (!story.trim()) {
      return { id: '', error: 'Story is required' };
    }

    const projectId = await createProject({
      title: title.trim(),
      description: description.trim(),
      originalStory: story.trim(),
      targetDuration,
      language,
      userId,
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date(),
      sceneCount: 0,
      completedScenes: 0,
      exportStatus: 'pending',
      exportProgress: 0,
    } as Omit<Project, 'id'>);

    console.log(`[v0] Created project: ${projectId}`);
    return { id: projectId };
  } catch (error) {
    console.error('[v0] Error creating project:', error);
    return { id: '', error: 'Failed to create project' };
  }
}

/**
 * Get a project with all its scenes
 */
export async function getProjectAction(
  projectId: string
): Promise<{ project: Project | null; scenes: Scene[]; error?: string }> {
  try {
    const project = await getProject(projectId);

    if (!project) {
      return { project: null, scenes: [], error: 'Project not found' };
    }

    const scenes = await listScenesByProject(projectId);

    return { project, scenes };
  } catch (error) {
    console.error('[v0] Error fetching project:', error);
    return { project: null, scenes: [], error: 'Failed to fetch project' };
  }
}

/**
 * List all projects for a user
 */
export async function listProjectsAction(userId: string): Promise<{ projects: Project[]; error?: string }> {
  try {
    const projects = await listProjectsByUser(userId);
    return { projects };
  } catch (error) {
    console.error('[v0] Error listing projects:', error);
    return { projects: [], error: 'Failed to list projects' };
  }
}

/**
 * Delete a project
 */
export async function deleteProjectAction(projectId: string): Promise<{ error?: string }> {
  try {
    await deleteProject(projectId);
    console.log(`[v0] Deleted project: ${projectId}`);
    return {};
  } catch (error) {
    console.error('[v0] Error deleting project:', error);
    return { error: 'Failed to delete project' };
  }
}

/**
 * Generate story and create scenes
 */
export async function generateStoryAction(
  projectId: string,
  story: string
): Promise<{ success: boolean; sceneCount?: number; error?: string }> {
  try {
    console.log(`[v0] Starting story generation for project: ${projectId}`);
    
    const project = await getProject(projectId);
    if (!project) throw new Error('Project not found');

    // Call the Genkit flow with target duration and language
    const result = await storyGenerationFlow({ 
        story, 
        targetDuration: project.targetDuration || 60,
        language: project.language || 'English'
    });

    console.log(`[v0] Story expansion complete. Generated ${result.scenes.length} scenes`);

    // Update project with expansion and visual bible
    await updateProject(projectId, {
      storyExpansion: result.expansion,
      visualStyleGuide: result.visualStyleGuide,
      status: 'story-generated' as const,
      sceneCount: result.scenes.length,
    });

    // Create scenes in Firestore
    for (const sceneData of result.scenes) {
      await createScene(projectId, sceneData);
    }

    revalidatePath(`/projects/${projectId}`);
    return {
      success: true,
      sceneCount: result.scenes.length,
    };
  } catch (error) {
    console.error('[v0] Error generating story:', error);
    await updateProject(projectId, { status: 'draft' as const });
    return {
      success: false,
      error: `Failed to generate story: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Update a scene
 */
export async function updateSceneAction(
  projectId: string,
  sceneId: string,
  updates: Partial<Scene>
): Promise<{ error?: string }> {
  try {
    await updateScene(projectId, sceneId, updates);
    revalidatePath(`/projects/${projectId}`);
    return {};
  } catch (error) {
    console.error('[v0] Error updating scene:', error);
    return { error: 'Failed to update scene' };
  }
}
