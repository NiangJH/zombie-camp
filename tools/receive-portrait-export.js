'use strict';

var fs = require('fs');
var http = require('http');

var PORT = 8127;
var OUTPUT = '/tmp/zombie-camp-portraits.zip';
var MAX_BYTES = 64 * 1024 * 1024;

var server = http.createServer(function (request, response) {
  response.setHeader('Access-Control-Allow-Origin', 'http://localhost:8000');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }
  if (request.method !== 'POST' || request.url !== '/portraits.zip') {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  var chunks = [];
  var size = 0;
  request.on('data', function (chunk) {
    size += chunk.length;
    if (size > MAX_BYTES) request.destroy(new Error('Archive exceeds size limit'));
    else chunks.push(chunk);
  });
  request.on('end', function () {
    fs.writeFileSync(OUTPUT, Buffer.concat(chunks));
    response.writeHead(200, { 'Content-Type': 'text/plain' });
    response.end('Saved');
    console.log('Saved ' + size + ' bytes to ' + OUTPUT);
    setTimeout(function () { server.close(); }, 50);
  });
  request.on('error', function (error) {
    console.error(error.message);
    if (!response.headersSent) response.writeHead(400);
    response.end('Failed');
  });
});

server.listen(PORT, '0.0.0.0', function () {
  console.log('Portrait receiver listening on http://localhost:' + PORT);
});
