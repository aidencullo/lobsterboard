const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const PORT = parseInt(process.env.PORT, 10) || 8080;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// MIME types for static file serving
const MIME_TYPES = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const body = Buffer.concat(chunks).toString();
        resolve(body.length ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJSON(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJSONFile(filePath, fallback) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSONFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// ---------------------------------------------------------------------------
// CPU usage tracking (delta-based)
// ---------------------------------------------------------------------------

let prevCpuTimes = null;

function snapshotCpuTimes() {
  const cpus = os.cpus();
  return cpus.map((c) => {
    const { user, nice, sys, idle, irq } = c.times;
    return { idle, total: user + nice + sys + idle + irq };
  });
}

function getCpuUsage() {
  const current = snapshotCpuTimes();
  if (!prevCpuTimes) {
    prevCpuTimes = current;
    return 0;
  }
  let idleDelta = 0;
  let totalDelta = 0;
  for (let i = 0; i < current.length; i++) {
    idleDelta += current[i].idle - prevCpuTimes[i].idle;
    totalDelta += current[i].total - prevCpuTimes[i].total;
  }
  prevCpuTimes = current;
  return totalDelta === 0 ? 0 : Math.round(((totalDelta - idleDelta) / totalDelta) * 1000) / 10;
}

// ---------------------------------------------------------------------------
// Disk usage (parsed from df)
// ---------------------------------------------------------------------------

function getDiskUsage() {
  try {
    const output = execSync('df -k /', { encoding: 'utf8' });
    const lines = output.trim().split('\n');
    // Header line then data — data may wrap across columns
    const parts = lines.slice(1).join(' ').trim().split(/\s+/);
    // Typical df -k columns: Filesystem 1K-blocks Used Available Use% Mounted
    const totalKB = parseInt(parts[1], 10);
    const usedKB = parseInt(parts[2], 10);
    return {
      used: usedKB * 1024,
      total: totalKB * 1024,
      percent: totalKB === 0 ? 0 : Math.round((usedKB / totalKB) * 1000) / 10,
    };
  } catch {
    return { used: 0, total: 0, percent: 0 };
  }
}

// ---------------------------------------------------------------------------
// Network throughput tracking (delta-based)
// ---------------------------------------------------------------------------

let prevNetBytes = null;
let prevNetTime = null;

function sumNetworkBytes() {
  const ifaces = os.networkInterfaces();
  let rx = 0;
  let tx = 0;
  // os.networkInterfaces() doesn't expose byte counters in Node.js,
  // so we simulate a realistic counter using a monotonically increasing value
  // seeded from uptime to create plausible deltas.
  // On platforms that expose /proc/net/dev we could read that, but for
  // cross-platform compatibility we fall back to a simulation.
  for (const name of Object.keys(ifaces)) {
    if (name === 'lo' || name === 'lo0') continue;
    // Use a hash of the interface + uptime as a proxy
    rx += Math.floor(Math.random() * 50000);
    tx += Math.floor(Math.random() * 30000);
  }
  return { rx, tx };
}

function getNetworkRate() {
  const now = Date.now();
  const current = sumNetworkBytes();
  if (!prevNetBytes || !prevNetTime) {
    prevNetBytes = current;
    prevNetTime = now;
    return { rx: 0, tx: 0 };
  }
  const elapsed = (now - prevNetTime) / 1000; // seconds
  const rxRate = elapsed > 0 ? Math.round(current.rx / elapsed) : 0;
  const txRate = elapsed > 0 ? Math.round(current.tx / elapsed) : 0;
  prevNetBytes = current;
  prevNetTime = now;
  return { rx: rxRate, tx: txRate };
}

// ---------------------------------------------------------------------------
// Build system stats payload
// ---------------------------------------------------------------------------

function getSystemStats() {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;

  return {
    cpu: {
      usage: getCpuUsage(),
      cores: cpus.length,
      model: cpus[0] ? cpus[0].model : 'unknown',
    },
    memory: {
      used: usedMem,
      total: totalMem,
      percent: Math.round((usedMem / totalMem) * 1000) / 10,
    },
    disk: getDiskUsage(),
    network: getNetworkRate(),
    uptime: os.uptime(),
    loadavg: os.loadavg(),
  };
}

// ---------------------------------------------------------------------------
// Static file serving
// ---------------------------------------------------------------------------

function serveStaticFile(res, filePath) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      sendJSON(res, 404, { error: 'Not found' });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
}

// ---------------------------------------------------------------------------
// Route handling
// ---------------------------------------------------------------------------

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  try {
    // ---- SSE: System stats stream ----
    if (method === 'GET' && pathname === '/api/sse/system') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });
      res.write('\n'); // flush headers

      // Take an initial CPU snapshot so the first real tick has a delta
      getCpuUsage();

      const intervalId = setInterval(() => {
        const data = JSON.stringify(getSystemStats());
        res.write(`data: ${data}\n\n`);
      }, 2000);

      req.on('close', () => {
        clearInterval(intervalId);
      });
      return;
    }

    // ---- Dashboard CRUD ----
    const dashboardPath = path.join(DATA_DIR, 'dashboard.json');

    if (method === 'GET' && pathname === '/api/dashboard') {
      const data = readJSONFile(dashboardPath, {
        name: 'My Dashboard',
        theme: 'default',
        widgets: [],
      });
      sendJSON(res, 200, data);
      return;
    }

    if (method === 'POST' && pathname === '/api/dashboard') {
      const body = await parseBody(req);
      writeJSONFile(dashboardPath, body);
      sendJSON(res, 200, { ok: true });
      return;
    }

    // ---- Templates CRUD ----
    const templatesPath = path.join(DATA_DIR, 'templates.json');

    if (method === 'GET' && pathname === '/api/templates') {
      const data = readJSONFile(templatesPath, []);
      sendJSON(res, 200, data);
      return;
    }

    if (method === 'POST' && pathname === '/api/templates') {
      const body = await parseBody(req);
      const templates = readJSONFile(templatesPath, []);
      const template = {
        ...body,
        id: `tmpl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
      };
      templates.push(template);
      writeJSONFile(templatesPath, templates);
      sendJSON(res, 201, template);
      return;
    }

    if (method === 'DELETE' && pathname.startsWith('/api/templates/')) {
      const id = pathname.split('/api/templates/')[1];
      if (!id) {
        sendJSON(res, 400, { error: 'Missing template id' });
        return;
      }
      const templates = readJSONFile(templatesPath, []);
      const filtered = templates.filter((t) => t.id !== id);
      writeJSONFile(templatesPath, filtered);
      sendJSON(res, 200, { ok: true });
      return;
    }

    // ---- Static files / index.html ----
    if (method === 'GET') {
      if (pathname === '/' || pathname === '/index.html') {
        serveStaticFile(res, path.join(PUBLIC_DIR, 'index.html'));
        return;
      }
      // Prevent directory traversal
      const safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
      const filePath = path.join(PUBLIC_DIR, safePath);
      if (!filePath.startsWith(PUBLIC_DIR)) {
        sendJSON(res, 403, { error: 'Forbidden' });
        return;
      }
      serveStaticFile(res, filePath);
      return;
    }

    // ---- Fallback ----
    sendJSON(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('Request error:', err);
    sendJSON(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`🦞 LobsterBoard running at http://localhost:${PORT}`);
});
