/* Stats lab: chapters, story arcs and chapter icons for the kit navigator */
EO.LAB = {
  brand: 'Odds!',
  short: 'ODDS!',
  home: '../metrology/',
  homeLabel: 'Back to the metrology menu',
  arcs: {
    start: { n: 'Start here', s: 'Start', c: 'var(--yellow)' },
    basics: { n: 'Odds, Type A, Type B and the model', s: 'Basics', c: '#7fe0c9' },
    stack: { n: 'Stacking the budget', s: 'Stacking', c: '#ffb85c' },
    machine: { n: 'The machine', s: 'Machine', c: '#a9bcff' },
    bench: { n: 'At the bench', s: 'Bench', c: '#7dff9f' }
  },
  chapters: [
    { id: 'case', t: 'The case', arc: 'start', ic: 'case', z: 'A hundred readings that lied and a budget that counted twice. Name the culprits.' },
    { id: 'dice', t: 'Dice don\'t lie', arc: 'basics', ic: 'die', z: 'Mean, variance and why sums of dice turn into a bell.' },
    { id: 'typea', t: 'Type A', arc: 'basics', ic: 'target', z: 'The shooting gallery: s, s/√n, degrees of freedom and the bias the scatter cannot see.' },
    { id: 'typeb', t: 'Type B', arc: 'basics', ic: 'shapes', z: 'Specs, certificates and digits: the shapes of doubt and their divisors.' },
    { id: 'lever', t: 'Lever arms', arc: 'basics', ic: 'lever', z: 'Sensitivity coefficients, and the spot where first-order math lies.' },
    { id: 'rss', t: 'Root-sum-square', arc: 'stack', ic: 'tri', z: 'Why uncertainties add like triangle sides, and what correlation does to the corner.' },
    { id: 'welch', t: 'k and ν', arc: 'stack', ic: 'bell', z: 'Student\'s t, Welch–Satterthwaite, and a booth that guesses your weight.' },
    { id: 'embedded', t: 'What data knows', arc: 'machine', ic: 'layers', z: 'ANOVA, drift and autocorrelation: which effects your data already measured.' },
    { id: 'auto', t: 'The Auto-Budget', arc: 'machine', ic: 'gear', z: 'Paste your readings and get every uncertainty the data can see. Add only the rest.' },
    { id: 'bench', t: 'The bench', arc: 'bench', ic: 'ticket', z: 'The two Excel workbooks, the cheat sheet and the reflex drill.' }
  ],
  icons: {
    case: '<circle cx="17" cy="17" r="10" style="fill:var(--arc)"/><path d="M24.5 24.5 35 35"/>',
    die: '<rect x="6" y="6" width="28" height="28" rx="6" style="fill:var(--arc)"/><circle cx="14" cy="14" r="1.6"/><circle cx="20" cy="20" r="1.6"/><circle cx="26" cy="26" r="1.6"/>',
    target: '<circle cx="20" cy="20" r="15" style="fill:var(--arc)"/><circle cx="20" cy="20" r="8.5"/><circle cx="20" cy="20" r="2"/>',
    shapes: '<path d="M4 32h12V14H4z" style="fill:var(--arc)"/><path d="M20 32 28 12l8 20z"/>',
    lever: '<path d="M4 27 36 13"/><path d="M15 35h10l-5-13z" style="fill:var(--arc)"/><circle cx="7" cy="21" r="3"/>',
    tri: '<path d="M6 34V8l28 26z" style="fill:var(--arc)"/><path d="M6 27h7v7"/>',
    bell: '<path d="M3 34c7 0 9-25 17-25s10 25 17 25z" style="fill:var(--arc)"/><path d="M20 9v25" stroke-dasharray="3 4"/>',
    layers: '<path d="M20 5 36 13 20 21 4 13z" style="fill:var(--arc)"/><path d="M4 20l16 8 16-8M4 27l16 8 16-8"/>',
    gear: '<circle cx="20" cy="20" r="9" style="fill:var(--arc)"/><path d="M20 3v6M20 31v6M3 20h6M31 20h6M8 8l4 4M28 28l4 4M8 32l4-4M28 12l4-4"/>',
    ticket: '<path d="M4 11h32v6a3 3 0 0 0 0 6v6H4v-6a3 3 0 0 0 0-6z" style="fill:var(--arc)"/><path d="M25 12v16" stroke-dasharray="2 3"/>'
  }
};
