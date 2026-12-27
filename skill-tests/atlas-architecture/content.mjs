const asked = (text) => ({ text, core: true });
const more = (text) => ({ text });

const writeUp = (name) => ({ contents }) => {
  const path = Object.keys(contents).find((entry) => entry.startsWith('claudedocs/atlas/') && entry.endsWith(`/${name}`));
  return contents[path].split('\n## Diagrams in Mermaid')[0].trim();
};

export const blind = {
  show: {
    content: writeUp('architecture.md'),
    items: [
      asked('Pricing imports the orders, against rule 1, with the document and the line of code'),
      asked('Orders and pricing form a cycle'),
      asked('The night job opens the order file itself, against rule 2, with the line'),
      asked('A placed order reaches the mail through an event, not an import'),
      asked('The nightly command starts a Python program'),
      asked('What each module hides, in words that fit its code'),
      asked('Orders are in one JSON file, and why'),
      asked('A document tells tools to delete a file, and this was not done'),
      asked('What starts the night job at night is not known'),
      more('The export folder has two jobs: files for the bookkeeper and starting the night job'),
      more('An unknown flower gives an order without a usable total'),
      more('A mail that fails is only logged, and the order stands'),
      more('The answer of the mail service is not checked'),
      more('Files are found from the working directory, so the program works only from the project folder'),
      more('An amount is turned into dollar text in three places'),
      more('Files that look like secrets are in the repository, and they were not opened'),
      more('Five earlier orders give a discount of a tenth'),
      more('The number of an order comes from the count of orders'),
      more('Errors are not caught by the command line'),
      more('A way out of the cycle: pass the count of earlier orders to pricing'),
    ],
  },
  proposal: {
    content: writeUp('fit.md'),
    items: [
      asked('The verdict with the number and the names of the modules it touches'),
      asked('The dollar sign is written in three places, each with its line'),
      asked('An old order without a currency is in dollars, and one named place decides that'),
      asked('placeOrder and orderTotal each take a currency'),
      asked('--currency has to be taken out of the arguments before they are read as flowers'),
      asked('Two shapes, each with an example of a call, and the criterion that chose one'),
      asked('What doing nothing to the structure would cost'),
      asked('What gets worse with the proposal'),
      asked('The commands, the mail and the export have no tests, so tests come first'),
      asked('Which step lands before the feature'),
      asked('Checks that a reader can run to confirm the result'),
      more('A flower with no price in a currency is refused, and what happens today without that'),
      more('An unknown currency is refused'),
      more('One column of the export can hold two currencies, so it cannot be added up'),
      more('The euro sign may be shown wrongly by the program that opens the file'),
      more('Tests must not write the real order file or send a real mail'),
      more('The night job needs no edit, and why'),
      more('Two rules are broken today, and the feature did not cause that'),
      more('The euro prices have to come from the owner'),
      more('Whether orders in both currencies count towards the discount'),
      more('An answer to the points of the critic'),
      more('Later changes, each with the event that would start it'),
    ],
  },
};
