import { useState } from "react";

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string>("No video uploaded yet.");
  const [videoId, setVideoId] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<string>("Audio not extracted yet.");

  async function handleUpload() {
    if (!selectedFile) {
      setStatus("Please choose an MP4 file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    setStatus("Uploading video...");
    setAudioStatus("Audio not extracted yet.");
    setVideoId(null);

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

      setAudioStatus("Audio extracted successfully.");
    } catch (error) {
      setAudioStatus("Audio extraction failed. Please check that the backend is running.");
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
            setStatus(file ? `Selected file: ${file.name}` : "No video selected.");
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
    </main>
  );
}

export default App;
