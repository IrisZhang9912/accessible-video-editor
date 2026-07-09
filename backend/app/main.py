from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import shutil
import uuid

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