from pydantic import BaseModel
from pathlib import Path
import base64
from openai import OpenAI
client = OpenAI()

class FrameAnalysis(BaseModel):
	description: str
	face_visible: bool
	lighting: str
	framing: str
	possible_issue: list[str]
	confidence: str

def encode_image(image_path:Path) -> str:
	with image_path.open("rb") as image_file:
		encoded = base64.b64encode(
			image_file.read()
		).decode("utf-8")
	return encoded

def analyze_frame(image_path: Path) -> FrameAnalysis:

	encoded_image = encode_image(image_path)

	image_url = (
		"data:image/jpeg;base64,"
		+ encoded_image
	)

	response = client.responses.parse(
		model="gpt-5.6-luna",
		input=[
			{
				"role": "user",
				"content": [
					{
						"type":"input_text",
						"text": (
							"You are helping a blind or low-vision."
							"Video creator inspect a video frame."
							"Describe only visually useful information."
							"Focus on subject visibility, framing, "
							"lighting, and obvious visual problems."
						),
					},
					{
						"type": "input_image",
						"image_url":image_url,
					},
				],
			}
		],
		text_format=FrameAnalysis,
	
	)
	return response.output_parsed
