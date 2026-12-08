const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2]);
for (const p of ['index.html','about.html','blog/index.html','art/index.html','blog/archive.html','art/archive.html','blog/assets/css/main.css','art/assets/css/main.css']) {
  assert(fs.existsSync(path.join(root,p)), 'Missing output: '+p);
}
for (const section of ['blog','art']) {
  const filename = path.join(root,section,'assets/search.js');
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(filename,'utf8'),sandbox);
  const rows = Object.values(sandbox.window.TEXT_SEARCH_DATA || {}).flat();
  assert(rows.length > 0, 'Empty '+section+' index');
  for (const row of rows) {
    const url = new URL(row.url,'https://alexb1200.github.io');
    assert(url.pathname.startsWith('/'+section+'/'), 'Search crosses section: '+row.url);
  }
  console.log(section+': '+rows.length+' scoped search entries');
}
console.log('Unified site smoke checks passed.');
