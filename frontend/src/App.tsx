import { useState } from 'react';
import './App.css';

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [status, setStatus] = useState('Choose an MP4 file to upload.');
  const [videoId, setVideoId] = useState('');

  async function handleUpload() {
    if (!selectedFile) {
      setStatus('Please choose an MP4 file first.');
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith('.mp4')) {
      setStatus('Only MP4 files are supported for now.');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    setStatus('Uploading...');
    setVideoId('');

    try {
      const response = await fetch('http://127.0.0.1:8000/videos/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus(data.error || 'Upload failed.');
        return;
      }

      setStatus('Upload complete.');
      setVideoId(data.video_id);
    } catch {
      setStatus('Upload failed. Is the backend running?');
    }
  }

  return (
    <main>
      <h1>Accessible Video Editor</h1>

      <section aria-labelledby="upload-heading">
        <h2 id="upload-heading">Upload video</h2>

        <input
          type="file"
          accept=".mp4,video/mp4"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            setSelectedFile(file);
            setStatus(file ? `Selected: ${file.name}` : 'Choose an MP4 file to upload.');
          }}
        />

        <button onClick={handleUpload}>Upload video</button>
      </section>

      <section aria-labelledby="status-heading">
        <h2 id="status-heading">Status</h2>

        <p role="status" aria-live="polite">
          {status}
        </p>

        {videoId && (
          <p>
            Video ID: <code>{videoId}</code>
          </p>
        )}
      </section>
    </main>
  );
}

export default App;