// `drive` (CONTRACT.md §7).
//
// drive attaches to the session's persistent page, re-applies the stored
// viewport, runs the validated steps in order and reports per-step results,
// console errors, failed requests and JavaScript dialogs. Finding targets and
// polling live in locate.mjs, input events in input.mjs, the capture write in
// evidence.mjs. A protocol error inside a step fails that step and stops the
// run; a lost socket is exit 1.
//
// Private to the implementation: only cli.mjs is a command.

import fs from 'node:fs';

import { CdpError, connect, requireWebSocket } from './cdp.mjs';
import { writeCapture } from './evidence.mjs';
import { clickAt, insertText, moveHeld, pickUp, pressKey, release } from './input.mjs';
import { StepFailure, evaluate, locate, waitUrl } from './locate.mjs';
import { ComputeError } from './output.mjs';
import { isAlive, sleep } from './proc.mjs';
import { readState, writeState } from './session.mjs';
import { SUFFIX_WIDTH, nameSuffix } from './steps.mjs';

export const DRIVE_CAP_MS = 480000;
const SETTLE_MS = 100;
// A page that does not answer domain setup this fast is blocked, not busy.
const SETUP_TIMEOUT_MS = 10000;
const MAX_REPORTED = 50;

// Scrollbars are hidden: a full-page capture drops the page's own, so the steps
// after it would lay the page out wider than the steps before.
async function applyViewport(cdp, viewport) {
  await cdp.send('Emulation.setScrollbarsHidden', { hidden: true });
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: false,
  });
}

async function goto(cdp, url, timeoutMs) {
  const loaded = cdp.waitFor('Page.loadEventFired', timeoutMs);
  loaded.catch(() => {});
  let res;
  try {
    res = await cdp.send('Page.navigate', { url }, { timeoutMs });
  } catch (err) {
    if (err instanceof CdpError) {
      throw new StepFailure(`navigation to ${url} failed: ${err.message}`);
    }
    throw err;
  }
  if (res.errorText) {
    throw new StepFailure(`navigation to ${url} failed: ${res.errorText}`);
  }
  if (res.loaderId === undefined) {
    return; // same-document navigation: no load event follows
  }
  try {
    await loaded;
  } catch {
    throw new StepFailure(`${url} did not finish loading within ${timeoutMs} ms`);
  }
}

// The centre of a click or drag target, scrolled into view.
async function centreOf(cdp, target, timeoutMs) {
  const kind = target.testid !== undefined ? 'testid' : 'text';
  const rect = await locate(cdp, kind, target[kind], 'scroll', timeoutMs);
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

async function click(cdp, step) {
  const { x, y } = await centreOf(cdp, step, step.timeout_ms);
  await clickAt(cdp, x, y);
}

// `to` is located once the drag is on: a drop target may appear only then, and
// scrolling to it moves `from`. The button never stays down for a later drive.
async function drag(cdp, step) {
  let point = await centreOf(cdp, step.from, step.timeout_ms);
  try {
    await pickUp(cdp, point);
    point = await centreOf(cdp, step.to, step.timeout_ms);
    // The first move enters the target, the second is the dragover it accepts in.
    await moveHeld(cdp, point);
    await moveHeld(cdp, point);
  } finally {
    await release(cdp, point);
  }
}

async function fill(cdp, step) {
  await locate(cdp, 'testid', step.testid, 'focus', step.timeout_ms);
  if (step.value === '') {
    await pressKey(cdp, 'Backspace');
    return;
  }
  await insertText(cdp, step.value);
}

async function press(cdp, step) {
  if (step.testid !== undefined) {
    await locate(cdp, 'testid', step.testid, 'focus', step.timeout_ms);
  }
  await pressKey(cdp, step.key);
}

async function capture(ctx, step) {
  const { cdp, state } = ctx;
  const metrics = await cdp.send('Page.getLayoutMetrics', {}, { timeoutMs: step.timeout_ms });
  const size = metrics.cssContentSize || metrics.contentSize;
  const width = Math.max(1, Math.ceil(Math.max(size.width, state.viewport.width)));
  const height = Math.max(1, Math.ceil(Math.max(size.height, state.viewport.height)));
  let shot;
  try {
    shot = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    }, { timeoutMs: Math.max(step.timeout_ms, 30000) });
  } catch (err) {
    if (err instanceof CdpError) {
      throw new StepFailure(`capture failed: ${err.message}`);
    }
    throw err;
  }
  try {
    return writeCapture(ctx.dir, ctx.evidenceDir, step.name, Buffer.from(shot.data, 'base64'), state.viewport);
  } catch (err) {
    throw new StepFailure(`cannot write ${step.name} into ${ctx.evidenceDir}: ${err.code || err.message}`);
  }
}

