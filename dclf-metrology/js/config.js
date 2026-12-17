/* DC/LF lab: chapters, story arcs and chapter icons for the kit navigator */
EO.LAB = {
  brand: 'Volts & ohms!',
  short: 'DC!',
  home: '../metrology/',
  homeLabel: 'Back to the metrology menu',
  arcs: {
    start: { n: 'Start here', s: 'Start', c: 'var(--yellow)' },
    dc: { n: 'DC: volts, ohms and gremlins', s: 'DC', c: '#6fe6ff' },
    lf: { n: 'Low frequency', s: 'Low freq', c: '#ff5d8f' },
    bench: { n: 'At the bench', s: 'Bench', c: '#5dff9a' }
  },
  chapters: [
    { id: 'case', t: 'The case', arc: 'start', ic: 'case', z: 'A meter that reads 1.1 Ω and a microvolt that will not sit still. Name the culprits.' },
    { id: 'ohmlaw', t: 'Volts, amps, ohms', arc: 'start', ic: 'bolt', z: 'Ohm\'s law in wires and in pipes. Push hard enough to blow the fuse.' },
    { id: 'volt', t: 'The volt', arc: 'dc', ic: 'zener', z: 'Josephson arrays to Zener boxes: predict the drift, choose the interval.' },
    { id: 'ohm', t: 'The ohm', arc: 'dc', ic: 'ohm', z: 'Two wires or four, and a Wheatstone bridge to null by hand.' },
    { id: 'emf', t: 'Microvolt gremlins', arc: 'dc', ic: 'grem', z: 'Thermal EMFs from warm junctions, and current reversal to cancel them.' },
    { id: 'ac', t: 'AC from DC', arc: 'lf', ic: 'wave', z: 'Trace an AC voltage to DC by matching heat in a thermal converter.' },
    { id: 'noise', t: 'Loading and noise', arc: 'lf', ic: 'hum', z: 'Meter loading, 60 Hz hum and Johnson noise.' },
    { id: 'tesla', t: 'Tesla\'s corner', arc: 'lf', ic: 'coil', z: 'Coils, capacitors and resonance. Tune the coil until it throws lightning.' },
    { id: 'bench', t: 'The bench', arc: 'bench', ic: 'meter', z: 'Meter specs, TUR, a 10 V budget and the reflex drill.' }
  ],
  icons: {
    case: '<circle cx="17" cy="17" r="10" style="fill:var(--arc)"/><path d="M24.5 24.5 35 35"/>',
    bolt: '<path d="M23 3 9 22h10l-3 15 15-21H21z" style="fill:var(--arc)"/>',
    zener: '<rect x="8" y="8" width="24" height="28" rx="4" style="fill:var(--arc)"/><path d="M14 4h12M14 22h12M20 16v12"/>',
    ohm: '<path d="M10 33h6v-4a10 10 0 1 1 8 0v4h6"/>',
    grem: '<path d="M12 12 8 4l9 5M28 12l4-8-9 5" style="fill:var(--arc)"/><ellipse cx="20" cy="23" rx="13" ry="12" style="fill:var(--arc)"/><circle cx="15" cy="21" r="1.5"/><circle cx="25" cy="21" r="1.5"/>',
    wave: '<path d="M3 20c4-12 8-12 12 0s8 12 12 0 8-12 10-6"/><path d="M3 32h34" stroke-dasharray="3 3"/>',
    hum: '<path d="M4 20h4l3-9 4 18 4-18 4 18 4-18 3 9h6"/>',
    coil: '<ellipse cx="20" cy="8" rx="11" ry="4" style="fill:var(--arc)"/><path d="M14 12v22h12V12M14 17h12M14 22h12M14 27h12"/>',
    meter: '<rect x="7" y="4" width="26" height="32" rx="4" style="fill:var(--arc)"/><rect x="11" y="9" width="18" height="8" rx="1" style="fill:#fff"/><circle cx="20" cy="27" r="4"/>'
  }
};
