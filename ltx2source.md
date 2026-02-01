import asyncio
import base64
import os
import uuid
import tempfile
from enum import Enum
from typing import Optional
from urllib.parse import urlparse

from loguru import logger
from pydantic import BaseModel, Field
from fastapi import Response, HTTPException, status
from chutes.image import Image as ChuteImage
from chutes.chute import Chute, NodeSelector


README_PATH = os.path.join(os.path.dirname(__file__), "LTX_README.md")
with open(README_PATH, "r", encoding="utf-8") as readme_file:
    LTX_README = readme_file.read()

LTX2_REPO_ID = "Lightricks/LTX-2"
LTX2_REPO_REV = "64f3f196f34e3deb03c85333ec34e4c9d9f82593"
LTX2_LORAS = {
    "canny-control": "Lightricks/LTX-2-19b-IC-LoRA-Canny-Control",
    "depth-control": "Lightricks/LTX-2-19b-IC-LoRA-Depth-Control",
    "detailer": "Lightricks/LTX-2-19b-IC-LoRA-Detailer",
    "pose-control": "Lightricks/LTX-2-19b-IC-LoRA-Pose-Control",
    "camera-dolly-in": "Lightricks/LTX-2-19b-LoRA-Camera-Control-Dolly-In",
    "camera-dolly-out": "Lightricks/LTX-2-19b-LoRA-Camera-Control-Dolly-Out",
    "camera-dolly-left": "Lightricks/LTX-2-19b-LoRA-Camera-Control-Dolly-Left",
    "camera-dolly-right": "Lightricks/LTX-2-19b-LoRA-Camera-Control-Dolly-Right",
    "camera-jib-down": "Lightricks/LTX-2-19b-LoRA-Camera-Control-Jib-Down",
    "camera-jib-up": "Lightricks/LTX-2-19b-LoRA-Camera-Control-Jib-Up",
    "camera-static": "Lightricks/LTX-2-19b-LoRA-Camera-Control-Static",
}
LTX2_LORA_REVISIONS = {
    "Lightricks/LTX-2-19b-IC-LoRA-Canny-Control": "28be96236294914042a1605f37e3f7812b45f43f",
    "Lightricks/LTX-2-19b-IC-LoRA-Depth-Control": "a0cbd62153a09d197d5c3d74efa804d7d60af44d",
    "Lightricks/LTX-2-19b-IC-LoRA-Detailer": "18e771387a5dc55a9e374cbe65fdf70d259466cb",
    "Lightricks/LTX-2-19b-IC-LoRA-Pose-Control": "ecdabfb03acd2e807c90ea260ccc136140e7ac80",
    "Lightricks/LTX-2-19b-LoRA-Camera-Control-Dolly-In": "cc976355a158a07fc70ec45ca961fa30661e80f9",
    "Lightricks/LTX-2-19b-LoRA-Camera-Control-Dolly-Out": "8e3560fdc7004a6d7a2dd29559fe73200357fbcc",
    "Lightricks/LTX-2-19b-LoRA-Camera-Control-Dolly-Left": "75cdba2244db6e2934d06095dd8bb6efa33006f6",
    "Lightricks/LTX-2-19b-LoRA-Camera-Control-Dolly-Right": "0c0a2f9fd886da63f5954b220de0d6f034f4056d",
    "Lightricks/LTX-2-19b-LoRA-Camera-Control-Jib-Down": "e468d94d6f30c601e4d7784adfa4aa8685de84b3",
    "Lightricks/LTX-2-19b-LoRA-Camera-Control-Jib-Up": "19d8f5528b15d3e153d8774fe8d36889714a4b41",
    "Lightricks/LTX-2-19b-LoRA-Camera-Control-Static": "ba623881aa5d59559a8b26c41beb4b28253b8cae",
}
IC_LORA_KEYS = {
    key for alias, repo_id in LTX2_LORAS.items() if "IC-LoRA" in repo_id for key in (alias, repo_id)
}
MAX_IMAGE_CONDITIONS = 8
MAX_NUM_FRAMES = 481
MAX_WORK_UNITS = 20000
MAX_INPUT_BYTES = 10 * 1024 * 1024
MAX_BASE64_CHARS = (MAX_INPUT_BYTES * 4) // 3 + 4
ENABLE_FP8 = False  # bf16 provides better quality; fits comfortably with inference_mode


class PipelineType(str, Enum):
    TWO_STAGE = "two_stage"
    DISTILLED = "distilled"
    IC_LORA = "ic_lora"
    KEYFRAME_INTERP = "keyframe_interp"


