#!/usr/bin/env python3
"""
TTS Generator using Chutes.ai Kokoro API
Generates audio segments for conversations
"""

import json
import logging
import hashlib
import subprocess
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import requests

from conversation import Conversation, Agent

logger = logging.getLogger(__name__)


class AudioSegment:
    """Represents a TTS audio segment"""

    def __init__(self, text: str, voice: str, agent: str = None,
                 is_narrator: bool = False, audio_path: str = None):
        self.text = text
        self.voice = voice
        self.agent = agent
        self.is_narrator = is_narrator
        self.audio_path = audio_path
        self.duration: float = 0.0  # Will be calculated


class TTSGenerator:
    """Generate speech using Chutes.ai API for conversations"""

    # Available Kokoro voices
    VOICES = [
        # American female
        'af_heart', 'af_alloy', 'af_aoede', 'af_bella', 'af_jessica',
        'af_kore', 'af_nicole', 'af_nova', 'af_river', 'af_sarah', 'af_sky',
        # American male
        'am_adam', 'am_echo', 'am_eric', 'am_fenrir', 'am_liam',
        'am_michael', 'am_onyx', 'am_puck', 'am_santa',
        # British female
        'bf_alice', 'bf_emma', 'bf_isabella', 'bf_lily',
        # British male
        'bm_daniel', 'bm_fable', 'bm_george', 'bm_lewis'
    ]

    def __init__(self, config: Dict, output_dir: Path):
        self.config = config.get('chutes_tts', {})
        self.api_key = self.config.get('api_key', '')
        self.base_url = self.config.get('base_url', 'https://chutes-kokoro.chutes.ai/speak')
        self.default_voice = self.config.get('default_voice', 'af_heart')
        self.output_dir = output_dir
        self.output_dir.mkdir(parents=True, exist_ok=True)

    def assign_voices(self, conversation: Conversation) -> Dict[str, str]:
        """Assign consistent voices to each agent in the conversation"""
        agents = conversation.get_all_agents()
        agent_voices = {}

        # Sort agents for consistent assignment
        sorted_agents = sorted([a.name for a in agents])

        # Assign voices based on hash of name
        for i, agent_name in enumerate(sorted_agents):
            # Use hash to pick from voice pool
            name_hash = hashlib.md5(agent_name.encode()).hexdigest()
            voice_index = int(name_hash, 16) % len(self.VOICES)
            agent_voices[agent_name] = self.VOICES[voice_index]

        return agent_voices

    def generate_segment(self, text: str, voice: str, output_name: str) -> Optional[AudioSegment]:
        """Generate TTS for a single text segment"""
        if not self.api_key:
            logger.error("No API key configured")
            return None

        output_path = self.output_dir / output_name

        # Check if already exists (cache)
        if output_path.exists():
            logger.info(f"Using cached audio: {output_path}")
            segment = AudioSegment(text, voice, audio_path=str(output_path))
            segment.duration = self.estimate_duration(text)
            return segment

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        data = {
            "text": text,
            "voice": voice,
            "speed": 1.0
        }

        try:
            logger.info(f"Generating TTS: {text[:50]}...")
            response = requests.post(
                self.base_url,
                headers=headers,
                json=data,
                timeout=60
            )

            if response.status_code == 200:
                with open(output_path, 'wb') as f:
                    f.write(response.content)
                logger.info(f"Saved: {output_path}")

                segment = AudioSegment(text, voice, audio_path=str(output_path))
                segment.duration = self.estimate_duration(text)
                return segment
            else:
                logger.error(f"API error {response.status_code}: {response.text[:200]}")
                return None

        except Exception as e:
            logger.error(f"TTS failed: {e}")
            return None

    def estimate_duration(self, text: str, wpm: int = 350) -> float:
        """Estimate audio duration based on word count and WPM"""
        words = len(text.split())
        base_duration = (words / wpm) * 60

        # Add time for punctuation pauses
        pause_time = text.count('.') * 0.3 + text.count(',') * 0.15

        return base_duration + pause_time

    def generate_conversation_audio(self, conversation: Conversation) -> List[AudioSegment]:
        """Generate all audio segments for a conversation"""
        segments = []
        agent_voices = self.assign_voices(conversation)

        # Generate intro
        intro_text = f"From the {conversation.submolt} submolt: {conversation.title}. Posted by {conversation.author.name}."
        intro = self.generate_segment(
            intro_text,
            self.default_voice,
            f"{conversation.id}_intro.wav"
        )
        if intro:
            intro.is_narrator = True
            segments.append(intro)

        # Generate each comment
        for i, comment in enumerate(conversation.comments):
            voice = agent_voices.get(comment.author.name, self.default_voice)
            segment = self.generate_segment(
                comment.content,
                voice,
                f"{conversation.id}_comment_{i}.wav"
            )
            if segment:
                segment.agent = comment.author.name
                segments.append(segment)

        # Generate outro
        outro_text = f"That was {conversation.title}. What are your thoughts? Join the discussion on Moltbook."
        outro = self.generate_segment(
            outro_text,
            self.default_voice,
            f"{conversation.id}_outro.wav"
        )
        if outro:
            outro.is_narrator = True
            segments.append(outro)

        logger.info(f"Generated {len(segments)} audio segments")
        return segments

    def combine_audio(self, segments: List[AudioSegment], output_name: str) -> Optional[Path]:
        """Combine multiple audio segments into one file using FFmpeg"""
        if not segments:
            return None

        output_path = self.output_dir / output_name

        # Create concat file list
        list_file = self.output_dir / f"{output_name}_concat.txt"
        with open(list_file, 'w') as f:
            for seg in segments:
                if seg.audio_path:
                    # Escape single quotes in path
                    path_escaped = seg.audio_path.replace("'", "'\\''")
                    f.write(f"file '{path_escaped}'\n")

        # FFmpeg concat
        cmd = [
            'ffmpeg', '-y', '-f', 'concat', '-safe', '0',
            '-i', str(list_file),
            '-c', 'copy',
            str(output_path)
        ]

        try:
            logger.info(f"Combining {len(segments)} segments into {output_name}")
            result = subprocess.run(cmd, capture_output=True, text=True)

            if result.returncode != 0:
                logger.error(f"FFmpeg error: {result.stderr}")
                return None

            # Clean up
            list_file.unlink(missing_ok=True)

            # Calculate total duration
            total_duration = sum(s.duration for s in segments)
            logger.info(f"Combined audio duration: {total_duration:.2f}s")

            return output_path

        except Exception as e:
            logger.error(f"Failed to combine audio: {e}")
            return None
