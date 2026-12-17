import json, math, sys
import numpy as np
from scipy import stats
from openpyxl import load_workbook
OUT = sys.argv[1]
wb = load_workbook(sys.argv[2], data_only=True); D = wb['Data']
days = [[D.cell(row=r, column=c).value for r in range(10, 20)] for c in range(3, 8)]
def r1(x):
    x = np.asarray(x); m = x.mean(); return float(np.sum((x[:-1]-m)*(x[1:]-m))/np.sum((x-m)**2))
def grubbs(x):
    x = np.asarray(x); n = len(x); G = np.max(np.abs(x-x.mean()))/x.std(ddof=1)
    t = stats.t.ppf(1-0.05/(2*n), n-2); return G, (n-1)/math.sqrt(n)*math.sqrt(t*t/(n-2+t*t))
def find(gen, ok):
    for seed in range(1, 50000):
        v = gen(np.random.default_rng(seed))
        if ok(v): return v
    raise SystemExit('none')
# single run: gauge block, mm, 0.1 um digit
single = find(lambda g: np.round(25.0012 + 0.00018*g.standard_normal(20), 4),
              lambda v: abs(r1(v)) < 0.2 and stats.linregress(range(20), v).pvalue > 0.3 and grubbs(v)[0] < 0.85*grubbs(v)[1] and stats.anderson(v).statistic < 0.4)
# drifting standard resistor, ppm, 30 days
def gdrift(g):
    t = np.arange(1, 31); return np.round(2.0 + 0.045*t + 0.15*g.standard_normal(30), 2)
def drift_ok(v):
    t = np.arange(1, 31); res = v - np.polyval(np.polyfit(t, v, 1), t); n = 30
    sres = math.sqrt(np.sum(res**2)/(n-2)); G = np.max(np.abs(res))/sres
    tc = stats.t.ppf(1-0.05/(2*n), n-2); Gc = (n-1)/math.sqrt(n)*math.sqrt(tc*tc/(n-2+tc*tc))
    return stats.linregress(t, v).pvalue < 1e-6 and abs(r1(res)) < 0.2 and G < 0.8*Gc and stats.anderson(res).statistic < 0.35
drift = find(gdrift, drift_ok)
# correlated logger, degC, AR(1) rho .8
def gar(g):
    e = np.zeros(60); x = 0.0
    for i in range(60):
        x = 0.8*x + math.sqrt(1-0.64)*g.standard_normal(); e[i] = x
    return np.round(20.013 + 0.02*e, 3)
logger = find(gar, lambda v: r1(v) > 0.6 and stats.linregress(range(60), v).pvalue > 0.2)
# outlier, kPa
def gout(g):
    v = 101.32 + 0.05*g.standard_normal(15); v[9] = 101.32 + 0.34; return np.round(v, 2)
outl = find(gout, lambda v: grubbs(v)[0] > 1.15*grubbs(v)[1] and grubbs(np.delete(v, 9))[0] < 0.85*grubbs(np.delete(v, 9))[1])
S = {
 'days': {'name': 'Five days × ten readings (the Excel example)', 'units': 'µV', 'layout': 'cols', 'res': 0.01,
          'text': 'Day 1\tDay 2\tDay 3\tDay 4\tDay 5\n' + '\n'.join('\t'.join(f'{days[c][r]:.2f}' for c in range(5)) for r in range(10)),
          'm': 10, 'd': 1, 'varied': ['days', 'setup'], 'tb': 'excel'},
 'single': {'name': 'One run: a gauge block read 20 times', 'units': 'mm', 'layout': 'cols', 'res': 0.0001,
            'text': '\n'.join(f'{x:.4f}' for x in single), 'm': 20, 'd': 1, 'varied': [], 'tb': 'gauge'},
 'drift': {'name': 'A drifting standard: 30 daily readings', 'units': 'ppm', 'layout': 'time', 'res': 0.01,
           'text': '\n'.join(f'{i+1}\t{x:.2f}' for i, x in enumerate(drift)), 'm': 1, 'd': 1, 'varied': ['days', 'setup', 'temp'], 'tb': 'blank', 'T': 30},
 'logger': {'name': 'A logger that remembers: 60 readings, 1 s apart', 'units': '°C', 'layout': 'cols', 'res': 0.001,
            'text': '\n'.join(f'{x:.3f}' for x in logger), 'm': 60, 'd': 1, 'varied': [], 'tb': 'blank'},
 'outlier': {'name': 'One wild reading: a pressure gauge, 15 readings', 'units': 'kPa', 'layout': 'cols', 'res': 0.01,
             'text': '\n'.join(f'{x:.2f}' for x in outl), 'm': 15, 'd': 1, 'varied': [], 'tb': 'blank'},
}
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('/* Sample data sets for the Auto-Budget. Invented for teaching; the five-day set is the Excel template\'s example. */\nEO.SAMPLES = ' + json.dumps(S, ensure_ascii=False, indent=1) + ';\n')
print('single r1 %.3f  drift p %.2g  logger r1 %.3f  outlier G %.2f/%.2f' % (r1(single), stats.linregress(np.arange(1,31), drift).pvalue, r1(logger), *grubbs(outl)))
