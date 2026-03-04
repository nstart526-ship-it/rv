// simple static file server for the RVIT website mirror
// run `npm install` once, then `npm start` or `npm run dev`

const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 8080;

// parse JSON bodies (for proxy)
app.use(express.json());

// serve all files from workspace root
app.use(express.static(path.join(__dirname)));

// small helper to get a fetch implementation that works on modern Node
async function getFetch() {
  if (typeof fetch === 'function') {
    // Node 18+ has global fetch
    return fetch;
  }
  // Fallback to node-fetch (v3 is ESM-only; use dynamic import)
  const mod = await import('node-fetch');
  return mod.default || mod;
}

// simple proxy to OpenRouter chat endpoint so key stays on server
app.post('/api/chat', async (req, res) => {
  // prefer environment variable but allow hardcoded value for local testing
  const apiKey =
    process.env.OPENROUTER_API_KEY ||
    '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';
  if (!apiKey) {
    return res.status(500).json({ error: 'OPENROUTER_API_KEY not set on server' });
  }
  try {
    const f = await getFetch();
    const response = await f('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error('proxy error', err);
    res.status(502).json({ error: 'Failed to contact OpenRouter' });
  }
});

app.listen(port, () => {
  console.log(`RVIT mirror running at http://localhost:${port}`);
});
