// Generates server/src/config/schema/init-sql.js from init.sql.
//
// acdev bundles the backend into a single file, so __dirname inside a bundled module is the
// bundle's directory, not the module's. Reading init.sql from disk by a __dirname-relative path
// therefore breaks. Embedding the SQL as a module keeps it working; rerun this after updating
// init.sql:
//
//   node scripts/embed-init-sql.mjs
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const root = path.resolve(here, '..');
const source = path.join(root, 'server/src/config/schema/init.sql');
const target = path.join(root, 'server/src/config/schema/init-sql.js');

const sql = fs.readFileSync(source, 'utf8');
if (sql.includes('`') || sql.includes('${')) {
  throw new Error('init.sql contains a backtick or ${, embed it differently');
}

fs.writeFileSync(
  target,
  `// Generated from init.sql by scripts/embed-init-sql.mjs — do not edit by hand.\nexport default ` +
    '`' +
    sql.replace(/\\/g, '\\\\') +
    '`;\n'
);
console.log(`wrote ${path.relative(root, target)} (${sql.length} bytes of SQL)`);
