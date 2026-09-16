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
  // -----------------------------
  // STATE
  // -----------------------------

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [status, setStatus] = useState<string>(
    "No video uploaded yet."
  );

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

  const [segments, setSegments] =
    useState<TranscriptSegment[]>([]);

  const [frameStatus, setFrameStatus] = useState<string>(
    "Frames not extracted yet."
  );

  const [isFramesReady, setIsFramesReady] =
    useState<boolean>(false);

  const [videoSegments, setVideoSegments] =
    useState<VideoSegment[]>([]);

  const [segmentStatus, setSegmentStatus] = useState<string>(
    "Segments not built yet."
  );

  // -----------------------------
  // STEP 1: UPLOAD VIDEO
  // -----------------------------

  async function handleUpload() {
    if (!selectedFile) {
      setStatus("Please choose an MP4 file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    // Reset everything from the previous video
    setStatus("Uploading video...");
    setAudioStatus("Audio not extracted yet.");
    setTranscriptStatus("Transcript not generated yet.");
    setFrameStatus("Frames not extracted yet.");
    setSegmentStatus("Segments not built yet.");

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

      console.log("Upload response:", data);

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

  // -----------------------------
  // STEP 2: EXTRACT AUDIO
  // -----------------------------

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

      console.log("Audio response:", data);

      if (!response.ok) {
        setAudioStatus(
          data.detail || "Audio extraction failed."
        );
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

  // -----------------------------
  // STEP 3: GENERATE TRANSCRIPT
  // -----------------------------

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

      console.log("Transcript response:", data);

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

  // -----------------------------
  // STEP 4: EXTRACT FRAMES
  // -----------------------------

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

      console.log("HTTP status:", response.status);
      console.log("Frame response:", data);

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

  // -----------------------------
  // STEP 5: BUILD SEGMENTS
  // -----------------------------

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

      console.log("HTTP status:", response.status);

      const data = await response.json();

      console.log("Build-segments response:", data);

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
    } catch (error) {
      console.error(error);

      setSegmentStatus("Could not connect to backend.");
    }
  }

  // -----------------------------
  // PAGE
  // -----------------------------

  return (
    <main>
      <h1>Accessible Video Rough-Cut Assistant</h1>

      {/* STEP 1 */}

      <section aria-labelledby="upload-heading">
        <h2 id="upload-heading">Step 1: Upload video</h2>

        <label htmlFor="video-upload">
          Choose an MP4 video file
        </label>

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

        <button onClick={handleUpload}>
          Upload video
        </button>
      </section>

      {/* UPLOAD STATUS */}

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

      {/* STEP 2 */}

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

      {/* STEP 3 */}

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

      {/* RAW TRANSCRIPT SEGMENTS */}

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

      {/* STEP 4 */}

      <section aria-labelledby="frames-heading">
        <h2 id="frames-heading">
          Step 4: Extract frames
        </h2>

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

      {/* STEP 5 */}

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

      {/* BUILT VIDEO SEGMENTS */}

      {videoSegments.length > 0 && (
        <section aria-labelledby="video-segments-heading">
          <h2 id="video-segments-heading">
            Video segments
          </h2>

          {videoSegments.map((segment) => (
            <article key={segment.id}>
              <h3>{segment.id}</h3>

              <p>
                Time: {formatTime(segment.start)}
                {" - "}
                {formatTime(segment.end)}
              </p>

              <p>
                Speech: {segment.speech || "No speech"}
              </p>

              <p>
                Frame:{" "}
                {segment.frame
                  ? segment.frame.filename
                  : "No matching frame"}
              </p>

              <p>
                Visual description:{" "}
                {segment.visual_description ??
                  "Not analyzed yet"}
              </p>

              {segment.flags.length > 0 && (
                <p>
                  Flags: {segment.flags.join(", ")}
                </p>
              )}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default App;

