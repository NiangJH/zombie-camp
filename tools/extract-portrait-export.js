'use strict';

var fs = require('fs');
var path = require('path');

var archivePath = process.argv[2] || '/tmp/zombie-camp-portraits.zip';
var outputDir = path.resolve(__dirname, '../images/characters');
var archive = fs.readFileSync(archivePath);
var offset = 0;
var extracted = [];

fs.mkdirSync(outputDir, { recursive: true });

while (offset + 30 <= archive.length && archive.readUInt32LE(offset) === 0x04034b50) {
  var method = archive.readUInt16LE(offset + 8);
  var compressedSize = archive.readUInt32LE(offset + 18);
  var uncompressedSize = archive.readUInt32LE(offset + 22);
  var nameLength = archive.readUInt16LE(offset + 26);
  var extraLength = archive.readUInt16LE(offset + 28);
  var nameStart = offset + 30;
  var dataStart = nameStart + nameLength + extraLength;
  var dataEnd = dataStart + compressedSize;
  var name = archive.toString('utf8', nameStart, nameStart + nameLength);

  if (method !== 0 || compressedSize !== uncompressedSize) throw new Error('Only stored ZIP entries are supported');
  if (!/^char_\d{3}\.png$/.test(name)) throw new Error('Unexpected portrait filename: ' + name);
  if (dataEnd > archive.length) throw new Error('Truncated portrait data: ' + name);

  var data = archive.subarray(dataStart, dataEnd);
  if (data.length < 8 || data.toString('hex', 0, 8) !== '89504e470d0a1a0a') {
    throw new Error('Invalid PNG data: ' + name);
  }
  fs.writeFileSync(path.join(outputDir, name), data);
  extracted.push(name);
  offset = dataEnd;
}

if (extracted.length !== 30) throw new Error('Expected 30 portraits, extracted ' + extracted.length);
console.log('Extracted ' + extracted.length + ' PNG portraits to ' + outputDir);