class LoraSpec(BaseModel):
    name: str
    strength: float = Field(default=1.0, ge=0.0, le=2.0)


class ImageConditioning(BaseModel):
    image_b64: Optional[str] = None
    image_url: Optional[str] = None
    frame_index: int = Field(default=0, ge=0)
    strength: float = Field(default=1.0, ge=0.0, le=2.0)


class GenerationInput(BaseModel):
    prompt: str
    negative_prompt: str = "low-res, morphing, distortion, warping, flicker, jitter, stutter, shaky camera, erratic motion, temporal artifacts, frame blending, low quality, jpeg artifacts"
    image_b64: Optional[str] = None
    image_url: Optional[str] = None
    image_frame_index: int = Field(default=0, ge=0)
    image_strength: float = Field(default=1.0, ge=0.0, le=2.0)
    images: list[ImageConditioning] = Field(default_factory=list)

    video_b64: Optional[str] = None
    video_url: Optional[str] = None
    video_strength: float = Field(default=1.0, ge=0.0, le=2.0)

    height: int = Field(default=512, ge=128, le=1920)
    width: int = Field(default=768, ge=128, le=1920)
    num_frames: int = Field(default=121, ge=1, le=481)
    frame_rate: float = Field(default=25.0, ge=1.0, le=60.0)
    num_inference_steps: int = Field(default=40, ge=1, le=80)
    cfg_guidance_scale: float = Field(default=3.0, ge=0.0, le=10.0)
    seed: int = Field(default=42, ge=0, le=2**32 - 1)
    enhance_prompt: bool = False

    distilled: bool = True
    pipeline: Optional[PipelineType] = None
    loras: list[LoraSpec] = Field(default_factory=list)


image = (
    ChuteImage(
        username="chutes",
        name="ltx2",
        tag="0.0.1",
        readme="## LTX-2 video generation",
    )
    .from_base("parachutes/python:3.12")
    .set_user("root")
    .run_command("apt update")
    .apt_install(["ffmpeg", "git"])
    .set_user("chutes")
    .run_command(
        "git clone https://github.com/Lightricks/LTX-2.git /app/LTX-2 && "
        "pip install --quiet torch torchvision torchaudio --pre --extra-index-url https://download.pytorch.org/whl/nightly/cu128 && "
        "pip install -e /app/LTX-2/packages/ltx-core -e /app/LTX-2/packages/ltx-pipelines && "
        "pip install huggingface_hub aiohttp pillow"
    )
    .add("LTX_README.md", "/app/LTX_README.md")
    .with_env("PYTORCH_CUDA_ALLOC_CONF", "expandable_segments:True")
)

chute = Chute(
    username="chutes",
    name="LTX-2",
    tagline="LTX-2 text/image/video-to-video generation with LoRA control",
    readme=LTX_README,
    image=image,
    node_selector=NodeSelector(gpu_count=8, include=["h200"]),
    concurrency=24,
    allow_external_egress=True,
)


def _decode_base64(data: str) -> bytes:
    data = data.strip()
    if "," in data and "base64" in data.split(",", 1)[0]:
        data = data.split(",", 1)[1]
    if len(data) > MAX_BASE64_CHARS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Input exceeds max size of {MAX_INPUT_BYTES} bytes.",
        )
    decoded = base64.b64decode(data, validate=True)
    if len(decoded) > MAX_INPUT_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Input exceeds max size of {MAX_INPUT_BYTES} bytes.",
        )
    return decoded


async def _fetch_url(url: str) -> bytes:


    import aiohttp

    timeout = aiohttp.ClientTimeout(total=60)
    async with aiohttp.ClientSession(timeout=timeout) as session:
        async with session.get(url, allow_redirects=True) as response:
            if response.status >= 400:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Failed to fetch URL (status {response.status}).",
                )
            content_length = response.headers.get("Content-Length")
            if content_length:
                try:
                    declared_size = int(content_length)
                except ValueError:
                    declared_size = None
                if declared_size and declared_size > MAX_INPUT_BYTES:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Remote file exceeds max size of {MAX_INPUT_BYTES} bytes.",
                    )
            chunks = []
            size = 0
            async for chunk in response.content.iter_chunked(1024 * 1024):
                size += len(chunk)
                if size > MAX_INPUT_BYTES:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Remote file exceeds max size of {MAX_INPUT_BYTES} bytes.",
                    )
                chunks.append(chunk)
            return b"".join(chunks)


