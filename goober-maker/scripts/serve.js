// Tiny static server for local development (ES modules need http://, not file://).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

// TASK: answer each request by sending the matching file from this folder
createServer(async (req, res) => {
  // Clean the URL path and strip leading "../" so nobody can read files outside the project
  const path = normalize(new URL(req.url, 'http://x').pathname).replace(/^(\.\.[/\\])+/, '');
  try {
    // Conditional: "/" means the home page
    const file = join('.', path === '/' ? 'index.html' : path);
    res.setHeader('Content-Type', types[extname(file)] ?? 'text/plain');
    res.end(await readFile(file));
  } catch {
    // File missing or unreadable
    res.statusCode = 404;
    res.end('Not found');
  }
}).listen(5173, () => console.log('http://localhost:5173'));
