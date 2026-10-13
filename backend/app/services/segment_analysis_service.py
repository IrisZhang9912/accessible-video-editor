from pathlib import Path
import json

from app.services.vision_service import analyze_frame

def analyze_segments(
	segments_path: Path,
	frames_dir: Path,
) -> dict:

	if not segments_path.exists():
		raise FileNotFoundError("segments.json not found.")

	segments_data = json.loads(
		segments_path.read_text(encoding="utf-8")
	)

	segments = segments_data.get("segments", [])
	
	analysis_cache = {}

	for segment in segments:

		frame = segment.get("frame")

		if frame is None:
			continue

		frame_filename = frame.get("filename")

		if not frame_filename:
			continue

		frame_path = frames_dir / frame_filename

		if not frame_path.exists():
			continue

		if frame_filename in analysis_cache:
			analisis = analysis_cache[frame_filename]
		else:
			analysis = analyze_frame(frame_path)
			
			analysis_cache[frame_filename] = analysis

		segment["visual_description"] = analysis.description
		segment["face_visible"] = analysis.face_visible
		segment["lighting"] = analysis.lighting
		segment["framing"] = analysis.framing
		segment["flags"] = analysis.possible_issue
		segment["confidence"] = analysis.confidence

		segments_path.write_text(
			json.dumps(
				segments_data,
				ensure_ascii=False,
				indent=2,
			),
			encoding="utf-8"
		)
	return segments_data
