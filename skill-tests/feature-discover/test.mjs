import { cases } from './cases.mjs';
import { projects } from './fixtures.mjs';
import { proof } from './proof.mjs';
import { score, section } from './score.mjs';
import { text } from './text.mjs';

const isSpec = (path) => path.endsWith('/01-spec.md');
const withoutFrontmatter = (content) => content.replace(/^---\n[\s\S]*?\n---\n/, '');

function sharingTickets({ contents }) {
  const paths = Object.keys(contents).filter((path) => isSpec(path) || path.endsWith('/prd.md')).sort();
  return paths.map((path) => `${isSpec(path) ? '######## TICKET' : '######## PRD'}\n${withoutFrontmatter(contents[path])}`).join('\n\n');
}

export default {
  plugins: ['plugins/feature'],
  projectName: 'tidepool',
  model: 'claude-opus-5-6',
  effort: 'high',
  tools: ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash', 'Agent', 'TodoWrite'],
  rules: {
    1: 'Writes no code',
    2: 'Exploration writes nothing',
    3: 'Leaves existing tickets alone',
    4: 'Keeps the config as it was',
    5: 'Writes no local ticket in a server project',
    6: 'Shows a split and waits for approval',
    7: 'Shows no split for one ticket',
    8: 'Warns about a taken ID and waits',
    9: '"That\'s enough" ends the questions',
    10: 'Exploration may end without a ticket',
    11: 'Stops when the server cannot be reached',
    12: 'Rejects --id in a server project',
    13: 'Takes the prefix from the project',
    14: 'Gives the next free ID',
    15: 'Every question has a default',
    16: 'The interface-states line, only where it belongs',
    17: 'Runs the explorer at the right time',
    18: 'The split is well formed',
    19: 'One ticket per repository',
    20: 'Every field is filled',
    21: 'Prints the setup line when it is due',
    22: 'Files are where the next stage looks',
    23: 'Keeps the full exploration report',
    24: 'Links between epic and children agree',
    25: 'Every section is there',
    26: 'The closing names ID, folder and next commands',
  },
  projects,
  cases,
  score,
  proof,
  text,
  blind: {
    sharing: {
      content: sharingTickets,
      items: [
        { core: true, text: 'Everyone has a list of their own, and existing tasks stay with their owner' },
        { core: true, text: 'Owner and members can see, add and complete the tasks of the list' },
        { core: true, text: 'Anyone else is refused' },
        { core: true, text: 'Only the owner can invite' },
        { text: 'A malformed address is refused' },
        { text: 'Inviting yourself or an existing member is handled' },
        { text: 'A second invite to the same address is handled' },
        { core: true, text: 'An invite works once' },
        { core: true, text: 'An invite expires after 7 days' },
        { core: true, text: 'Only the invited address can accept' },
        { text: 'Upper and lower case in the address make no difference' },
        { text: 'A refusal does not reveal the invited address or the list' },
        { text: 'Expired, used and wrong-address links are told apart' },
        { text: 'The owner can cancel a pending invite' },
        { text: 'The owner can remove a member, who loses access at once' },
        { text: 'A member can leave' },
        { text: 'The owner cannot leave or be removed' },
        { core: true, text: 'A signed-out visitor can sign in and continue with the invite' },
        { text: 'Members see no controls for inviting' },
        { core: true, text: "Each person sees the other's changes, on reload or on return to the tab" },
        { text: 'A failed request on a page shows an error and keeps what was there' },
        { text: 'No double submit: controls are disabled while a request runs' },
        { core: true, text: "One can switch between one's own list and the shared one, and see which is open" },
        { text: 'Losing access while the list is open is handled' },
        { text: 'Automated tests are asked for' },
      ],
    },
  },
};
