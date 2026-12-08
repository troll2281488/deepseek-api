const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const HOST = '127.0.0.1';
const PORT = 3210;
const UPSTREAM = 'https://www.ai-funpay.ru/v1/chat/completions';
const HTML = path.join(__dirname, 'index.html');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    return res.end(fs.readFileSync(HTML));
  }

  if (req.method === 'POST' && url.pathname === '/api/chat') {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1_000_000) req.destroy();
    });
    req.on('end', async () => {
      try {
        const body = JSON.parse(raw || '{}');
        const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
        if (!apiKey || apiKey.length > 300) {
          res.writeHead(400, {'Content-Type':'application/json'});
          return res.end(JSON.stringify({error:'Вставь корректный API-ключ.'}));
        }
        if (!Array.isArray(body.messages) || body.messages.length === 0) {
          res.writeHead(400, {'Content-Type':'application/json'});
          return res.end(JSON.stringify({error:'Нет сообщений для отправки.'}));
        }
        const payload = {
          model: String(body.model || 'deepseek-v4.1-flash'),
          messages: body.messages,
          temperature: 0.7,
          max_tokens: 2048
        };
        const upstream = await fetch(UPSTREAM, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(120000)
        });
        const responseText = await upstream.text();
        res.writeHead(upstream.status, {
          'Content-Type':'application/json; charset=utf-8',
          'Cache-Control':'no-store'
        });
        res.end(responseText);
      } catch (err) {
        const message = err.name === 'TimeoutError'
          ? 'Natpush не ответил за 120 секунд.'
          : `Ошибка локального сервера: ${err.message}`;
        if (!res.headersSent) res.writeHead(502, {'Content-Type':'application/json'});
        res.end(JSON.stringify({error:message}));
      }
    });
    return;
  }

  res.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'});
  res.end('Not found');
});

server.listen(PORT, HOST, () => {
  console.log(`Natpush Chat открыт: http://${HOST}:${PORT}`);
  console.log('Сервер слушает только этот компьютер. Не публикуйте его в интернете.');
});