def _save_temp_file(data: bytes, suffix: str) -> str:
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as handle:
        handle.write(data)
        return handle.name


def _validate_image_bytes(data: bytes) -> None:
    from PIL import Image
    from io import BytesIO

    try:
        image = Image.open(BytesIO(data))
        image.verify()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid image data: {exc}",
        )


def _validate_video_path(path: str) -> None:
    import subprocess

    try:
        result = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "v:0",
                "-show_entries",
                "stream=codec_type",
                "-of",
                "csv=p=0",
                path,
            ],
            capture_output=True,
            text=True,
            check=False,
            timeout=10,
        )
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Video validation timed out: {exc}",
        )
    if result.returncode != 0 or "video" not in result.stdout:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or unsupported video input.",
        )


@chute.on_startup()
async def initialize(self):
    import torch
    from huggingface_hub import snapshot_download
    import ltx_pipelines.ti2vid_two_stages as ti2vid_two_stages
    import ltx_pipelines.distilled as distilled
    import ltx_pipelines.ic_lora as ic_lora
    import ltx_pipelines.keyframe_interpolation as keyframe_interpolation
    from ltx_pipelines.utils.constants import AUDIO_SAMPLE_RATE
    from ltx_pipelines.utils.media_io import encode_video
    from ltx_core.loader import LoraPathStrengthAndSDOps, LTXV_LORA_COMFY_RENAMING_MAP

    TI2VidTwoStagesPipeline = ti2vid_two_stages.TI2VidTwoStagesPipeline
    DistilledPipeline = distilled.DistilledPipeline
    ICLoraPipeline = ic_lora.ICLoraPipeline
    KeyframeInterpolationPipeline = keyframe_interpolation.KeyframeInterpolationPipeline

    torch.cuda.empty_cache()
    torch.cuda.set_device(0)

    self.torch = torch
    self.encode_video = encode_video
    self.audio_sample_rate = AUDIO_SAMPLE_RATE
    self.pipeline_classes = {
        PipelineType.TWO_STAGE: TI2VidTwoStagesPipeline,
        PipelineType.DISTILLED: DistilledPipeline,
        PipelineType.IC_LORA: ICLoraPipeline,
        PipelineType.KEYFRAME_INTERP: KeyframeInterpolationPipeline,
    }
    self.lora_class = LoraPathStrengthAndSDOps
    self.lora_rename_map = LTXV_LORA_COMFY_RENAMING_MAP
    available_gpus = torch.cuda.device_count()
    if available_gpus < 8:
        raise RuntimeError(f"LTX-2 chute requires 8 GPUs, found {available_gpus}.")
    self.gpu_states = [{"device": idx} for idx in range(8)]
    self.request_queue = asyncio.Queue()
    self.worker_tasks = [
        asyncio.create_task(_gpu_worker(self, state["device"])) for state in self.gpu_states
    ]

    cache_dir = os.getenv("HF_HOME", "/cache")
    model_dir = os.path.join(cache_dir, "LTX-2")
    logger.info("Downloading LTX-2 base model...")
    await asyncio.to_thread(
        snapshot_download,
        repo_id=LTX2_REPO_ID,
        revision=LTX2_REPO_REV,
        local_dir=model_dir,
    )

    checkpoint_name = "ltx-2-19b-dev-fp8.safetensors" if ENABLE_FP8 else "ltx-2-19b-dev.safetensors"
    distilled_checkpoint_name = (
        "ltx-2-19b-distilled-fp8.safetensors" if ENABLE_FP8 else "ltx-2-19b-distilled.safetensors"
    )
    self.checkpoint_path = os.path.join(model_dir, checkpoint_name)
    self.distilled_checkpoint_path = os.path.join(model_dir, distilled_checkpoint_name)
    self.distilled_lora_path = os.path.join(model_dir, "ltx-2-19b-distilled-lora-384.safetensors")
    self.spatial_upsampler_path = os.path.join(
        model_dir, "ltx-2-spatial-upscaler-x2-1.0.safetensors"
    )
    self.gemma_root = model_dir
    for path in (
        self.checkpoint_path,
        self.distilled_checkpoint_path,
        self.distilled_lora_path,
        self.spatial_upsampler_path,
        self.gemma_root,
    ):
        if not os.path.exists(path):
            raise RuntimeError(f"Missing expected model asset: {path}")
    tokenizer_path = os.path.join(model_dir, "tokenizer", "tokenizer.model")
    if not os.path.exists(tokenizer_path):
        raise RuntimeError(f"Missing tokenizer model: {tokenizer_path}")

    self.lora_paths = {}
    for alias, repo_id in LTX2_LORAS.items():
        revision = LTX2_LORA_REVISIONS.get(repo_id)
        if not revision:
            raise RuntimeError(f"Missing revision pin for {repo_id}")
        logger.info(f"Downloading LoRA {repo_id}...")
        lora_dir = os.path.join(cache_dir, repo_id.replace("/", "__"))
        await asyncio.to_thread(
            snapshot_download,
            repo_id=repo_id,
            revision=revision,
            local_dir=lora_dir,
        )
        lora_files = []
        for root, _, files in os.walk(lora_dir):
            for name in files:
                if name.endswith(".safetensors"):
                    lora_files.append(os.path.join(root, name))
        if not lora_files:
            raise RuntimeError(f"No .safetensors found for {repo_id} in {lora_dir}")
        self.lora_paths[alias] = lora_files[0]
        self.lora_paths[repo_id] = lora_files[0]

    self.distilled_lora = [
        self.lora_class(self.distilled_lora_path, 0.6, self.lora_rename_map),
    ]

    logger.info("LTX-2 pipelines will be built per request.")


