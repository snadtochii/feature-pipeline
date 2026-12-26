import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gitWithoutPersonalConfig, makeProject, readJson, shortTempFolder, snapshot, writeJson, writeTree } from './files.mjs';
import { allowedTools } from './sandbox.mjs';

const PASSED_ON = ['HOME', 'PATH', 'USER', 'LOGNAME', 'LANG', 'SHELL', 'TMPDIR', 'TERM'];
const QUIET_MS = 4000;
const BUDGET_USD = 6;
const GOODBYE_MS = 20_000;
const running = new Set();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    running.forEach((child) => child.kill());
    process.exit(1);
  });
}

function standInAgent(pluginRoot, name, { report, reads = [] }) {
  const file = join(pluginRoot, 'agents', `${name}.md`);
  const description = /^description:.*$/m.exec(readFileSync(file, 'utf8'))?.[0];
  if (description === undefined) {
    throw new Error(`${file} has no one-line description to keep`);
  }
  const first = reads.length === 0 ? 'Call no tool.' : `First read each of these files once with the Read tool: ${reads.join(', ')}.`;
  writeFileSync(file, `---
name: ${name}
${description}
tools:
  - Read
model: inherit
---

${first} The work itself is already done. Your whole answer is the report between the two marker lines, copied exactly, character for character, without the marker lines. Add nothing before or after it.

=====REPORT
${report.trimEnd()}
=====REPORT
`);
}

function loadPlugins(work, versionFolder, plugins, spec) {
  const loaded = plugins.map((source) => ({ source, root: join(work, 'plugins', basename(source)) }));
  for (const { source, root } of loaded) {
    cpSync(join(versionFolder, source), root, { recursive: true });
    const { name } = readJson(join(root, '.claude-plugin/plugin.json'));
    for (const [agent, standIn] of Object.entries(spec.agents ?? {})) {
      if (agent.startsWith(`${name}:`)) {
        standInAgent(root, agent.slice(name.length + 1), standIn);
      }
    }
    for (const [path, content] of Object.entries(spec.pluginFiles ?? {})) {
      if (path.startsWith(`${source}/`)) {
        const own = path.slice(source.length + 1);
        writeTree(root, { [own]: typeof content === 'function' ? content(readFileSync(join(root, own), 'utf8')) : content });
      }
    }
  }
  const standIns = Object.entries(spec.standInPlugins ?? {}).map(([name, files]) => {
    const root = join(work, 'plugins', name);
    writeTree(root, { '.claude-plugin/plugin.json': JSON.stringify({ name }), ...files });
    return root;
  });
  return [...loaded.map(({ root }) => root), ...standIns];
}

const inputTokens = (usage) => usage.input_tokens + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0);

function usageOf(events) {
  const requests = new Map();
  for (const event of events) {
    if (event.type === 'assistant') {
      requests.set(event.message.id, { usage: event.message.usage, sub: event.parent_tool_use_id != null, model: event.message.model });
    }
  }
  const all = [...requests.values()];
  const main = all.filter((request) => !request.sub);
  return {
    requests: main.length,
    firstInput: main.length === 0 ? 0 : inputTokens(main[0].usage),
    input: main.reduce((sum, request) => sum + inputTokens(request.usage), 0),
    models: [...new Set(all.map((request) => request.model))],
    cost: events.findLast((event) => event.type === 'result')?.total_cost_usd ?? 0,
  };
}

const resultText = (content) => (typeof content === 'string' ? content : (content ?? []).map((part) => part.text ?? '').join('\n'));

function callsOf(events) {
  const results = new Map();
  for (const event of events) {
    const blocks = event.type === 'user' && Array.isArray(event.message.content) ? event.message.content : [];
    for (const block of blocks.filter((item) => item.type === 'tool_result')) {
      results.set(block.tool_use_id, { failed: block.is_error === true, text: resultText(block.content) });
    }
  }
  return events
    .filter((event) => event.type === 'assistant' && event.parent_tool_use_id == null)
    .flatMap((event) => event.message.content.filter((block) => block.type === 'tool_use').map((block) => ({ turn: event.turn, name: block.name, input: block.input, ...results.get(block.id) })));
}

function unexpectedStart(init, pluginRoots) {
  const foreign = init.plugins.filter((plugin) => plugin.path !== 'builtin' && !pluginRoots.includes(plugin.path));
  const servers = init.mcp_servers;
  const serverTools = init.tools.filter((tool) => tool.startsWith('mcp__'));
  return servers.length + serverTools.length + foreign.length === 0 ? '' : `the session loaded something it was not given: ${JSON.stringify({ servers, serverTools, foreign })}`;
}

