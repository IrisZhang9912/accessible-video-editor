from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import shutil
import uuid
import json
from app.services.transcript_service import transcribe_audio

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@app.get("/")
def health_check():
    return {"message": "Accessible Video Editor API is running"}


@app.post("/videos/upload")
def upload_video(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".mp4"):
        return {"error": "Only MP4 files are supported for now."}

    video_id = str(uuid.uuid4())
    video_folder = UPLOAD_DIR / video_id
    video_folder.mkdir(parents=True, exist_ok=True)

    file_path = video_folder / "original.mp4"

    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {
        "video_id": video_id,
        "filename": file.filename,
        "status": "uploaded",
        "file_path": str(file_path),
    }
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import shutil
import uuid
import subprocess

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@app.get("/")
def health_check():
    return {"message": "Accessible Video Editor API is running"}


@app.post("/videos/upload")
def upload_video(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".mp4"):
        raise HTTPException(status_code=400, detail="Only MP4 files are supported for now.")

    video_id = str(uuid.uuid4())
    video_folder = UPLOAD_DIR / video_id
    video_folder.mkdir(parents=True, exist_ok=True)

    file_path = video_folder / "original.mp4"

    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {
        "video_id": video_id,
        "filename": file.filename,
        "status": "uploaded",
        "file_path": str(file_path),
    }


@app.post("/videos/{video_id}/extract-audio")
def extract_audio(video_id: str):
    video_folder = UPLOAD_DIR / video_id
    input_path = video_folder / "original.mp4"
    output_path = video_folder / "audio.wav"

    if not input_path.exists():
        raise HTTPException(status_code=404, detail="Original video not found.")

    command = [
        "ffmpeg",
        "-y",
        "-i",
        str(input_path),
        "-vn",
        "-acodec",
        "pcm_s16le",
        "-ar",
        "16000",
        "-ac",
        "1",
        str(output_path),
    ]

    try:
        result = subprocess.run(
            command,
            check=True,
            capture_output=True,
            text=True,
        )
    except subprocess.CalledProcessError as error:
        raise HTTPException(
            status_code=500,
            detail=f"FFmpeg failed: {error.stderr}",
        )

    return {
        "video_id": video_id,
        "status": "audio_extracted",
        "audio_path": str(output_path),
    }


@app.get("/videos/{video_id}/files")
def get_video_files(video_id: str):
    video_folder = UPLOAD_DIR / video_id

    if not video_folder.exists():
        raise HTTPException(status_code=404, detail="Video folder not found.")

    files = [file.name for file in video_folder.iterdir() if file.is_file()]

    return {
        "video_id": video_id,
        "files": files,
    }
@app.post("/videos/{video_id}/transcribe")
def create_transcript(video_id: str):
    video_folder = UPLOAD_DIR / video_id
    audio_path = video_folder / "audio.wav"
    transcript_path = video_folder / "transcript.json"

    if not video_folder.exists():
        raise HTTPException(status_code=404, detail="Video folder not found.")

    if not audio_path.exists():
        raise HTTPException(
            status_code=400,
            detail="Audio file not found. Please extract audio first.",
        )

    try:
        transcript = transcribe_audio(audio_path, transcript_path)
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Transcription failed: {str(error)}",
        )

    return {
        "video_id": video_id,
        "status": "transcribed",
        "transcript": transcript,
    }


@app.get("/videos/{video_id}/transcript")
def get_transcript(video_id: str):
    video_folder = UPLOAD_DIR / video_id
    transcript_path = video_folder / "transcript.json"

    if not transcript_path.exists():
        raise HTTPException(status_code=404, detail="Transcript not found.")

    transcript = json.loads(transcript_path.read_text(encoding="utf-8"))

    return {
        "video_id": video_id,
        "transcript": transcript,
    }
