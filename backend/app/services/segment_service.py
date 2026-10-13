from pathlib import Path
import json

def build_segments(
	transcript_path: Path,
	frames_json_path: Path,
	segments_path: Path
) -> dict:

	if not transcript_path.exists():
		raise FileNotFoundError("Transcript file not found.")

	if not frames_json_path.exists():
		raise FileNotFoundError("Frames file not found.")

	transcript_data = json.loads(
		transcript_path.read_text(encoding="utf-8")
	)

	frames_data = json.loads(
		frames_json_path.read_text(encoding="utf-8")

	)

	transcript_segments = transcript_data.get("segments",[])
	frames = frames_data.get("frames",[])

	segments = []

	for index, transcript_segment in enumerate(transcript_segments):
		start = transcript_segment.get("start", 0)
		end = transcript_segment.get("end", 0)
		text = transcript_segment.get("text", "");

		frame = find_matching_frame(
			start=start,
			end=end,
			frames=frames
		)

		segment = {
			"id":f"seg_{index + 1:03d}",
			"start":start,
			"end":end,
			"speech":text,
			"frame":frame,
			"visual_description": None,
			"flags": [],
		}

		segments.append(segment)

	result = {
		"segment_count": len(segments),
		"segments": segments,
	}

	segments_path.write_text(
		json.dumps(
			result,
			ensure_ascii=False,
			indent=2
		),
		encoding="utf-8",
		
	)
		
	return result

def find_matching_frame(
	start: float,
	end: float,
	frames: list[dict]
) -> dict | None:

	mid = (start + end) / 2

	for frame in frames:
		frame_start = frame.get("start", 0)
		frame_end = frame.get("end", 0)

		if frame_start <= mid < frame_end:
			return frame
	return None