def _resolve_loras(self, loras: list[LoraSpec]):
    resolved = []
    for spec in loras:
        lora_path = self.lora_paths.get(spec.name)
        if lora_path is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unknown LoRA '{spec.name}'. Valid: {sorted(self.lora_paths.keys())}",
            )
        resolved.append(self.lora_class(lora_path, spec.strength, self.lora_rename_map))
    return resolved


def _canonical_lora_name(name: str) -> str:
    return LTX2_LORAS.get(name, name)


async def _gpu_worker(self, device_id: int):
    while True:
        job = await self.request_queue.get()
        if job is None:
            self.request_queue.task_done()
            break
        args, image_items, video_path, loras, future = job
        try:
            content = await asyncio.to_thread(
                _generate_sync,
                self,
                args,
                image_items,
                video_path,
                loras,
                {"device": device_id},
            )
            if not future.cancelled():
                future.set_result(content)
        except Exception as exc:
            if not future.cancelled():
                future.set_exception(exc)
        finally:
            self.request_queue.task_done()


def _build_pipeline(self, pipeline_type: PipelineType, loras, device):
    if pipeline_type == PipelineType.TWO_STAGE:
        pipeline = self.pipeline_classes[pipeline_type](
            checkpoint_path=self.checkpoint_path,
            distilled_lora=self.distilled_lora,
            spatial_upsampler_path=self.spatial_upsampler_path,
            gemma_root=self.gemma_root,
            loras=loras,
            device=device,
            fp8transformer=ENABLE_FP8,
        )
        return pipeline
    if pipeline_type == PipelineType.KEYFRAME_INTERP:
        pipeline = self.pipeline_classes[pipeline_type](
            checkpoint_path=self.checkpoint_path,
            distilled_lora=self.distilled_lora,
            spatial_upsampler_path=self.spatial_upsampler_path,
            gemma_root=self.gemma_root,
            loras=loras,
            device=device,
            fp8transformer=ENABLE_FP8,
        )
        return pipeline
    if pipeline_type == PipelineType.DISTILLED:
        pipeline = self.pipeline_classes[pipeline_type](
            checkpoint_path=self.distilled_checkpoint_path,
            spatial_upsampler_path=self.spatial_upsampler_path,
            gemma_root=self.gemma_root,
            loras=loras,
            device=device,
            fp8transformer=ENABLE_FP8,
        )
        return pipeline
    pipeline = self.pipeline_classes[pipeline_type](
        checkpoint_path=self.checkpoint_path,
        spatial_upsampler_path=self.spatial_upsampler_path,
        gemma_root=self.gemma_root,
        loras=loras,
        device=device,
        fp8transformer=ENABLE_FP8,
    )
    return pipeline



