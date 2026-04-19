var cache = {};

function buildPath(charId) {
  return 'images/characters/' + charId + '.png';
}

function load(charId) {
  if (!charId) return null;
  var key = String(charId);
  var record = cache[key];
  if (record) {
    if (record.status === 'loaded') return record.img;
    return null;
  }

  var img = tap.createImage();
  cache[key] = { status: 'loading', img: img };

  img.onload = function() {
    var r = cache[key];
    if (r) r.status = 'loaded';
  };
  img.onerror = function() {
    var r = cache[key];
    if (r) r.status = 'failed';
  };
  img.src = buildPath(key);
  return null;
}

function clear() {
  cache = {};
}

module.exports = {
  load: load,
  clear: clear
};
