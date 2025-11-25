// server.js
import express from 'express';
import ytdlp from 'yt-dlp-exec';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3000;

// Allow cross-origin requests (if frontend is separate)
app.use(cors());

// Endpoint to download YouTube videos
app.get('/download', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).send('Missing URL');

  try {
    // yt-dlp-exec options
    const output = await ytdlp(url, {
      format: 'bestvideo+bestaudio',
      o: '-',          // output to stdout (not saving to disk)
      printJson: true, // return metadata in JSON if needed
    });

    // Send JSON info to client
    res.json(output);
  } catch (err) {
    console.error('Error downloading video:', err);
    res.status(500).send('Error downloading video');
  }
});

// Health check
app.get('/', (req, res) => {
  res.send('YouTube Downloader is live!');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
