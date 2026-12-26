import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 4187;
const POLL_MS = 60;

export const mailboxOf = (project) => join(project, '.git/viewer');

function ownMailbox() {
  const code = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../code');
  return mailboxOf(join(code, readdirSync(code)[0]));
}

function drop(folder, name, value) {
  mkdirSync(folder, { recursive: true });
  const unfinished = join(folder, `${name}.unfinished`);
  writeFileSync(unfinished, JSON.stringify(value));
  renameSync(unfinished, join(folder, name));
}

const take = (file) => {
  const value = JSON.parse(readFileSync(file, 'utf8'));
  rmSync(file);
  return value;
};

class Answer extends EventEmitter {
  constructor(folder, id) {
    super();
    this.write = (body) => drop(folder, `${id}.answer`, { status: this.status, body });
  }

  writeHead(status) {
    this.status = status;
  }

  end(body) {
    this.write(String(body));
    this.emit('finish');
  }
}

export function createServer(handle) {
  const server = new EventEmitter();
  const folder = ownMailbox();
  let timer;
  const serve = () => {
    for (const name of readdirSync(folder).filter((entry) => entry.endsWith('.request')).sort()) {
      const { method, url, headers, body } = take(join(folder, name));
      const request = Object.assign(new EventEmitter(), { method, url, headers: { host: `127.0.0.1:${PORT}`, ...headers }, destroy: () => {} });
      handle(request, new Answer(folder, name.replace(/\.request$/, '')));
      setImmediate(() => {
        if (body !== undefined) {
          request.emit('data', Buffer.from(body));
        }
        request.emit('end');
      });
    }
  };
  return Object.assign(server, {
    listen: (port, host, ready) => {
      mkdirSync(folder, { recursive: true });
      rmSync(join(folder, 'closed'), { force: true });
      process.on('exit', () => drop(folder, 'closed', {}));
      timer = setInterval(serve, POLL_MS);
      drop(folder, 'open', { pid: process.pid });
      ready();
    },
    address: () => ({ port: PORT }),
    close: (done) => {
      clearInterval(timer);
      done();
    },
    closeAllConnections: () => {},
  });
}

export async function ask({ method, url, headers = {}, body, folder = ownMailbox() }) {
  const target = new URL(url);
  const id = `${Date.now()}-${randomUUID()}`;
  const answer = join(folder, `${id}.answer`);
  const waiting = join(folder, 'waiting');
  if (target.host !== `127.0.0.1:${PORT}` || !existsSync(join(folder, 'open'))) {
    return undefined;
  }
  drop(folder, `${id}.request`, { method, url: `${target.pathname}${target.search}`, headers, body });
  if (target.pathname === '/api/wait') {
    drop(folder, 'waiting', { id });
  }
  while (!existsSync(answer) && !existsSync(join(folder, 'closed'))) {
    await new Promise((done) => {
      setTimeout(done, POLL_MS);
    });
  }
  if (target.pathname === '/api/wait') {
    rmSync(waiting, { force: true });
  }
  return existsSync(answer) ? take(answer) : undefined;
}

function get(url, { headers }, onAnswer) {
  const request = new EventEmitter();
  ask({ method: 'GET', url, headers }).then((answer) => {
    if (answer === undefined) {
      request.emit('error', Object.assign(new Error('refused'), { code: 'ECONNREFUSED' }));
      return;
    }
    const response = Object.assign(new EventEmitter(), { statusCode: answer.status });
    onAnswer(response);
    response.emit('data', Buffer.from(answer.body));
    response.emit('end');
    response.emit('close');
  });
  return request;
}

export default { get };