// Captured from the top: a scrolled page draws its fixed and sticky elements at
// the scroll offset, over content in the middle of the capture.
async function screenshot(ctx, step) {
  const { cdp, state } = ctx;
  const suffix = nameSuffix(step.name);
  const want = SUFFIX_WIDTH[suffix];
  if (state.viewport.width !== want) {
    throw new StepFailure(`${step.name} needs a viewport width of ${want} (${suffix}); the viewport is ${state.viewport.width}×${state.viewport.height}`);
  }
  const scrollTo = (left, top) => evaluate(cdp, `scrollTo({ left: ${left}, top: ${top}, behavior: 'instant' })`, step.timeout_ms);
  const [left, top] = await evaluate(cdp, '[scrollX, scrollY]', step.timeout_ms);
  let file;
  try {
    await scrollTo(0, 0);
    file = await capture(ctx, step);
  } catch (err) {
    await scrollTo(left, top).catch(() => {}); // the capture's error is the one to report
    throw err;
  }
  try {
    await scrollTo(left, top);
  } catch (err) {
    if (err instanceof CdpError) {
      throw new StepFailure(`captured, but the scroll position was not restored: ${err.message}`, file);
    }
    throw err;
  }
  return file;
}

async function runStep(ctx, step) {
  const { cdp, state } = ctx;
  const resolve = (url) => new URL(url, state.url).href;
  switch (step.step) {
    case 'goto':
      await goto(cdp, resolve(step.url), step.timeout_ms);
      return null;
    case 'click':
      await click(cdp, step);
      return null;
    case 'drag':
      await drag(cdp, step);
      return null;
    case 'fill':
      await fill(cdp, step);
      return null;
    case 'press':
      await press(cdp, step);
      return null;
    case 'wait':
      if (step.ms !== undefined) {
        await sleep(step.ms);
      } else if (step.url !== undefined) {
        await waitUrl(cdp, resolve(step.url), step.timeout_ms);
      } else {
        await locate(cdp, 'text', step.text, 'locate', step.timeout_ms);
      }
      return null;
    case 'expect':
      if (step.url !== undefined) {
        await waitUrl(cdp, resolve(step.url), step.timeout_ms);
      } else if (step.testid !== undefined) {
        await locate(cdp, 'testid', step.testid, 'locate', step.timeout_ms);
      } else {
        await locate(cdp, 'text', step.text, 'locate', step.timeout_ms);
      }
      return null;
    case 'viewport':
      state.viewport = { width: step.width, height: step.height };
      await applyViewport(cdp, state.viewport);
      writeState(ctx.dir, state);
      return null;
    case 'screenshot':
      return screenshot(ctx, step);
    default:
      throw new StepFailure(`unknown step ${step.step}`);
  }
}

function consoleText(args) {
  return (args || []).map((arg) => {
    if (arg.value !== undefined) {
      return typeof arg.value === 'string' ? arg.value : JSON.stringify(arg.value);
    }
    return arg.description || arg.type;
  }).join(' ');
}

// Append to a reported list, keeping at most MAX_REPORTED entries; the rest
// are only counted, so a page that errors in a loop cannot flood the document.
function report(list, entry) {
  if (list.entries.length < MAX_REPORTED) {
    list.entries.push(entry);
  } else {
    list.dropped += 1;
  }
}

// Collect console errors and failed requests, attributed to the step running
// when each arrives. Entries buffered before this drive started are ignored.
function collect(ctx, startMs) {
  const { cdp } = ctx;
  const fresh = (timestamp) => typeof timestamp !== 'number' || timestamp >= startMs - 1000;
  const requests = new Map();
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error' && fresh(p.timestamp)) {
      report(ctx.consoleErrors, { step: ctx.current, text: consoleText(p.args) });
    }
  });
  cdp.on('Runtime.exceptionThrown', (p) => {
    if (fresh(p.timestamp)) {
      const d = p.exceptionDetails || {};
      const text = d.exception && d.exception.description ? d.exception.description : d.text;
      report(ctx.consoleErrors, { step: ctx.current, text: String(text || 'uncaught exception').split('\n')[0] });
    }
  });
  cdp.on('Log.entryAdded', (p) => {
    const entry = p.entry || {};
    if (entry.level === 'error' && fresh(entry.timestamp)) {
      report(ctx.consoleErrors, { step: ctx.current, text: entry.text || '' });
    }
  });
  cdp.on('Network.requestWillBeSent', (p) => {
    requests.set(p.requestId, p.request ? p.request.url : '');
  });
  cdp.on('Network.loadingFailed', (p) => {
    if (p.canceled || p.errorText === 'net::ERR_ABORTED') {
      return;
    }
    report(ctx.failedRequests, { error_text: p.errorText || 'failed', status: null, step: ctx.current, url: requests.get(p.requestId) || '' });
  });
  cdp.on('Network.responseReceived', (p) => {
    if (p.response && p.response.status >= 400) {
      report(ctx.failedRequests, { error_text: null, status: p.response.status, step: ctx.current, url: p.response.url });
    }
  });
}

