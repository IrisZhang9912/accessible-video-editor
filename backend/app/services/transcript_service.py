from pathlib import Path
import json
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
client = OpenAI()


def transcribe_audio(audio_path: Path, transcript_path: Path) -> dict:
    if not audio_path.exists():
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    with audio_path.open("rb") as audio_file:
        transcript = client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_file,
            response_format="verbose_json",
        )

    # OpenAI SDK objects usually support model_dump().
    if hasattr(transcript, "model_dump"):
        transcript_data = transcript.model_dump()
    else:
        transcript_data = dict(transcript)

    raw_segments = transcript_data.get("segments", [])

    segments = []
    for index, segment in enumerate(raw_segments):
        segments.append(
            {
                "id": f"seg_{index + 1:03d}",
                "start": segment.get("start", 0),
                "end": segment.get("end", 0),
                "text": segment.get("text", "").strip(),
            }
        )

    result = {
        "text": transcript_data.get("text", ""),
        "segments": segments,
    }

    transcript_path.write_text(
        json.dumps(result, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    return result
