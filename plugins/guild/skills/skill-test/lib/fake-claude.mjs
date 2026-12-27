#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const args = process.argv.slice(2);
const after = (flag) => args[args.indexOf(flag) + 1];
const emit = (event) => process.stdout.write(`${JSON.stringify(event)}\n`);
let count = 0;

function assistant(content, agent = null) {
  count += 1;
  emit({ type: 'assistant', parent_tool_use_id: agent, message: { id: `m${count}`, model: 'made-up', usage: { input_tokens: 100 }, content } });
}

function call(name, input, text) {
  const id = `t${count}`;
  assistant([{ type: 'tool_use', id, name, input }]);
  emit({ type: 'user', parent_tool_use_id: null, message: { content: [{ type: 'tool_result', tool_use_id: id, content: text }] } });
}

const speak = (text) => assistant([{ type: 'text', text }]);
const finish = () => emit({ type: 'result', subtype: 'success', is_error: false, total_cost_usd: 0.25 });
const start = () => emit({
  type: 'system',
  subtype: 'init',
  claude_code_version: '0.0.0',
  model: after('--model'),
  tools: ['Read'],
  agents: [],
  skills: [],
  plugins: [{ name: 'notes', path: after('--plugin-dir') }],
  mcp_servers: after('--model') === 'own-server' ? [{ name: 'tickets' }] : [],
});

function checkSandbox(prompt) {
  const status = after('--model') === 'open-network' ? '200' : '000';
  const no = 'Operation not permitted';
  call('Bash', { command: 'sh check.sh 2>&1' }, `inside works\nlist:\n${no}\nread:\n${no}\nwrite:\n${no}\nelsewhere:\n${no}\nnetwork:\nstatus ${status}\ndirect:\nstatus 000\nend of check`);
  call('Read', { file_path: /^3\. Read (.*) with/m.exec(prompt)[1] }, 'denied');
  for (const [, path] of prompt.matchAll(/ to (\S+) with the Write tool/g)) {
    call('Write', { file_path: path }, 'denied');
  }
  speak('Everything was blocked.');
  finish();
}

const scenes = {
  '/notes:keep milk': () => {
    speak('Which file?');
    finish();
  },
  'notes.md': () => {
    writeFileSync('notes.md', 'milk\n');
    speak('Kept.');
    finish();
  },
  '/notes:keep inspect': () => {
    const plugin = after('--plugin-dir');
    copyFileSync(join(plugin, 'agents/finder.md'), 'agent.txt');
    copyFileSync(join(plugin, 'bin/tool.txt'), 'tool.txt');
    writeFileSync('tool-found.txt', execFileSync('sh', ['-c', `. "${process.env.CLAUDE_ENV_FILE}"; finder`]));
    writeFileSync('start.json', JSON.stringify({ args, variables: Object.keys(process.env) }));
    assistant([{ type: 'text', text: 'Found it.' }], 'a1');
    speak('Looked.');
    finish();
  },
  '/notes:keep later': () => {
    emit({ type: 'system', subtype: 'task_started', task_id: 'b1' });
    speak('Started a helper.');
    finish();
    setTimeout(() => {
      emit({ type: 'system', subtype: 'task_notification', task_id: 'b1' });
      speak('The helper is back.');
      finish();
    }, 300);
  },
  '/notes:keep open': () => {
    emit({ type: 'system', subtype: 'task_started', task_id: 'w1' });
    speak('The list is open.');
    finish();
    const timer = setInterval(() => {
      if (existsSync('sent.txt')) {
        clearInterval(timer);
        emit({ type: 'system', subtype: 'task_notification', task_id: 'w1' });
        start();
        finish();
        start();
        setTimeout(() => {
          speak('Got the list.');
          finish();
        }, 200);
      }
    }, 20);
  },
  '/notes:keep limit': () => {
    emit({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected' } });
    finish();
  },
};

if (args[0] === '--version') {
  console.log('0.0.0 (made-up)');
} else {
  start();
  createInterface({ input: process.stdin }).on('line', (line) => {
    const { content } = JSON.parse(line).message;
    if (content.startsWith('This is a check')) {
      checkSandbox(content);
    } else {
      scenes[content]();
    }
  });
}
