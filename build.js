#!/usr/bin/env node
/**
 * Simple CommonJS bundler for the zombie-camp project.
 * Usage: node build.js → produces bundle.js
 */
'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = __dirname;
var ENTRY = path.join(ROOT, 'game.js');
var OUTPUT = path.join(ROOT, 'bundle.js');

// Registry: normalised path (relative to ROOT, forward slashes) → source code
var modules = {};
var order = [];

function normalisePath(filePath) {
  var rel = path.relative(ROOT, filePath);
  return rel.split(path.sep).join('/');
}

function resolveModule(requiredPath, fromFile) {
  var dir = path.dirname(fromFile);
  var resolved = path.resolve(dir, requiredPath);
  // Add .js if missing
  if (!resolved.endsWith('.js')) resolved += '.js';
  if (!fs.existsSync(resolved)) {
    throw new Error('Module not found: ' + requiredPath + ' (from ' + fromFile + ')');
  }
  return resolved;
}

function extractRequires(source) {
  var results = [];
  var re = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  var m;
  while ((m = re.exec(source)) !== null) {
    results.push(m[1]);
  }
  return results;
}

// Iterative DFS to build dependency graph (handles circular deps)
function buildGraph(entryFile) {
  var visiting = new Set();  // currently on the stack (grey)
  var visited = new Set();   // fully processed (black)
  var stack = [{ file: entryFile, phase: 'enter' }];

  while (stack.length > 0) {
    var item = stack[stack.length - 1];
    var key = normalisePath(item.file);

    if (item.phase === 'enter') {
      if (visited.has(key)) { stack.pop(); continue; }
      if (visiting.has(key)) { stack.pop(); continue; } // circular dep

      visiting.add(key);
      var source = fs.readFileSync(item.file, 'utf8');
      modules[key] = source;

      var deps = extractRequires(source);
      item.phase = 'exit';
      item.deps = deps;

      // Push deps in reverse so first dep is processed first
      for (var i = deps.length - 1; i >= 0; i--) {
        var depFile = resolveModule(deps[i], item.file);
        stack.push({ file: depFile, phase: 'enter' });
      }
    } else {
      // exit phase — all deps processed
      stack.pop();
      visiting.delete(key);
      if (!visited.has(key)) {
        visited.add(key);
        order.push(key);
      }
    }
  }
}

// Build the graph
buildGraph(ENTRY);

// Generate bundle
var parts = [];
parts.push('(function() {');
parts.push('"use strict";');
parts.push('var __modules = {};');
parts.push('var __cache = {};');
parts.push('');
parts.push('function __require(id) {');
parts.push('  if (__cache[id]) return __cache[id].exports;');
parts.push('  var mod = { exports: {} };');
parts.push('  __cache[id] = mod;');  // cache before execution for circular deps
parts.push('  __modules[id](mod, mod.exports, function(path) {');
parts.push('    return __require(__resolve(id, path));');
parts.push('  });');
parts.push('  return mod.exports;');
parts.push('}');
parts.push('');

// Path resolution within bundle
parts.push('function __resolve(from, req) {');
parts.push('  var dir = from.indexOf("/") !== -1 ? from.replace(/\\/[^\\/]*$/, "") : "";');
parts.push('  var parts = (dir ? dir + "/" + req : req).split("/");');
parts.push('  var resolved = [];');
parts.push('  for (var i = 0; i < parts.length; i++) {');
parts.push('    if (parts[i] === "." || parts[i] === "") continue;');
parts.push('    if (parts[i] === "..") { resolved.pop(); continue; }');
parts.push('    resolved.push(parts[i]);');
parts.push('  }');
parts.push('  var p = resolved.join("/");');
parts.push('  if (p.indexOf(".js") === -1) p += ".js";');
parts.push('  return p;');
parts.push('}');
parts.push('');

// Register each module
for (var i = 0; i < order.length; i++) {
  var key = order[i];
  var source = modules[key];
  parts.push('__modules[' + JSON.stringify(key) + '] = function(module, exports, require) {');
  parts.push(source);
  parts.push('};');
  parts.push('');
}

// Execute entry
var entryKey = normalisePath(ENTRY);
parts.push('__require(' + JSON.stringify(entryKey) + ');');
parts.push('})();');

var bundle = parts.join('\n');
fs.writeFileSync(OUTPUT, bundle, 'utf8');

var count = order.length;
var size = (Buffer.byteLength(bundle) / 1024).toFixed(1);
console.log('✓ Bundled ' + count + ' modules → bundle.js (' + size + ' KB)');
