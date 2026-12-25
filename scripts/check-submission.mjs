#!/usr/bin/env node
/*
 * Checks what the Obsidian plugin review rejects but eslint-plugin-obsidianmd does not report.
 *
 *   npm run check:submission
 */
import { existsSync, readFileSync } from 'fs';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const problems = [];
const check = (isOk, problem) => {
    if (!isOk) problems.push(problem);
};

const { id, version, minAppVersion } = readJson('manifest.json');

// https://docs.obsidian.md/manifest
check(/^[a-z-]+$/.test(id), `manifest.json: id "${id}" may only contain lowercase letters and hyphens`);
check(!id.includes('obsidian'), `manifest.json: id "${id}" may not contain "obsidian"`);
check(!id.endsWith('plugin'), `manifest.json: id "${id}" may not end with "plugin"`);

check(readJson('package.json').version === version, `package.json: version must be ${version}, like in manifest.json`);
check(readJson('versions.json')[version] === minAppVersion, `versions.json: "${version}" must be "${minAppVersion}", like minAppVersion in manifest.json`);

check(existsSync('LICENSE'), 'LICENSE is missing');

// Translations are fine, but only next to an English description
const englishWords = existsSync('README.md') ? readFileSync('README.md', 'utf8').match(/\b[a-z]{2,}\b/gi) ?? [] : [];
check(englishWords.length >= 100, 'README.md needs an English description of the plugin');

if (problems.length > 0) {
    console.error(problems.map((problem) => `✖ ${problem}`).join('\n'));
    process.exit(1);
}
console.log('✔ Ready for submission');
