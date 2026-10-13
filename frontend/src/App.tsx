import { useState } from "react";

type TranscriptSegment = {
  id: string;
  start: number;
  end: number;
  text: string;
};

type VideoSegment = {
  id: string;
  start: number;
  end: number;
  speech: string;

  frame: {
    filename: string;
    path: string;
    start: number;
    end: number;
  } | null;

  visual_description: string | null;
  face_visible?: boolean;
  lighting?: string | null;
  framing?: string | null;
  confidence?: string | null;
  flags: string[];
};

function formatTime(seconds: number) {
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string>("No video uploaded yet.");
  const [videoId, setVideoId] = useState<string | null>(null);

  const [audioStatus, setAudioStatus] = useState<string>(
    "Audio not extracted yet."
  );
  const [isAudioReady, setIsAudioReady] = useState<boolean>(false);

  const [transcriptStatus, setTranscriptStatus] = useState<string>(
    "Transcript not generated yet."
  );
  const [isTranscriptReady, setIsTranscriptReady] =
    useState<boolean>(false);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);

  const [frameStatus, setFrameStatus] = useState<string>(
    "Frames not extracted yet."
  );
  const [isFramesReady, setIsFramesReady] = useState<boolean>(false);

  const [videoSegments, setVideoSegments] = useState<VideoSegment[]>([]);
  const [segmentStatus, setSegmentStatus] = useState<string>(
    "Segments not built yet."
  );

  const [visualStatus, setVisualStatus] = useState<string>(
    "Visuals not analyzed yet."
  );

  async function handleUpload() {
    if (!selectedFile) {
      setStatus("Please choose an MP4 file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    setStatus("Uploading video...");
    setAudioStatus("Audio not extracted yet.");
    setTranscriptStatus("Transcript not generated yet.");
    setFrameStatus("Frames not extracted yet.");
    setSegmentStatus("Segments not built yet.");
    setVisualStatus("Visuals not analyzed yet.");

    setVideoId(null);
    setIsAudioReady(false);
    setIsTranscriptReady(false);
    setIsFramesReady(false);
    setSegments([]);
    setVideoSegments([]);

    try {
      const response = await fetch(
        "http://localhost:8000/videos/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setStatus(data.detail || "Upload failed.");
        return;
      }

      setVideoId(data.video_id);
      setStatus("Upload complete.");
    } catch (error) {
      console.error(error);
      setStatus(
        "Upload failed. Please check that the backend is running."
      );
    }
  }

  async function handleExtractAudio() {
    if (!videoId) {
      setAudioStatus("Please upload a video first.");
      return;
    }

    setAudioStatus("Extracting audio...");

    try {
      const response = await fetch(
        `http://localhost:8000/videos/${videoId}/extract-audio`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setAudioStatus(data.detail || "Audio extraction failed.");
        return;
      }

      setIsAudioReady(true);
      setAudioStatus("Audio extracted successfully.");
    } catch (error) {
      console.error(error);
      setAudioStatus(
        "Audio extraction failed. Please check that the backend is running."
      );
    }
  }

  async function handleGenerateTranscript() {
    if (!videoId) {
      setTranscriptStatus("Please upload a video first.");
      return;
    }

    if (!isAudioReady) {
      setTranscriptStatus("Please extract audio first.");
      return;
    }

    setTranscriptStatus("Generating transcript...");

    try {
      const response = await fetch(
        `http://localhost:8000/videos/${videoId}/transcribe`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setTranscriptStatus(
          data.detail || "Transcript generation failed."
        );
        return;
      }

      setSegments(data.transcript?.segments || []);
      setIsTranscriptReady(true);
      setTranscriptStatus("Transcript generated successfully.");
    } catch (error) {
      console.error(error);
      setTranscriptStatus(
        "Transcript generation failed. Please check that the backend is running."
      );
    }
  }

  async function handleExtractFrames() {
    if (!videoId) {
      setFrameStatus("Please upload a video first.");
      return;
    }

    setFrameStatus("Extracting frames...");

    try {
      const response = await fetch(
        `http://localhost:8000/videos/${videoId}/extract-frames`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setFrameStatus(
          `Failed: ${data.detail || "Frame extraction failed."}`
        );
        return;
      }

      setIsFramesReady(true);
      setFrameStatus(
        `Successfully extracted ${data.frame_count} frames.`
      );
    } catch (error) {
      console.error(error);
      setFrameStatus(
        "Frame extraction failed. Please check that the backend is running."
      );
    }
  }

  async function handleBuildSegments() {
    if (!videoId) {
      setSegmentStatus("Please upload a video first.");
      return;
    }

    if (!isTranscriptReady) {
      setSegmentStatus("Please generate the transcript first.");
      return;
    }

    if (!isFramesReady) {
      setSegmentStatus("Please extract frames first.");
      return;
    }

    setSegmentStatus("Building segments...");

    try {
      const response = await fetch(
        `http://localhost:8000/videos/${videoId}/build-segments`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setSegmentStatus(
          `Failed: ${data.detail || "Could not build segments."}`
        );
        return;
      }

      setVideoSegments(data.segments || []);
      setSegmentStatus(
        `Built ${data.segment_count} segments successfully.`
      );
      setVisualStatus("Visuals not analyzed yet.");
    } catch (error) {
      console.error(error);
      setSegmentStatus("Could not connect to backend.");
    }
  }

  async function handleAnalyzeVisuals() {
    if (!videoId) {
      setVisualStatus("Please upload a video first.");
      return;
    }

    if (videoSegments.length === 0) {
      setVisualStatus("Please build segments first.");
      return;
    }

    setVisualStatus("Analyzing video frames...");

    try {
      const response = await fetch(
        `http://localhost:8000/videos/${videoId}/analyze-segments`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setVisualStatus(data.detail || "Visual analysis failed.");
        return;
      }

      const analyzedSegments = Array.isArray(data.segments)
        ? data.segments
        : data.segments?.segments || [];

      const analyzedCount =
        data.segment_count ??
        data.segments?.segment_count ??
        analyzedSegments.length;

      setVideoSegments(analyzedSegments);

      setVisualStatus(
        `Visual analysis completed for ${analyzedCount} segments.`
      );
    } catch (error) {
      console.error(error);
      setVisualStatus("Could not connect to backend.");
    }
  }

  return (
    <main>
      <h1>Accessible Video Rough-Cut Assistant</h1>

      <section aria-labelledby="upload-heading">
        <h2 id="upload-heading">Step 1: Upload video</h2>

        <label htmlFor="video-upload">Choose an MP4 video file</label>
        <br />

        <input
          id="video-upload"
          type="file"
          accept="video/mp4"
          onChange={(event) => {
            const file = event.target.files?.[0] || null;
            setSelectedFile(file);
            setStatus(
              file
                ? `Selected file: ${file.name}`
                : "No video selected."
            );
          }}
        />

        <br />
        <br />

        <button onClick={handleUpload}>Upload video</button>
      </section>

      <section aria-labelledby="status-heading">
        <h2 id="status-heading">Upload status</h2>

        <p role="status" aria-live="polite">
          {status}
        </p>

        {videoId && (
          <p>
            Video ID: <code>{videoId}</code>
          </p>
        )}
      </section>

      <section aria-labelledby="audio-heading">
        <h2 id="audio-heading">Step 2: Extract audio</h2>

        <button
          onClick={handleExtractAudio}
          disabled={!videoId}
        >
          Extract audio
        </button>

        <p role="status" aria-live="polite">
          {audioStatus}
        </p>
      </section>

      <section aria-labelledby="transcript-heading">
        <h2 id="transcript-heading">
          Step 3: Generate transcript
        </h2>

        <button
          onClick={handleGenerateTranscript}
          disabled={!isAudioReady}
        >
          Generate transcript
        </button>

        <p role="status" aria-live="polite">
          {transcriptStatus}
        </p>
      </section>

      {segments.length > 0 && (
        <section aria-labelledby="transcript-segments-heading">
          <h2 id="transcript-segments-heading">
            Transcript segments
          </h2>

          <ol>
            {segments.map((segment) => (
              <li key={segment.id}>
                <article>
                  <h3>
                    Segment {segment.id}:{" "}
                    {formatTime(segment.start)} to{" "}
                    {formatTime(segment.end)}
                  </h3>

                  <p>{segment.text}</p>
                </article>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="frames-heading">
        <h2 id="frames-heading">Step 4: Extract frames</h2>

        <button
          onClick={handleExtractFrames}
          disabled={!videoId}
        >
          Extract frames
        </button>

        <p role="status" aria-live="polite">
          {frameStatus}
        </p>
      </section>

      <section aria-labelledby="build-segments-heading">
        <h2 id="build-segments-heading">
          Step 5: Build segments
        </h2>

        <button
          onClick={handleBuildSegments}
          disabled={
            !videoId ||
            !isTranscriptReady ||
            !isFramesReady
          }
        >
          Build segments
        </button>

        <p role="status" aria-live="polite">
          {segmentStatus}
        </p>
      </section>

      <section aria-labelledby="visual-analysis-heading">
        <h2 id="visual-analysis-heading">
          Step 6: Analyze visuals
        </h2>

        <button
          onClick={handleAnalyzeVisuals}
          disabled={videoSegments.length === 0}
        >
          Analyze visuals
        </button>

        <p role="status" aria-live="polite">
          {visualStatus}
        </p>
      </section>

      {videoSegments.length > 0 && (
        <section aria-labelledby="video-segments-heading">
          <h2 id="video-segments-heading">
            Video segments
          </h2>

          {videoSegments.map((segment) => (
            <article key={segment.id}>
              <h3>{segment.id}</h3>

              <p>
                <strong>Time:</strong>{" "}
                {formatTime(segment.start)}
                {" - "}
                {formatTime(segment.end)}
              </p>

              <p>
                <strong>Speech:</strong>{" "}
                {segment.speech || "No speech"}
              </p>

              <p>
                <strong>Frame:</strong>{" "}
                {segment.frame
                  ? segment.frame.filename
                  : "No matching frame"}
              </p>

              <p>
                <strong>Visual description:</strong>{" "}
                {segment.visual_description ||
                  "Not analyzed yet"}
              </p>

              <p>
                <strong>Face visible:</strong>{" "}
                {segment.face_visible === undefined
                  ? "Not analyzed"
                  : segment.face_visible
                  ? "Yes"
                  : "No"}
              </p>

              <p>
                <strong>Lighting:</strong>{" "}
                {segment.lighting || "Not analyzed"}
              </p>

              <p>
                <strong>Framing:</strong>{" "}
                {segment.framing || "Not analyzed"}
              </p>

              <p>
                <strong>Confidence:</strong>{" "}
                {segment.confidence || "Not analyzed"}
              </p>

              <div>
                <strong>Possible issues:</strong>

                {segment.flags.length > 0 ? (
                  <ul>
                    {segment.flags.map((flag, index) => (
                      <li key={index}>{flag}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No issues detected.</p>
                )}
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default App;

