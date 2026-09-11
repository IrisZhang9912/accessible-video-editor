import { useState } from "react";

type TranscriptSegment = {
  id: string;
  start: number;
  end: number;
  text: string;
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
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);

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
    setVideoId(null);
    setIsAudioReady(false);
    setSegments([]);

    try {
      const response = await fetch("http://localhost:8000/videos/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus(data.detail || "Upload failed.");
        return;
      }

      setVideoId(data.video_id);
      setStatus("Upload complete.");
    } catch (error) {
      setStatus("Upload failed. Please check that the backend is running.");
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
        setTranscriptStatus(data.detail || "Transcript generation failed.");
        return;
      }

      setSegments(data.transcript.segments || []);
      setTranscriptStatus("Transcript generated successfully.");
    } catch (error) {
      setTranscriptStatus(
        "Transcript generation failed. Please check that the backend is running."
      );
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
              file ? `Selected file: ${file.name}` : "No video selected."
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

        <button onClick={handleExtractAudio} disabled={!videoId}>
          Extract audio
        </button>

        <p role="status" aria-live="polite">
          {audioStatus}
        </p>
      </section>

      <section aria-labelledby="transcript-heading">
        <h2 id="transcript-heading">Step 3: Generate transcript</h2>

        <button onClick={handleGenerateTranscript} disabled={!isAudioReady}>
          Generate transcript
        </button>

        <p role="status" aria-live="polite">
          {transcriptStatus}
        </p>
      </section>

      {segments.length > 0 && (
        <section aria-labelledby="segments-heading">
          <h2 id="segments-heading">Transcript segments</h2>

          <ol>
            {segments.map((segment) => (
              <li key={segment.id}>
                <article>
                  <h3>
                    Segment {segment.id}: {formatTime(segment.start)} to{" "}
                    {formatTime(segment.end)}
                  </h3>
                  <p>{segment.text}</p>
                </article>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}

export default App;
