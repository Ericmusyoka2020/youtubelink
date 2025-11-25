import express from 'express';
import cors from 'cors';
import { spawn } from 'child_process';
import { PassThrough } from 'stream';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

function sanitizeFilename(name) {
  return name.replace(/[^a-z0-9_\-\.]/gi, '_');
}

// Endpoint to stream video/audio directly to browser
app.get('/download', async (req, res) => {
  const { url, type } = req.query;
  if (!url) return res.status(400).send('Missing URL');

  const isAudio = type === 'audio';
  const ext = isAudio ? 'mp3' : 'mp4';
  const formatArg = isAudio ? 'bestaudio' : 'bestvideo+bestaudio';

  try {
    // Step 1: Get video info
    let infoData = '';
    const infoProcess = spawn('yt-dlp', ['-J', url]);

    infoProcess.stdout.on('data', (data) => infoData += data);
    infoProcess.stderr.on('data', (data) => console.error(data.toString()));

    infoProcess.on('close', () => {
      try {
        const info = JSON.parse(infoData);
        const title = sanitizeFilename(info.title);

        // Step 2: Stream video/audio
        res.setHeader('Content-Disposition', `attachment; filename="${title}.${ext}"`);
        const stream = spawn('yt-dlp', ['-f', formatArg, '-o', '-', url]);
        const pass = new PassThrough();

        stream.stdout.pipe(pass).pipe(res);
        stream.stderr.on('data', (data) => console.error(data.toString()));

        stream.on('close', () => {
          console.log(`${title}.${ext} download finished`);
        });

      } catch (err) {
        console.error('Error parsing info:', err);
        res.status(500).send('Error fetching video info');
      }
    });

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).send('Server error');
  }
});

// Endpoint to get preview URL
app.get('/preview', async (req, res) => {
  const { url, type } = req.query;
  if (!url) return res.status(400).send('Missing URL');

  const isAudio = type === 'audio';
  const ext = isAudio ? 'mp3' : 'mp4';
  const formatArg = isAudio ? 'bestaudio' : 'bestvideo+bestaudio';

  res.setHeader('Content-Type', isAudio ? 'audio/mp3' : 'video/mp4');
  const stream = spawn('yt-dlp', ['-f', formatArg, '-o', '-', url]);
  stream.stdout.pipe(res);
  stream.stderr.on('data', (data) => console.error(data.toString()));
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
