from pathlib import Path
import subprocess
import json


def extract_frames(
    video_path: Path,
    frames_dir: Path,
    interval_seconds: int = 5
):
    if not video_path.exists():
        raise FileNotFoundError("Video file does not exist.")

    frames_dir.mkdir(parents=True, exist_ok=True)

    output_pattern = frames_dir / "frame_%04d.jpg"

    command = [
        "ffmpeg",
        "-y",
        "-i",
        str(video_path),
        "-vf",
        f"fps=1/{interval_seconds}",
        str(output_pattern),
    ]

    subprocess.run(
        command,
        check=True,
        capture_output=True,
        text=True,
    )

    # Find all extracted JPG frames
    frames = sorted(frames_dir.glob("frame_*.jpg"))

    # Build metadata for each frame
    frame_metadata = []

    for index, frame in enumerate(frames):
        start = index * interval_seconds
        end = start + interval_seconds

        frame_metadata.append({
            "filename": frame.name,
            "path": str(frame),
            "start": start,
            "end": end,
        })

    # frames_dir is something like:
    # uploads/abc123/frames
    #
    # frames_dir.parent is:
    # uploads/abc123
    frames_json_path = frames_dir.parent / "frames.json"

    # Save metadata into frames.json
    frames_json_path.write_text(
        json.dumps(
            {
                "frame_count": len(frames),
                "frames": frame_metadata,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    # Keep your existing API response format
    return {
        "frame_count": len(frames),
        "frames": [frame.name for frame in frames],
    }
