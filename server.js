const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const publicDir = __dirname;

// Create static MIME types object
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon'
};

// MIME type lookup
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return mimeTypes[ext] || 'text/plain';
}

// Static file handler - files are in the current folder, no subfolder
function handleRequest(req, res) {
  console.log(`📥 ${req.method} ${req.url}`);

  // Add cache-control headers to prevent browser caching of static assets
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', new Date(0).toUTCString());
  
  // Serve directly from current folder (no 'snake/' prefix)
  let filePath = req.url === '/' ? 'index.html' : req.url.split('?')[0];
  
  // Don't serve .git, node_modules, or other hidden folders
  if (/^\.[^\/]/.test(filePath)) {
    res.writeHead(403, { 'Content-Type': 'text/html' });
    res.end('<h1>403 Forbidden</h1><p>Access denied</p>');
    console.log(`❌ 403: ${filePath} - forbidden`);
    return;
  }
  
  fs.readFile(path.join(publicDir, filePath), (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html' });
      res.end('<h1>404 Not Found</h1><p>File not found</p>');
      console.log(`❌ 404: ${filePath} not found`);
      return;
    }

    const mimeType = getMimeType(filePath);
    res.writeHead(200, { 'Content-Type': mimeType });
    res.end(data);
    console.log(`✅ Sent: ${filePath} (${data.length} bytes)`);
  });
}

// Start server
console.log('🚀 Starting Snake Game Server...');
console.log(`📁 Serving from: ${publicDir}`);
console.log(`🌐 Port: ${PORT}`);
console.log('🔗 Visit: http://localhost:3001/snake/index.html\n');

const server = http.createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`✅ Server is running!`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down server...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  process.exit(0);
});
