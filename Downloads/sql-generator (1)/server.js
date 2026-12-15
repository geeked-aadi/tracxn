// Local server: serves the page and calls the LLM, so the API key never reaches the browser.
const http = require('http');
const fs = require('fs');
const path = require('path');

// Minimal .env loader
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { console.warn('No .env file found. Copy .env.example to .env and add your key.'); }

const PROVIDER = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
const PORT = process.env.PORT || 3000;

const SYSTEM = `You translate questions about a SQLite database into SQL.
First analyse the question: what is asked, which tables, columns, joins, filters and aggregations are needed.
Reply with only a JSON object: {"explanation": "one or two sentences on how you read the question", "sql": "a single SQLite statement"}.
Use only tables and columns in the schema. Double-quote identifiers that need it.
If the user asks to change or delete data, return that statement as asked; a validator will block it.
If the schema cannot answer the question, return "sql": "" and say why in "explanation".`;

async function post(url, headers, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(180000) // 3-minute timeout
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${PROVIDER} API ${res.status}: ${data.error?.message || res.statusText}`);
  return data;
}

async function askLLM(prompt) {
  if (PROVIDER === 'openai') {
    if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is missing in .env');
    const data = await post('https://api.openai.com/v1/chat/completions',
      { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      {
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }],
        response_format: { type: 'json_object' }
      });
    return data.choices?.[0]?.message?.content;
  }
  if (PROVIDER !== 'gemini') throw new Error('LLM_PROVIDER must be "gemini" or "openai"');
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is missing in .env');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const data = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    { 'x-goog-api-key': process.env.GEMINI_API_KEY },
    {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    });
  return data.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('');
}

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8` });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    return send(res, 200, fs.readFileSync(path.join(__dirname, 'public', 'index.html')), 'text/html');
  }
  if (req.method !== 'POST' || req.url !== '/api/generate-sql') return send(res, 404, { error: 'Not found' });
  if (!req.headers['content-type']?.startsWith('application/json')) return send(res, 415, { error: 'JSON only' });

  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 200000) req.destroy(); });
  req.on('end', async () => {
    try {
      const { question, schema, previousSql, error } = JSON.parse(raw);
      if (!question || !schema) return send(res, 400, { error: 'question and schema are required' });
      let prompt = `Database schema:\n${schema}\n\nQuestion: ${question}`;
      if (error) prompt += `\n\nThis SQL failed:\n${previousSql}\nError: ${error}\nReturn a corrected query.`;
      const text = await askLLM(prompt);
      const out = JSON.parse(String(text).replace(/^```(?:json)?|```$/g, '').trim());
      send(res, 200, { sql: String(out.sql || '').trim(), explanation: String(out.explanation || '') });
    } catch (err) {
      console.error(err.message);
      send(res, 500, { error: err.message });
    }
  });
});

server.timeout = 180000;
server.listen(PORT, '127.0.0.1', () => console.log(`Open http://localhost:${PORT}  (LLM: ${PROVIDER})`));