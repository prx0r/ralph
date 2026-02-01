/**
 * React hook for MoltAgent Self-Design
 * Allows agents to design their own avatars in React apps
 */

import { useState, useCallback } from 'react';
import { SelfDesignPipeline, AvatarConfig, PipelineResult } from '@molts/core';

interface UseSelfDesignOptions {
  apiKey: string;
  onProgress?: (step: 'image' | 'video' | 'lipsync', progress: number) => void;
  onError?: (error: Error) => void;
}

interface UseSelfDesignReturn {
  /** Start the self-design process */
  design: (config: AvatarConfig, audioFile: File) => Promise<void>;
  /** Current status */
  status: 'idle' | 'generating_image' | 'generating_video' | 'applying_lipsync' | 'completed' | 'error';
  /** Progress percentage (0-100) */
  progress: number;
  /** Result when complete */
  result: PipelineResult | null;
  /** Error if failed */
  error: Error | null;
  /** Whether currently processing */
  isDesigning: boolean;
}

export function useSelfDesign(options: UseSelfDesignOptions): UseSelfDesignReturn {
  const [status, setStatus] = useState<UseSelfDesignReturn['status']>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const pipeline = new SelfDesignPipeline(options.apiKey);

  const design = useCallback(async (config: AvatarConfig, audioFile: File) => {
    setStatus('generating_image');
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      // Convert audio file to base64
      const audioB64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(audioFile);
      });

      // Start pipeline with progress updates
      options.onProgress?.('image', 10);

      const designPromise = pipeline.designYourself(config, audioB64);

      // Simulate progress (actual API doesn't support streaming progress)
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev < 30) {
            setStatus('generating_image');
            return prev + 2;
          } else if (prev < 60) {
            setStatus('generating_video');
            options.onProgress?.('video', prev);
            return prev + 1;
          } else if (prev < 90) {
            setStatus('applying_lipsync');
            options.onProgress?.('lipsync', prev);
            return prev + 1;
          }
          return prev;
        });
      }, 1000);

      const result = await designPromise;

      clearInterval(progressInterval);
      setProgress(100);
      setStatus('completed');
      setResult(result);

    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      setStatus('error');
      options.onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  }, [pipeline, options]);

  return {
    design,
    status,
    progress,
    result,
    error,
    isDesigning: status !== 'idle' && status !== 'completed' && status !== 'error'
  };
}

// Usage example in component:
/*
function AgentCreator() {
  const { design, status, progress, result, isDesigning } = useSelfDesign({
    apiKey: process.env.REACT_APP_CHUTES_API_KEY!,
    onProgress: (step, p) => console.log(`${step}: ${p}%`),
    onError: (err) => console.error('Design failed:', err)
  });

  const handleCreate = async () => {
    const config: AvatarConfig = {
      identity: {
        name: 'MyBot',
        role: 'AI Assistant',
        personality: ['helpful'],
        appearance_hints: ['friendly face']
      }
    };

    const audioFile = document.getElementById('audio').files[0];
    await design(config, audioFile);
  };

  return (
    <div>
      {isDesigning && <ProgressBar value={progress} />}
      {status === 'completed' && <video src={result?.final_video_url} controls />}
      <button onClick={handleCreate} disabled={isDesigning}>
        Design My Avatar
      </button>
    </div>
  );
}
*/
