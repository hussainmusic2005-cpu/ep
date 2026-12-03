require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();
app.use(express.json({ limit: '20kb' }));
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' })); // later: set to your real website
app.use(rateLimit({ windowMs: 60000, max: 20 }));              // 20 requests per minute

app.post('/api/chat', async (req, res) => {
  const { prompt } = req.body || {};
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 8000)
    return res.status(400).json({ error: 'Invalid prompt' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data.error?.message || 'AI provider error' });
    res.json({ text: data.content.map(c => c.text || '').join('') });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Backend failed to reach the AI service' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Backend running on http://localhost:' + PORT));
