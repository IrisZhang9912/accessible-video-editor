from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import shutil
import uuid
import json
from app.services.transcript_service import transcribe_audio
from app.services.frame_service import extract_frames
from app.services.segment_service import build_segments
from app.services.vision_service import analyze_frame
from app.services.segment_analysis_service import analyze_segments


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



@app.post("/videos/{video_id}/extract-frames")
def extract_video_frames(video_id:str):
	video_folder = UPLOAD_DIR / video_id
	video_path = video_folder / "original.mp4"
	frames_dir = video_folder / "frames"

	if not video_folder.exists():
		raise HTTPException(
			status_code=404,
			detail="video not found."
		)

	try:
		result = extract_frames(
			video_path=video_path,
			frames_dir=frames_dir,
			interval_seconds=5,
		)

	except Exception as error:
		raise HTTPException(
			status_code=500,
			detail=f"Frame extraction failed:{str(error)}"
		)

	return {
		"viideo_id": video_id,
		"status": "frames_extracted",
		"frame_count": result["frame_count"],
		"frames": result["frames"],
	}


@app.post("/videos/{video_id}/build-segments")
def build_video_segments(video_id: str):

	video_folder = UPLOAD_DIR / video_id
	
	transcript_path = video_folder / "transcript.json"
	frames_json_path = video_folder / "frames.json"
	segments_path = video_folder / "segments.json"

	if not transcript_path.exists():
		raise HTTPException(
			status_code=400,
			detail="Transcript not found. Generate transcript first."
		)

	if not frames_json_path.exists():
		raise HTTPException(
			status_code=400,
			detail="Frames not found. Extract frames first."
		)

	try:
		result = build_segments(
			transcript_path=transcript_path,
			frames_json_path=frames_json_path,
			segments_path=segments_path,

		)

	except Exception as error:
		raise HTTPException(
			status_code=500,
			detail=f"Build segments failed: {str(error)}"
		)

	return {
		"video_id": video_id,
		"status": "segments_built",
		"segment_count": result["segment_count"],
		"segments": result["segments"],
	}

@app.get("/videos/{video_id}/segments")
def get_video_segments(video_id: str):

	segments_path = (
		UPLOAD_DIR
		/ video_id
		/ "segments.json"
	)

	if not segments_path.exists():
		raise HTTPException(status_code=404,detail="Segments not found.")

	segments_data = json.loads(
		segments_path.read_text(encoding="utf-8")
	)

	return {
		"video_id": video_id,
		"segment_count": segments_data.get("segment_count", 0),
		"segments": segments_data,
	}

@app.post("/videos/{video_id}/analyze-first-frame")
def analyze_first_frame(video_id: str):

	video_folder = UPLOAD_DIR / video_id
	frame_path = (
		video_folder / "frames" / "frame_0001.jpg"
	)

	if not frame_path.exists():
		raise HTTPException(
			status_code=404,
			detail="Frame not found."	
		)

	try:
		analysis = analyze_frame(frame_path)

	except Exception as error:
		raise HTTPException(
			status_code=500,
			detail=f"Vision analysis failed:{str(error)}"
		)

	return {
		"video_id": video_id,
		"frame":"frame_0001.jpg",
		"analysis":analysis.model_dump(),
	}

@app.post("/videos/{video_id}/analyze-segments")
def analyze_video_segments(video_id: str):

	video_folder = UPLOAD_DIR / video_id
	segments_path = video_folder / "segments.json"
	frames_dir = video_folder / "frames"

	if not segments_path.exists():
		raise HTTPException(
			status_code=404,
			detail="Segments not found.",
		)

	if not frames_dir.exists():
		raise HTTPException(
			status_code=404,
			detail="Frames directory not found.",
		)

	try:
		result = analyze_segments(
			segments_path=segments_path,
			frames_dir=frames_dir,
		)

	except Exception as error:
		raise HTTPException(
			status_code=500,
			detail=f"segment analysis failed: {str(error)}",
		)

	return {
		"video_id": video_id,
		"status": "segments_analyzed",
		"segments": result,
	}
