/* RF lab: chapters, story arcs and chapter icons for the kit navigator */
EO.LAB = {
  brand: 'Deep-space RF!',
  short: 'RF!',
  home: '../metrology/',
  homeLabel: 'Back to the metrology menu',
  arcs: {
    start: { n: 'Start here', s: 'Start', c: 'var(--yellow)' },
    lines: { n: 'Waves and lines', s: 'Lines', c: '#5ad1ff' },
    meas: { n: 'Measuring RF', s: 'Measure', c: '#ff5a6e' },
    space: { n: 'Deep space', s: 'Space', c: '#b48cff' },
    bench: { n: 'At the bench', s: 'Bench', c: '#5dffb0' }
  },
  chapters: [
    { id: 'case', t: 'The case', arc: 'start', ic: 'case', z: 'A milliwatt goes missing and a cable changes its mind. Name the culprits.' },
    { id: 'waves', t: 'Waves and decibels', arc: 'start', ic: 'db', z: 'Fly down the power ladder from kilowatts to attowatts and learn to count in dB.' },
    { id: 'lines', t: 'Echoes on the line', arc: 'lines', ic: 'line', z: 'Forward waves, echoes and standing waves. Match the load.' },
    { id: 'smith', t: 'The Smith chart', arc: 'lines', ic: 'smith', z: 'A star map of every possible load. Fly the probe to three stars.' },
    { id: 'power', t: 'RF power', arc: 'meas', ic: 'heat', z: 'Balance a thermistor bridge and size the mismatch monster.' },
    { id: 'vna', t: 'Network analyzer', arc: 'meas', ic: 'vna', z: 'Calibrate with a short, an open and a load, then measure the mystery.' },
    { id: 'noise', t: 'The deep-space link', arc: 'space', ic: 'dish', z: 'Noise, dishes and data rates: hear a probe 150 AU away.' },
    { id: 'bench', t: 'The RF bench', arc: 'bench', ic: 'meter', z: 'A sensor calibration budget and the RF reflex drill.' }
  ],
  icons: {
    case: '<circle cx="17" cy="17" r="10" style="fill:var(--arc)"/><path d="M24.5 24.5 35 35"/>',
    db: '<path d="M6 34V24M14 34V18M22 34V12M30 34V6" stroke-width="5"/><path d="M4 36h32"/>',
    line: '<path d="M3 20c3-8 6-8 9 0s6 8 9 0 6-8 9 0 6 8 7 4"/><path d="M3 30h34" stroke-dasharray="3 3"/>',
    smith: '<circle cx="20" cy="20" r="15" style="fill:var(--arc)"/><circle cx="26" cy="20" r="9"/><path d="M5 20h30"/>',
    heat: '<circle cx="20" cy="22" r="9" style="fill:var(--arc)"/><path d="M14 9c0-4 4-4 4-8M22 9c0-4 4-4 4-8"/>',
    vna: '<rect x="5" y="8" width="30" height="22" rx="3" style="fill:var(--arc)"/><path d="M9 24c4-12 8 4 12-8s6 6 10 2M12 36h16"/>',
    dish: '<path d="M6 10c6 18 22 22 26 20z" style="fill:var(--arc)"/><path d="M19 24 27 34M12 36h20M30 8l5-4M32 14l6-2"/>',
    meter: '<rect x="7" y="4" width="26" height="32" rx="4" style="fill:var(--arc)"/><rect x="11" y="9" width="18" height="8" rx="1" style="fill:#fff"/><circle cx="20" cy="27" r="4"/>'
  }
};
