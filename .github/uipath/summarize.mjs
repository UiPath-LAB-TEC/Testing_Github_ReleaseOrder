// Turns the output of `uip tm run --type package` (run.json + JUnit report) into a Markdown summary
// for the job summary and the pull request comment.
// Usage: node .github/uipath/summarize.mjs <results-dir>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const dir = process.argv[2] || 'tm-results';
const env = process.env;
let run = {};
try { run = JSON.parse(readFileSync(`${dir}/run.json`, 'utf8')).Data || {}; } catch { /* run did not start */ }

const cases = [];
if (existsSync(`${dir}/junit.xml`)) {
  const xml = readFileSync(`${dir}/junit.xml`, 'utf8');
  for (const m of xml.matchAll(/<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g)) {
    const name = (m[1].match(/\bname="([^"]*)"/) || [])[1] || '?';
    const body = m[3] || '';
    const failed = /<(failure|error)\b/.test(body);
    const skipped = /<skipped\b/.test(body);
    const msg = ((body.match(/<(?:failure|error)\b[^>]*message="([^"]*)"/) || [])[1] || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    cases.push({ name, result: failed ? 'Failed' : skipped ? 'Skipped' : 'Passed', msg });
  }
}

const icon = r => r === 'Passed' ? '✅' : r === 'Failed' ? '❌' : '⚪';
const passed = cases.filter(c => c.result === 'Passed').length;
const failed = cases.filter(c => c.result === 'Failed').length;

let md = `<!-- uipath-test-cloud -->\n### UiPath Test Cloud: ${failed ? `❌ ${failed} failed, ${passed} passed` : cases.length ? `✅ all ${passed} passed` : '⚠️ no results'}\n\n`;
md += `| What was tested | |\n|---|---|\n`;
md += `| Branch | \`${env.BRANCH || ''}\` (commit \`${(env.HEAD_SHA || env.GITHUB_SHA || '').slice(0, 7)}\`) |\n`;
md += `| Tests | built from this branch: package **${run.PackageName || '?'} ${run.PackageVersion || '?'}** |\n`;
md += `| App | ${env.APP_URL || '?'} |\n`;
if (run.ExecutionUrl) md += `| Test Manager | [execution ${String(run.ExecutionId || '').slice(0, 8)}](${run.ExecutionUrl}) |\n`;
md += `\n| | Test case | Result |\n|---|---|---|\n`;
for (const c of cases) md += `| ${icon(c.result)} | ${c.name} | ${c.result}${c.msg ? `: ${c.msg.slice(0, 160)}` : ''} |\n`;
writeFileSync(`${dir}/results.md`, md);
console.log(md);