function converse({ claude, args, cwd, env, pluginRoots, spec, before, minutes, quietMs }) {
  const events = [];
  const turns = [];
  const memo = {};
  const pending = new Set();
  let stop = '';
  return new Promise((resolve) => {
    const child = spawn(claude, args, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] });
    running.add(child);
    let quiet;
    let leaving;
    let rest = '';
    let stderr = '';
    const halt = (reason) => {
      stop ||= reason;
      child.kill();
    };
    const limit = setTimeout(() => halt(`no end after ${minutes} minutes`), minutes * 60_000);
    const say = (text) => {
      turns.push({ owner: text, texts: [] });
      child.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content: text } })}\n`);
    };
    const leave = () => {
      leaving = setTimeout(() => child.kill(), GOODBYE_MS);
      child.stdin.end();
    };
    const answer = async () => {
      const turn = turns.at(-1);
      turn.after = snapshot(cwd);
      if (stop !== '') {
        leave();
        return;
      }
      let next;
      try {
        next = spec.reply({ text: turn.texts.join('\n\n'), turn: turns.length - 1, before, after: turn.after, memo, folder: cwd });
        if (typeof next?.act === 'function') {
          turns.push({ owner: `(${next.does})`, texts: [] });
          await next.act();
          return;
        }
      } catch (error) {
        halt(`the scripted owner failed: ${error.message}`);
        return;
      }
      if (next === null) {
        leave();
      } else if (next === undefined) {
        quiet = setTimeout(answer, quietMs);
      } else {
        say(next);
      }
    };
    const onEvent = (event) => {
      event.turn = turns.length - 1;
      events.push(event);
      clearTimeout(quiet);
      if (event.type === 'system' && event.subtype === 'init') {
        const problem = unexpectedStart(event, pluginRoots);
        if (problem !== '') {
          halt(problem);
          return;
        }
      }
      if (event.type === 'system' && event.subtype === 'task_started') {
        pending.add(event.task_id);
      }
      if (event.type === 'system' && event.subtype === 'task_notification') {
        pending.delete(event.task_id);
      }
      if (event.type === 'assistant' && event.parent_tool_use_id == null) {
        turns.at(-1).texts.push(...event.message.content.filter((block) => block.type === 'text').map((block) => block.text));
      }
      if (event.type === 'rate_limit_event' && event.rate_limit_info?.status === 'rejected') {
        stop ||= 'usage limit';
      }
      if (event.type === 'result' && event.is_error) {
        stop ||= `error: ${String(event.result ?? event.subtype).slice(0, 300)}`;
      }
      const last = events.findLast((item) => (['assistant', 'user', 'result'].includes(item.type) || item.subtype === 'init') && item.parent_tool_use_id == null);
      if (last?.type === 'result' && leaving === undefined && (pending.size === 0 || spec.actsWhileWaiting)) {
        quiet = setTimeout(answer, quietMs);
      }
    };
    child.stdout.on('data', (chunk) => {
      const lines = (rest + chunk).split('\n');
      rest = lines.pop();
      lines.filter((line) => line.startsWith('{')).forEach((line) => onEvent(JSON.parse(line)));
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.stdin.on('error', () => halt('the session closed its input'));
    const finish = (exit) => {
      clearTimeout(quiet);
      clearTimeout(limit);
      clearTimeout(leaving);
      running.delete(child);
      resolve({ events, turns, stop: stop || (exit === 0 || leaving !== undefined ? '' : `exit ${exit}`), stderr });
    };
    child.on('error', (error) => finish(error.message));
    child.on('close', finish);
    say(spec.prompt);
  });
}

export async function runSession({ claude, out, version, test, spec, settings, identity, quietMs = QUIET_MS }) {
  mkdirSync(out);
  const work = join(shortTempFolder(), `st-${randomBytes(4).toString('hex')}`);
  const cwd = join(work, 'code', test.projectName);
  try {
    const pluginRoots = loadPlugins(work, version.folder, test.plugins, spec);
    makeProject(cwd, test.projects[spec.project]);
    writeTree(cwd, typeof spec.files === 'function' ? spec.files(cwd) : spec.files ?? {});
    const before = snapshot(cwd);
    mkdirSync(join(work, 'tmp'));
    writeTree(join(work, 'bin'), spec.programs ?? {});
    writeFileSync(join(work, 'before-each-command.sh'), `export PATH="${join(work, 'bin')}:$PATH"\n`);
    const env = {
      ...Object.fromEntries(PASSED_ON.filter((key) => process.env[key] !== undefined).map((key) => [key, process.env[key]])),
      ...gitWithoutPersonalConfig(),
      CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1',
      CLAUDE_CODE_TMPDIR: join(work, 'tmp'),
      CLAUDE_ENV_FILE: join(work, 'before-each-command.sh'),
    };
    const args = [
      '-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose',
      '--model', test.model, '--effort', test.effort,
      '--strict-mcp-config', '--setting-sources', '', '--settings', JSON.stringify(settings),
      ...pluginRoots.flatMap((root) => ['--plugin-dir', root]),
      '--tools', test.tools.join(','), '--allowedTools', ...allowedTools(test.tools, work),
      '--permission-prompts', 'none', '--no-chrome', '--no-session-persistence', '--max-budget-usd', String(BUDGET_USD),
    ];

    const started = new Date();
    const { events, turns, stop, stderr } = await converse({ claude, args, cwd, env, pluginRoots, spec, before, minutes: test.minutes ?? 15, quietMs });
    const ended = new Date();
    const after = snapshot(cwd);
    const contents = {};
    for (const [path, hash] of Object.entries(after)) {
      if (hash !== 'dir' && before[path] !== hash) {
        contents[path] = readFileSync(join(cwd, path), 'utf8');
      }
    }
    const init = events.find((event) => event.type === 'system' && event.subtype === 'init');
    const record = {
      ...identity,
      version: version.name,
      versionHash: version.hash,
      stop: stop || (init === undefined ? 'the session never started' : ''),
      startedOn: started.toLocaleDateString('sv'),
      endedOn: ended.toLocaleDateString('sv'),
      seconds: Math.round((ended - started) / 1000),
      start: init && { claude: init.claude_code_version, model: init.model, tools: init.tools, agents: init.agents, skills: init.skills, plugins: init.plugins.map((plugin) => plugin.name) },
      before,
      after,
      turns: turns.map((turn) => ({ ...turn, after: turn.after ?? after })),
      contents,
      usage: usageOf(events),
      calls: callsOf(events),
    };
    writeFileSync(join(out, 'stream.jsonl'), events.map((event) => JSON.stringify(event)).join('\n'));
    writeTree(join(out, 'files'), contents);
    if (stderr !== '') {
      writeFileSync(join(out, 'stderr.txt'), stderr);
    }
    writeJson(join(out, 'record.json'), record);
    return record;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