/**
 * The reply to a JavaScript dialog. Every dialog is accepted — a step that
 * clicks a control asking for confirmation means to perform that action — and a
 * prompt is answered with its own default text.
 */
export function dialogReply(params) {
  return params.type === 'prompt'
    ? { accept: true, promptText: typeof params.defaultPrompt === 'string' ? params.defaultPrompt : '' }
    : { accept: true };
}

// Answer every dialog as it opens, so input that raised one is not left waiting
// on it, and record it against the running step. A dialog left open would block
// the page for every later drive on the session.
export function watchDialogs(ctx) {
  const { cdp } = ctx;
  cdp.on('Page.javascriptDialogOpening', (p) => {
    const reply = dialogReply(p);
    report(ctx.dialogs, { accepted: reply.accept, message: String(p.message || ''), step: ctx.current, type: p.type || 'alert' });
    cdp.send('Page.handleJavaScriptDialog', reply).catch(() => {});
  });
}

async function attach(state) {
  if (typeof state.page_ws !== 'string') {
    throw new ComputeError('session launch did not finish; run cleanup and launch a new session');
  }
  try {
    return await connect(state.page_ws);
  } catch (err) {
    if (!isAlive(state.chrome_pid)) {
      throw new ComputeError(`session page gone: Chrome (pid ${state.chrome_pid}) is not running`);
    }
    throw new ComputeError(`session page gone: ${err.message}`);
  }
}

/** Run the steps in order; returns one result per step (CONTRACT.md §7). */
export async function run(ctx, steps) {
  const results = [];
  let stopped = false;
  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];
    if (stopped) {
      results.push({ error: null, index, screenshot: null, status: 'skipped', step: step.step });
      continue;
    }
    ctx.current = index;
    try {
      const shot = await runStep(ctx, step);
      results.push({ error: null, index, screenshot: shot, status: 'ok', step: step.step });
    } catch (err) {
      // A CdpError here is an error reply or an unanswered call outside a poll
      // (input dispatch, viewport, layout metrics): the step failed, and the
      // page may not answer the next one either, so the run stops.
      if (!(err instanceof StepFailure) && !(err instanceof CdpError)) {
        throw err;
      }
      results.push({ error: err.message, index, screenshot: err instanceof StepFailure ? err.screenshot : null, status: 'failed', step: step.step });
      if (step.step !== 'expect' || err instanceof CdpError) {
        stopped = true;
      }
    }
  }
  return results;
}

export async function drive({ session, steps, evidence: evidenceDir }) {
  requireWebSocket();
  const { dir, state } = readState(session);
  try {
    fs.mkdirSync(evidenceDir, { recursive: true });
  } catch (err) {
    throw new ComputeError(`cannot create evidence directory ${evidenceDir}: ${err.code || err.message}`);
  }
  const startMs = Date.now();
  const cdp = await attach(state);
  const ctx = {
    cdp,
    state,
    dir,
    evidenceDir,
    current: 0,
    consoleErrors: { entries: [], dropped: 0 },
    dialogs: { entries: [], dropped: 0 },
    failedRequests: { entries: [], dropped: 0 },
  };
  let capTimer;
  const cap = new Promise((_, reject) => {
    capTimer = setTimeout(() => {
      cdp.close();
      reject(new ComputeError(`drive exceeded its ${DRIVE_CAP_MS / 1000} s cap`));
    }, DRIVE_CAP_MS);
  });
  try {
    const work = (async () => {
      collect(ctx, startMs);
      watchDialogs(ctx);
      try {
        for (const method of ['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable']) {
          await cdp.send(method, {}, { timeoutMs: SETUP_TIMEOUT_MS });
        }
        await applyViewport(cdp, state.viewport);
      } catch (err) {
        if (err instanceof CdpError) {
          throw new ComputeError(`session page not responding (${err.message}); run cleanup and launch a new session`);
        }
        throw err;
      }
      return run(ctx, steps);
    })();
    const results = await Promise.race([work, cap]);
    // Let events already in flight for the last step arrive.
    await sleep(SETTLE_MS);
    return {
      console_errors: ctx.consoleErrors.entries,
      console_errors_dropped: ctx.consoleErrors.dropped,
      dialogs: ctx.dialogs.entries,
      dialogs_dropped: ctx.dialogs.dropped,
      evidence_dir: evidenceDir,
      failed_requests: ctx.failedRequests.entries,
      failed_requests_dropped: ctx.failedRequests.dropped,
      ok: results.every((r) => r.status === 'ok'),
      session,
      steps: results,
    };
  } finally {
    clearTimeout(capTimer);
    cdp.close();
  }
}
