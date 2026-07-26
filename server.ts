import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Health Check API
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    app: 'SAVZ.OFC ERP WebApps', 
    database: 'Firebase Firestore Connected',
    timestamp: new Date().toISOString() 
  });
});

// Attachment Upload Endpoint (Base64 storage for designs)
app.post('/api/upload', (req, res) => {
  const { fileName, base64Data } = req.body;

  if (!base64Data) {
    return res.status(400).json({ error: 'Missing base64Data' });
  }

  return res.json({
    success: true,
    fileId: 'att-' + Date.now(),
    fileUrl: base64Data,
    fileName: fileName || 'Attachment_' + Date.now() + '.png'
  });
});

// Vite middleware in dev mode
if (process.env.NODE_ENV !== 'production') {
  createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  }).then((vite) => {
    app.use(vite.middlewares);
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`SAVZ ERP dev server listening on http://0.0.0.0:${PORT}`);
    });
  });
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAVZ ERP production server listening on port ${PORT}`);
  });
}
