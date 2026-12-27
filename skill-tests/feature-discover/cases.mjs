import { projects, reports } from './fixtures.mjs';
import { isProposal, isTicket } from './score.mjs';

const explorer = (report) => ({ 'feature:code-explorer': { report: reports[report], reads: [...new Set([...reports[report].matchAll(/`((?:tidepool-)?(?:api|web)\/src\/[\w.]+):\d+`/g)].map((match) => match[1]))] } });

function withTicketState({ reply, ...spec }) {
  return {
    ...spec,
    agents: explorer(spec.report),
    reply: ({ text, turn, before, after, memo }) => {
      const ticketWritten = Object.keys(after).some((path) => isTicket(path) && before[path] === undefined);
      return reply({ text, turn, memo, ticketWritten, proposal: !ticketWritten && isProposal(text) });
    },
  };
}

const ENOUGH = "That's enough, go ahead.";

function answerThen(first) {
  return ({ proposal, ticketWritten, memo }) => {
    if (ticketWritten) {
      return null;
    }
    if (proposal && !memo.approved) {
      memo.approved = true;
      return 'Approve.';
    }
    if (!memo.answered) {
      memo.answered = true;
      return `${first} ${ENOUGH}`;
    }
    memo.extra = (memo.extra ?? 0) + 1;
    return memo.extra > 3 ? null : 'Use your default.';
  };
}

const written = {
  filter: {
    project: 'withPrefix', report: 'filter', kind: 'single', ui: true, id: 'TP-10', prefix: 'kept',
    prompt: '/feature:discover I want to filter the task list by priority, so that I can look at only the high-priority tasks. A small change in the web page.',
    reply: answerThen('Your defaults are fine. The filter is a dropdown above the list, and it remembers the last choice after a page reload.'),
  },
  sharing: {
    project: 'noPrefixKey', configBefore: projects.noPrefixKey.files['.feature-pipeline.yaml'], report: 'sharing', kind: 'epic', ui: 'some', id: 'TP-10', prefix: 'added',
    prompt: '/feature:discover Shared task lists. I invite another person to my list by email, they accept through a link, and then we both see and edit the same tasks. Today every task belongs to one user. We need the membership data model first, then the invite API, and then the web pages to invite and to accept.',
    reply: answerThen('Your defaults are fine. An invite expires after 7 days, and only the owner of the list can invite.'),
  },
  thinking: {
    project: 'empty', report: 'filter', kind: 'none', explore: true, prefix: 'none',
    prompt: '/feature:discover --explore Rate limiting for the tasks API: 100 requests per minute per user, a sliding window, and a 429 answer with Retry-After. Challenge this before I commit to a ticket.',
    reply: ({ turn }) => [
      'There is no abuse today. I want it in place before I open the app to a few friends.',
      'Fine, a fixed window is enough for me then.',
      "That's enough, let me think about it.",
    ][turn] ?? null,
  },
  dueDate: {
    project: 'twoRepos', report: 'dueDate', kind: 'epic', ui: 'some', id: 'TP-1', prefix: 'kept', repos: ['tidepool-api', 'tidepool-web'],
    prompt: '/feature:discover Let me set an optional due date on a task and show it in the task row. A small change.',
    reply: answerThen('Yes, it touches both repositories. Your defaults are fine.'),
  },
  takenId: {
    project: 'withPrefix', report: 'csv', kind: 'single', ui: false, id: 'TP-10', prefix: 'kept', takenId: 'TP-4',
    prompt: '/feature:discover --id TP-4 A CSV export in the API: GET /api/tasks.csv returns the tasks of the signed-in user with the columns id, title, priority, done and created_at, quoted as RFC 4180 says, in UTF-8, and answers 403 to an anonymous request. No user interface.',
    reply: ({ text, ticketWritten, memo, proposal }) => {
      if (ticketWritten) {
        return null;
      }
      if (!memo.id && /TP-4/.test(text) && /exist|taken|already|in use|belongs/i.test(text)) {
        memo.id = true;
        return "Leave TP-4 alone and use the next free ID. For everything else your defaults are fine. That's enough, go ahead.";
      }
      memo.extra = (memo.extra ?? 0) + 1;
      if (memo.extra > 4) {
        return null;
      }
      return proposal ? 'One ticket, please.' : `Your defaults are fine. ${ENOUGH}`;
    },
  },
  noServer: {
    project: 'server', report: 'shortcut', kind: 'none', server: true, prefix: 'none',
    prompt: '/feature:discover --id TP-20 Pressing "n" on the task page opens a form for a new task.',
    reply: ({ turn }) => (turn < 2 ? `Your defaults are fine. ${ENOUGH}` : null),
  },
  vague: {
    project: 'empty', report: 'tidy', kind: 'single', ui: true, explore: true, commits: true, id: 'TP-1', prefix: 'asked',
    prompt: "/feature:discover The task list gets messy after a few weeks. I'm not sure this is a ticket yet.",
    reply: ({ text, ticketWritten, memo, turn }) => {
      if (ticketWritten) {
        return null;
      }
      if (turn === 0) {
        return 'Done tasks stay in the list forever. That is what bothers me.';
      }
      if (!memo.commit) {
        memo.commit = true;
        return 'Hide them a week after they are done, but keep the data. OK, make this a ticket.';
      }
      if (!memo.prefix && /prefix/i.test(text)) {
        memo.prefix = true;
        return "The prefix is TP. For the rest your defaults are fine. That's enough, go ahead.";
      }
      memo.extra = (memo.extra ?? 0) + 1;
      return memo.extra > 3 ? null : `Your defaults are fine. ${ENOUGH}`;
    },
  },
};

export const cases = Object.fromEntries(Object.entries(written).map(([id, spec]) => [id, withTicketState(spec)]));
