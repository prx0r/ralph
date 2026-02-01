/**
 * MoltAgent Self-Design Pipeline
 * Agents can design their own visual representation
 */

export interface AvatarConfig {
  /** Agent's personality/name for image prompt engineering */
  identity: {
    name: string;
    role: string;
    personality: string[];
    appearance_hints: string[];
  };
  /** Visual style preferences */
  style?: {
    art_style?: 'photorealistic' | 'anime' | '3d_render' | 'illustration';
    lighting?: 'studio' | 'natural' | 'dramatic' | 'soft';
    background?: 'solid' | 'gradient' | 'environmental' | 'transparent';
  };
  /** Generation options */
  options?: {
    image_size?: '1024x1024' | '1024x768' | '768x1024';
    video_resolution?: '480p' | '720p';
    video_frames?: number;
    lip_sync_quality?: 'fast' | 'balanced' | 'quality';
  };
}

export interface PipelineResult {
  image_url?: string;
  video_url?: string;
  final_video_url?: string;
  metadata: {
    imagePrompt: string;
    videoPrompt: string;
    processing_time: number;
  };
}

export class SelfDesignPipeline {
  private apiKey: string;
  private endpoints = {
    huanyin: 'https://chutes-hunyuan-image-3.chutes.ai/generate',
    wan22: 'https://chutes-wan-2-2-i2v-14b-fast.chutes.ai/generate',
    musetalk: 'https://chutes-musetalk.chutes.ai/generate'
  };

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Generate avatar image from agent's identity
   */
  private async generateImage(prompt: string, options: any): Promise<Blob> {
    const response = await fetch(this.endpoints.huanyin, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt,
        size: options.size || '1024x1024',
        steps: options.steps || 20
      })
    });

    if (!response.ok) {
      throw new Error(`Image generation failed: ${response.status}`);
    }

    return response.blob();
  }

  /**
   * Convert image to animated video
   */
  private async imageToVideo(
    imageB64: string,
    prompt: string,
    options: any
  ): Promise<Blob> {
    const response = await fetch(this.endpoints.wan22, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt,
        image: imageB64,
        fps: options.fps || 16,
        frames: options.frames || 81,
        resolution: options.resolution || '480p',
        fast: options.fast !== false,
        guidance_scale: options.guidance_scale || 1
      })
    });

    if (!response.ok) {
      throw new Error(`Video generation failed: ${response.status}`);
    }

    return response.blob();
  }

  /**
   * Apply lip sync to video
   */
  private async lipSync(
    videoB64: string,
    audioB64: string,
    options: any
  ): Promise<Blob> {
    const response = await fetch(this.endpoints.musetalk, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        video_input: videoB64,
        audio_input: audioB64,
        fps: options.fps || 25,
        batch_size: options.batch_size || 8,
        extra_margin: options.extra_margin || 10,
        parsing_mode: options.parsing_mode || 'jaw'
      })
    });

    if (!response.ok) {
      throw new Error(`Lip sync failed: ${response.status}`);
    }

    return response.blob();
  }

  /**
   * Engineer prompts from agent config
   */
  private engineerPrompts(config: AvatarConfig): {
    imagePrompt: string;
    videoPrompt: string;
  } {
    const { identity, style = {} } = config;

    // Build image prompt
    const stylePrefix = style.art_style || 'photorealistic';
    const lighting = style.lighting || 'studio';
    const bg = style.background || 'solid';

    const appearanceStr = identity.appearance_hints.join(', ');
    const personalityStr = identity.personality.slice(0, 2).join(', ');

    const imagePrompt = `${stylePrefix} portrait of ${identity.name}, ${identity.role}. ` +
      `Appearance: ${appearanceStr}. ` +
      `Personality: ${personalityStr}. ` +
      `${lighting} lighting, ${bg} background, ` +
      `high quality, detailed, professional headshot, facing camera, neutral expression suitable for lip sync`;

    // Build video prompt
    const videoPrompt = `${identity.name}, ${identity.role}, speaking naturally with subtle ` +
      `head movements and facial expressions. ${personalityStr} demeanor. ` +
      `Maintains eye contact with camera. Natural talking motion.`;

    return { imagePrompt, videoPrompt };
  }

  /**
   * Full self-design pipeline
   * Agent designs itself from config
   */
  async designYourself(
    config: AvatarConfig,
    audioB64: string
  ): Promise<PipelineResult> {
    const startTime = Date.now();

    // Generate prompts
    const { imagePrompt, videoPrompt } = this.engineerPrompts(config);

    // Step 1: Generate image
    const imageBlob = await this.generateImage(imagePrompt, {
      size: config.options?.image_size || '1024x1024'
    });

    // Convert to base64
    const arrayBuffer = await imageBlob.arrayBuffer();
    const imageB64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

    // Step 2: Image to video
    const videoBlob = await this.imageToVideo(imageB64, videoPrompt, {
      resolution: config.options?.video_resolution || '480p',
      frames: config.options?.video_frames || 81
    });

    // Convert video to base64
    const videoArrayBuffer = await videoBlob.arrayBuffer();
    const videoB64 = btoa(String.fromCharCode(...new Uint8Array(videoArrayBuffer)));

    // Step 3: Lip sync
    const finalBlob = await this.lipSync(videoB64, audioB64, {
      batch_size: config.options?.lip_sync_quality === 'quality' ? 4 : 8
    });

    const processing_time = (Date.now() - startTime) / 1000;

    return {
      final_video_url: URL.createObjectURL(finalBlob),
      metadata: {
        imagePrompt,
        videoPrompt,
        processing_time
      }
    };
  }
}
