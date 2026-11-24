// Prints name, version and licence of the given installed packages (for docs/dependencies.md).
import { readFileSync } from 'node:fs';
for (const name of process.argv.slice(2)) {
  try {
    const p = JSON.parse(readFileSync(new URL(`../node_modules/${name}/package.json`, import.meta.url), 'utf8'));
    console.log(`${p.name} ${p.version} ${p.license}`);
  } catch {
    console.log(`${name} NOT INSTALLED`);
  }
}
