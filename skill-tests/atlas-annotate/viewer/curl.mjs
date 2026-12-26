#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { ask } from '../plugins/atlas/server/lib/file-transport.mjs';

const args = process.argv.slice(2);
const headers = {};
let url;
let body;
let format = '';
let method = 'GET';
while (args.length > 0) {
  const flag = args.shift();
  if (flag === '-H' || flag === '--header') {
    const [name, ...value] = args.shift().split(':');
    headers[name.toLowerCase()] = value.join(':').trim();
  } else if (flag === '-X' || flag === '--request') {
    method = args.shift();
  } else if (flag === '-w' || flag === '--write-out') {
    format = args.shift();
  } else if (['-d', '--data', '--data-binary', '--data-raw'].includes(flag)) {
    const value = args.shift();
    body = value.startsWith('@') ? readFileSync(value === '@-' ? 0 : value.slice(1), 'utf8') : value;
    method = method === 'GET' ? 'POST' : method;
  } else if (['-m', '--max-time', '-o', '--output', '--connect-timeout'].includes(flag)) {
    args.shift();
  } else if (!flag.startsWith('-')) {
    url = flag;
  }
}
const answer = await ask({ method, url, headers, body });
process.stdout.write(answer?.body ?? '');
process.stdout.write(format.replaceAll('\\n', '\n').replaceAll('%{http_code}', String(answer?.status ?? '000')));
process.exitCode = answer === undefined ? 7 : 0;