def _generate_sync(
    self, args: GenerationInput, images, video_path: Optional[str], loras, gpu_state
):
    import torch
    from ltx_core.model.video_vae import TilingConfig, get_video_chunks_number

    torch.cuda.set_device(gpu_state["device"])
    device = torch.device(f"cuda:{gpu_state['device']}")

    def run_pipeline(pipeline, **kwargs):
        # Always use inference_mode to disable gradient tracking and save memory
        with torch.inference_mode():
            return pipeline(**kwargs)

    pipeline_type = args.pipeline or (
        PipelineType.IC_LORA
        if video_path
        else (PipelineType.DISTILLED if args.distilled else PipelineType.TWO_STAGE)
    )
    if video_path and pipeline_type != PipelineType.IC_LORA:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="video conditioning requires pipeline=ic_lora.",
        )
    if pipeline_type == PipelineType.IC_LORA and not video_path:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ic_lora pipeline requires video_b64 or video_url.",
        )
    if pipeline_type == PipelineType.IC_LORA and not loras:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ic_lora pipeline requires at least one IC-LoRA.",
        )
    if pipeline_type == PipelineType.KEYFRAME_INTERP and video_path:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="keyframe_interp does not support video conditioning.",
        )
    if pipeline_type == PipelineType.KEYFRAME_INTERP and len(images) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="keyframe_interp requires at least two images.",
        )

    pipeline = _build_pipeline(self, pipeline_type, loras, device=device)
    tiling_config = TilingConfig.default()
    video_chunks_number = get_video_chunks_number(args.num_frames, tiling_config)

    if pipeline_type == PipelineType.TWO_STAGE:
        video, audio = run_pipeline(
            pipeline,
            prompt=args.prompt,
            negative_prompt=args.negative_prompt,
            seed=args.seed,
            height=args.height,
            width=args.width,
            num_frames=args.num_frames,
            frame_rate=args.frame_rate,
            num_inference_steps=args.num_inference_steps,
            cfg_guidance_scale=args.cfg_guidance_scale,
            images=images,
            tiling_config=tiling_config,
            enhance_prompt=args.enhance_prompt,
        )
    elif pipeline_type == PipelineType.KEYFRAME_INTERP:
        video, audio = run_pipeline(
            pipeline,
            prompt=args.prompt,
            negative_prompt=args.negative_prompt,
            seed=args.seed,
            height=args.height,
            width=args.width,
            num_frames=args.num_frames,
            frame_rate=args.frame_rate,
            num_inference_steps=args.num_inference_steps,
            cfg_guidance_scale=args.cfg_guidance_scale,
            images=images,
            tiling_config=tiling_config,
            enhance_prompt=args.enhance_prompt,
        )
    elif pipeline_type == PipelineType.DISTILLED:
        video, audio = run_pipeline(
            pipeline,
            prompt=args.prompt,
            seed=args.seed,
            height=args.height,
            width=args.width,
            num_frames=args.num_frames,
            frame_rate=args.frame_rate,
            images=images,
            tiling_config=tiling_config,
            enhance_prompt=args.enhance_prompt,
        )
    else:
        video_conditioning = [(video_path, args.video_strength)]
        video, audio = run_pipeline(
            pipeline,
            prompt=args.prompt,
            seed=args.seed,
            height=args.height,
            width=args.width,
            num_frames=args.num_frames,
            frame_rate=args.frame_rate,
            images=images,
            video_conditioning=video_conditioning,
            tiling_config=tiling_config,
            enhance_prompt=args.enhance_prompt,
        )

    output_path = f"/tmp/{uuid.uuid4()}.mp4"
    try:
        with self.torch.inference_mode():
            self.encode_video(
                video=video,
                fps=args.frame_rate,
                audio=audio,
                audio_sample_rate=self.audio_sample_rate,
                output_path=output_path,
                video_chunks_number=video_chunks_number,
            )
        with open(output_path, "rb") as infile:
            content = infile.read()
        return content
    finally:
        if os.path.exists(output_path):
            os.remove(output_path)
        del pipeline
        self.torch.cuda.empty_cache()


