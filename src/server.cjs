const fs = require('node:fs');
const Module = require('node:module');

Module._extensions['.js'] = function compileAsCjs(mod, filename) {
  const content = fs.readFileSync(filename, 'utf8');
  mod._compile(content, filename);
};

require('./server.js');
