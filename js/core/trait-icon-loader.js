var cache = {};

function buildPath(charId) {
  return 'images/traits/' + charId + '.png';
}

function load(charId) {
  if (!charId) return null;
  var key = String(charId);
  var record = cache[key];
  if (record) return record.status === 'loaded' ? record.img : null;

  var img = tap.createImage();
  cache[key] = { status: 'loading', img: img };
  img.onload = function () {
    if (cache[key]) cache[key].status = 'loaded';
  };
  img.onerror = function () {
    if (cache[key]) cache[key].status = 'failed';
  };
  img.src = buildPath(key);
  return null;
}

function loadTrait(charId, trait) {
  var assetId = trait && trait.id && !trait.signature ? 'trait_' + trait.id : charId;
  return load(assetId);
}

function clear() {
  cache = {};
}

module.exports = {
  load: load,
  loadTrait: loadTrait,
  clear: clear
};