@chute.cord(
    public_api_path="/generate",
    public_api_method="POST",
    stream=False,
    output_content_type="video/mp4",
)
async def generate(self, args: GenerationInput) -> Response:
    if not args.prompt.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="prompt is required.",
        )
    if args.height % 64 != 0 or args.width % 64 != 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="height and width must be divisible by 64 for LTX-2 pipelines.",
        )
    if args.num_frames > MAX_NUM_FRAMES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"num_frames exceeds max {MAX_NUM_FRAMES} to keep runtimes bounded.",
        )
    if args.num_frames * args.num_inference_steps > MAX_WORK_UNITS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="num_frames * num_inference_steps is too large for this deployment.",
        )
    if args.image_b64 and args.image_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide only one of image_b64 or image_url.",
        )
    if args.video_b64 and args.video_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide only one of video_b64 or video_url.",
        )

    video_path = None
    temp_files = []
    image_items = []
    total_images = (1 if args.image_b64 or args.image_url else 0) + len(args.images)
    if total_images > MAX_IMAGE_CONDITIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Too many images provided (max {MAX_IMAGE_CONDITIONS}).",
        )

    try:
        if args.image_b64:
            try:
                image_bytes = _decode_base64(args.image_b64)
            except Exception as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid image_b64: {exc}",
                )
            _validate_image_bytes(image_bytes)
            image_path = _save_temp_file(image_bytes, ".png")
            temp_files.append(image_path)
            image_items.append((image_path, args.image_frame_index, args.image_strength))
        elif args.image_url:
            if urlparse(args.image_url).scheme not in ("http", "https"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="image_url must be http or https.",
                )
            try:
                image_bytes = await _fetch_url(args.image_url)
            except Exception as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Failed to fetch image_url: {exc}",
                )
            _validate_image_bytes(image_bytes)
            image_path = _save_temp_file(image_bytes, ".png")
            temp_files.append(image_path)
            image_items.append((image_path, args.image_frame_index, args.image_strength))

        for entry in args.images:
            if entry.image_b64 and entry.image_url:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Each images[] entry must include only one of image_b64 or image_url.",
                )
            if not entry.image_b64 and not entry.image_url:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Each images[] entry must include image_b64 or image_url.",
                )
            if entry.image_b64:
                try:
                    image_bytes = _decode_base64(entry.image_b64)
                except Exception as exc:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Invalid images[].image_b64: {exc}",
                    )
                _validate_image_bytes(image_bytes)
                image_path = _save_temp_file(image_bytes, ".png")
            else:
                if urlparse(entry.image_url).scheme not in ("http", "https"):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="images[].image_url must be http or https.",
                    )
                try:
                    image_bytes = await _fetch_url(entry.image_url)
                except Exception as exc:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Failed to fetch images[].image_url: {exc}",
                    )
                _validate_image_bytes(image_bytes)
                image_path = _save_temp_file(image_bytes, ".png")
            temp_files.append(image_path)
            image_items.append((image_path, entry.frame_index, entry.strength))

        if args.video_b64:
            try:
                video_bytes = _decode_base64(args.video_b64)
            except Exception as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid video_b64: {exc}",
                )
            video_path = _save_temp_file(video_bytes, ".mp4")
            temp_files.append(video_path)
            await asyncio.to_thread(_validate_video_path, video_path)
        elif args.video_url:
            if urlparse(args.video_url).scheme not in ("http", "https"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="video_url must be http or https.",
                )
            try:
                video_bytes = await _fetch_url(args.video_url)
            except Exception as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Failed to fetch video_url: {exc}",
                )
            video_path = _save_temp_file(video_bytes, ".mp4")
            temp_files.append(video_path)
            await asyncio.to_thread(_validate_video_path, video_path)

        effective_pipeline = args.pipeline or (
            PipelineType.IC_LORA
            if video_path
            else (PipelineType.DISTILLED if args.distilled else PipelineType.TWO_STAGE)
        )

        seen_frames = set()
        for _, frame_idx, _ in image_items:
            if frame_idx >= args.num_frames:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="image frame_index must be less than num_frames.",
                )
            if effective_pipeline == PipelineType.KEYFRAME_INTERP and frame_idx in seen_frames:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Duplicate image frame_index values are not allowed for keyframe_interp.",
                )
            seen_frames.add(frame_idx)
        if effective_pipeline == PipelineType.IC_LORA:
            if not args.loras:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="ic_lora pipeline requires at least one IC-LoRA adapter.",
                )
            invalid = [spec.name for spec in args.loras if spec.name not in IC_LORA_KEYS]
            if invalid:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"ic_lora pipeline only supports IC-LoRA adapters: {invalid}",
                )

        lora_names = [_canonical_lora_name(spec.name) for spec in args.loras]
        if len(set(lora_names)) != len(lora_names):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Duplicate LoRA names are not allowed.",
            )

        loras = _resolve_loras(self, args.loras)

        loop = asyncio.get_running_loop()
        future = loop.create_future()
        await self.request_queue.put((args, image_items, video_path, loras, future))
        content = await future

        return Response(
            content=content,
            media_type="video/mp4",
            headers={"Content-Disposition": f'attachment; filename="{uuid.uuid4()}.mp4"'},
        )
    finally:
        for path in temp_files:
            if path and os.path.exists(path):
                os.remove(path)
