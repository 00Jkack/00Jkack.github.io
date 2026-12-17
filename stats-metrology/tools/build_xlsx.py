#!/usr/bin/env python3
"""Build the two uncertainty workbooks for the stats-metrology page.

usage: python build_xlsx.py <output dir>
  Uncertainty_Budget_Template.xlsx   practical: paste data, get Type A, add Type B, get U
  Uncertainty_Stackup_Trainer.xlsx   teaching: nine lessons with self-checking answers
"""
import math
import os
import sys

import numpy as np
from scipy import stats
from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.formatting.rule import CellIsRule, DataBarRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import column_index_from_string as CI
from openpyxl.utils import get_column_letter as CL
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation

OUT = sys.argv[1]
ARIAL = 'Arial'


def F(size=10, bold=False, italic=False, color='000000', strike=False):
    return Font(name=ARIAL, size=size, bold=bold, italic=italic, color=color, strike=strike)


def FILL(c):
    return PatternFill('solid', fgColor=c)


NAVY, TEAL, RED = '1F2A44', '0E6E78', 'B3261E'
F_IN, F_CALC, F_LINK, F_HELP = F(color='0000FF'), F(), F(color='008000'), F(color='7F7F7F')
FI, FH, FG, FK, FW = FILL('FFF2CC'), FILL('DDE5F0'), FILL('F2F2F2'), FILL('E2EFDA'), FILL('FFFFFF')
SIDE = Side(style='thin', color='B7B7B7')
BOX = Border(left=SIDE, right=SIDE, top=SIDE, bottom=SIDE)
TOPW = Alignment(wrap_text=True, vertical='top')
MIDW = Alignment(wrap_text=True, vertical='center')
CEN = Alignment(horizontal='center', vertical='center')


def default_font(wb):
    try:
        wb._named_styles['Normal'].font = F()
    except Exception:  # older openpyxl
        pass


def absref(r):
    def one(x):
        col = ''.join(ch for ch in x if ch.isalpha())
        row = ''.join(ch for ch in x if ch.isdigit())
        return '$' + col + '$' + row
    return ':'.join(one(p) for p in r.split(':'))


def nm(wb, name, sheet, ref):
    wb.defined_names[name] = DefinedName(name, attr_text="'" + sheet + "'!" + absref(ref))


def put(ws, ref, v, font=None, fill=None, fmt=None, align=None, box=False):
    c = ws[ref]
    c.value = v
    c.font = font or F()
    if fill is not None:
        c.fill = fill
    if fmt:
        c.number_format = fmt
    if align is not None:
        c.alignment = align
    if box:
        c.border = BOX
    return c


def show_formula(ws, ref, s):
    """Write a formula as visible text (for 'how it is built' columns)."""
    c = put(ws, ref, s, F(size=9, color='595959'))
    c.data_type = 's'
    return c


def band(ws, row, c0, c1, text, fill, font, height=None, align=None):
    ws.merge_cells(c0 + str(row) + ':' + c1 + str(row))
    put(ws, c0 + str(row), text, font, fill, align=align or Alignment(vertical='center', wrap_text=True, indent=1))
    for col in range(CI(c0), CI(c1) + 1):
        ws.cell(row=row, column=col).fill = fill
    if height:
        ws.row_dimensions[row].height = height


def title(ws, last_col, t, sub):
    band(ws, 1, 'A', last_col, t, FILL(NAVY), F(18, True, color='FFFFFF'), 34)
    band(ws, 2, 'A', last_col, sub, FILL(NAVY), F(10, italic=True, color='FFFFFF'), 30)


def section(ws, row, c0, c1, t):
    band(ws, row, c0, c1, t, FILL(TEAL), F(11, True, color='FFFFFF'), 20)


def para(ws, row, c0, c1, text, font=None, chars=110, fill=None):
    ws.merge_cells(c0 + str(row) + ':' + c1 + str(row))
    put(ws, c0 + str(row), text, font or F(), fill, align=TOPW)
    lines = max(1, sum(math.ceil(max(1, len(p)) / chars) for p in text.split('\n')))
    ws.row_dimensions[row].height = 14 * lines + 3


def widths(ws, d):
    for k, v in d.items():
        ws.column_dimensions[k].width = v


def fit_print(ws, landscape=True):
    ws.page_setup.orientation = 'landscape' if landscape else 'portrait'
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0


def inp(ws, ref, v, fmt=None):
    return put(ws, ref, v, F_IN, FI, fmt, box=True)


def calc(ws, ref, v, fmt=None, bold=False):
    return put(ws, ref, v, F(bold=bold), None, fmt, box=True)


def link(ws, ref, v, fmt=None):
    return put(ws, ref, v, F_LINK, None, fmt, box=True)


# =====================================================================
# Example data: the difference between a 10 V reference under test and
# a lab 10 V standard, read with a DMM, 5 days x 10 readings, in uV.
# Invented for teaching. Chosen so the day-to-day effect is real (F test
# significant) and there is no trend, correlation or outlier.
# =====================================================================
def example_data():
    for seed in range(1, 20000):
        rng = np.random.default_rng(seed)
        g = [np.round(1.85 + 0.05 * rng.standard_normal() + 0.08 * rng.standard_normal(10), 2) for _ in range(5)]
        allv = np.concatenate(g)
        N = len(allv)
        _, p = stats.f_oneway(*g)
        lr = stats.linregress(np.arange(1, 6), [x.mean() for x in g])
        x1 = g[0]
        r1 = np.sum((x1[:-1] - x1.mean()) * (x1[1:] - x1.mean())) / np.sum((x1 - x1.mean()) ** 2)
        resid = np.concatenate([x - x.mean() for x in g])
        sw = math.sqrt(sum(((x - x.mean()) ** 2).sum() for x in g) / (N - 5))
        G = np.abs(resid).max() / sw
        tc = stats.t.ppf(1 - 0.05 / (2 * N), N - 2)
        Gc = (N - 1) / math.sqrt(N) * math.sqrt(tc ** 2 / (N - 2 + tc ** 2))
        sk, ku = stats.skew(resid, bias=False), stats.kurtosis(resid, bias=False)
        if p < 0.01 and lr.pvalue > 0.3 and abs(r1) < 0.25 and G < 0.9 * Gc and abs(sk) < 0.4 and abs(ku) < 0.8:
            return g
    raise SystemExit('no seed found')


DISTS = [  # name, divisor formula, divisor text, use, example
    ('Normal 1σ', '=1', '1', 'The number is already a standard uncertainty (one standard deviation).', 'A Type A result s/√n; a certificate that states u.'),
    ('Normal U,k', '=2', 'k (column H)', 'A certificate gives an expanded uncertainty U and its coverage factor k.', 'U = 0.40 µV at k = 2: u = 0.20 µV.'),
    ('Normal 95%', '=NORMSINV(0.975)', '1.960', 'A certificate gives a 95 % interval but no k. Assume normal (GUM 4.3.3).', '±0.020 at 95 %: u = 0.0102.'),
    ('Normal 99%', '=NORMSINV(0.995)', '2.576', 'A 99 % interval with no k.', '±0.030 at 99 %: u = 0.0116.'),
    ('Rectangular', '=SQRT(3)', '√3 = 1.732', 'Only limits ±a are known; any value inside is equally likely.', 'A spec of ±a with no other information; resolution (a = half a digit).'),
    ('Triangular', '=SQRT(6)', '√6 = 2.449', 'Limits ±a, but values near the middle are more likely.', 'The difference of two equal rectangular errors.'),
    ('U-shaped', '=SQRT(2)', '√2 = 1.414', 'Values pile up near the limits ±a.', 'RF mismatch; a temperature that cycles like a sine wave.'),
]

SOURCES = [
    'JCGM 100:2008, Guide to the expression of uncertainty in measurement (GUM): sections 4.2 (Type A), 4.3 (Type B), 5.1 (propagation), annex G (degrees of freedom, coverage factors). bipm.org',
    'B. N. Taylor and C. E. Kuyatt, NIST Technical Note 1297 (1994), guidelines for evaluating and expressing uncertainty. nist.gov',
    'EA-4/02 M:2022, Evaluation of the uncertainty of measurement in calibration (European co-operation for Accreditation).',
    'NIST/SEMATECH e-Handbook of Statistical Methods, chapter 2, Measurement Process Characterization (check standards, repeatability and reproducibility). itl.nist.gov/div898/handbook',
    'ISO 21748:2017, using repeatability, reproducibility and trueness estimates in measurement uncertainty evaluation.',
    'F. E. Grubbs, Procedures for detecting outlying observations in samples, Technometrics 11 (1969) 1-21.',
    'N. F. Zhang, Calculation of the uncertainty of the mean of autocorrelated measurements, Metrologia 43 (2006) S276-S281.',
    'J. Kragten, a universally applicable spreadsheet technique for standard deviations, Analyst 119 (1994) 2161-2165.',
]
PAGE = 'https://00jkack.github.io/stats-metrology/'


# =====================================================================
# WORKBOOK 1: the practical template
# =====================================================================
def build_template(path):
    wb = Workbook()
    default_font(wb)
    ws0 = wb.active
    ws0.title = 'Start Here'
    wsD, wsA, wsB = wb.create_sheet('Data'), wb.create_sheet('Type A'), wb.create_sheet('Budget')
    wsT, wsK, wsC = wb.create_sheet('Distributions'), wb.create_sheet('t-Table'), wb.create_sheet('Calc')
    for ws, col in ((ws0, NAVY), (wsD, 'F2B134'), (wsA, TEAL), (wsB, RED), (wsT, '7F7F7F'), (wsK, '7F7F7F'), (wsC, 'BFBFBF')):
        ws.sheet_properties.tabColor = col
    G = 30          # groups (columns C..AF)
    R0, R1 = 10, 109  # reading rows
    LASTG = CL(2 + G)  # AF
    DATA = 'Data!$C$' + str(R0) + ':$' + LASTG + '$' + str(R1)

    # ---------------- Data ----------------
    title(wsD, 'L', 'DATA: paste your readings here',
          'One column per group (a day, an operator, a setup), readings going down from row 10 with no gaps. One column is fine for a single run.')
    widths(wsD, {'A': 10, 'B': 34})
    for j in range(G):
        wsD.column_dimensions[CL(3 + j)].width = 11
    put(wsD, 'B4', 'Units of the readings', F(bold=True))
    inp(wsD, 'C4', 'µV')
    put(wsD, 'D4', 'Used in the budget and the result statement.', F_HELP)
    put(wsD, 'B5', 'Resolution: one digit step', F(bold=True))
    inp(wsD, 'C5', 0.01, '0.########')
    put(wsD, 'D5', 'The smallest step your display or record can show.', F_HELP)
    put(wsD, 'B7', 'Group label →', F(bold=True))
    put(wsD, 'B8', 'Group time (optional, for drift)', F(bold=True))
    put(wsD, 'A9', 'Reading #', F(bold=True), FH, align=CEN, box=True)
    put(wsD, 'B9', 'Readings go in the yellow block →', F_HELP, FH, box=True)
    g = example_data()
    for j in range(G):
        col = CL(3 + j)
        inp(wsD, col + '7', 'Day ' + str(j + 1) if j < 5 else None)
        inp(wsD, col + '8', j + 1 if j < 5 else None)
        put(wsD, col + '9', 'Group ' + str(j + 1), F(bold=True), FH, align=CEN, box=True)
        for i in range(R1 - R0 + 1):
            v = float(g[j][i]) if (j < 5 and i < 10) else None
            inp(wsD, col + str(R0 + i), v, '0.00')
    for i in range(R1 - R0 + 1):
        put(wsD, 'A' + str(R0 + i), i + 1, F_HELP, FG, align=CEN, box=True)
    wsD.freeze_panes = 'C10'
    wsD['C10'].comment = Comment('Paste here. Example: five days of ten readings each (invented numbers). Delete them and paste yours.', 'Template')

    # ---------------- Type A ----------------
    S = 'Type A'
    title(wsA, 'P', 'TYPE A: everything your data can tell you (automatic)',
          'Only the yellow cells are inputs. Every other number here is computed from the Data sheet.')
    widths(wsA, {'A': 2, 'B': 50, 'C': 16, 'D': 14, 'E': 44, 'F': 2, 'G': 6, 'H': 11, 'I': 9, 'J': 6, 'K': 11, 'L': 11, 'M': 13, 'N': 13, 'O': 9, 'P': 11})

    def row(r, label, ref_formula, name=None, fmt='0.0000', note=None, kind='calc'):
        put(wsA, 'B' + str(r), label)
        if kind == 'calc':
            calc(wsA, 'C' + str(r), ref_formula, fmt)
        elif kind == 'link':
            link(wsA, 'C' + str(r), ref_formula, fmt)
        else:
            inp(wsA, 'C' + str(r), ref_formula, fmt)
        if name:
            nm(wb, name, S, 'C' + str(r))
        if note:
            put(wsA, 'E' + str(r), note, F_HELP, align=Alignment(wrap_text=False))

    def verdict(r, formula, name=None):
        put(wsA, 'B' + str(r), 'Verdict', F(bold=True))
        wsA.merge_cells('C' + str(r) + ':E' + str(r))
        put(wsA, 'C' + str(r), formula, F(bold=True, color='1F2A44'), FK, align=MIDW, box=True)
        wsA.row_dimensions[r].height = 30

    section(wsA, 4, 'B', 'E', 'INPUTS')
    row(5, 'Readings averaged in each reported result (m)', 10, 'm_avg', '0', 'e.g. 10 if the result is the mean of 10 readings', 'in')
    row(6, 'Groups (days) averaged in each reported result (d)', 1, 'd_avg', '0', 'usually 1; see the note in section 8', 'in')
    row(7, 'Time span T the result must hold after the data', 30, 'T_span', '0.###', 'same units as the group times; only used if a trend is found', 'in')
    row(8, 'Significance level α for the checks', 0.05, 'alpha', '0.00', '0.05 is the usual choice', 'in')
    for r, lo in ((5, 1), (6, 1)):
        dv = DataValidation(type='whole', operator='greaterThanOrEqual', formula1=str(lo), showErrorMessage=True,
                            errorTitle='Whole number', error='Enter a whole number of 1 or more.')
        wsA.add_data_validation(dv)
        dv.add('C' + str(r))

    section(wsA, 10, 'B', 'E', '1 · OVERVIEW')
    row(11, 'Total readings N', '=COUNT(' + DATA + ')', 'N_total', '0')
    row(12, 'Groups with data k', '=COUNTIF($J$6:$J$35,">0")', 'k_groups', '0')
    row(13, 'Grand mean of all readings', '=IF(N_total>0,AVERAGE(' + DATA + '),"")', 'grand_mean', '0.0000')
    row(14, 'Standard deviation of all readings as one pile', '=IF(N_total>1,STDEV(' + DATA + '),"")', 's_all', '0.0000', 'mixes within-group and between-group scatter')
    row(15, 'Smallest reading / largest reading', '=IF(N_total>0,MIN(' + DATA + '),"")', None, '0.0000')
    calc(wsA, 'D15', '=IF(N_total>0,MAX(' + DATA + '),"")', '0.0000')
    row(16, 'Units', '=IF(Data!$C$4="","",Data!$C$4)', 'units', '@', None, 'link')
    row(17, 'Resolution (one digit step)', '=IF(ISNUMBER(Data!$C$5),Data!$C$5,"")', 'res', '0.########', None, 'link')

    section(wsA, 19, 'B', 'E', '2 · REPEATABILITY AND DAY-TO-DAY VARIATION (one-way ANOVA)')
    row(20, 'Sum of squares within groups', '=SUM($M$6:$M$35)', 'SS_within', '0.000000')
    row(21, 'Sum of squares between groups', '=SUM($N$6:$N$35)', 'SS_between', '0.000000')
    row(22, 'Degrees of freedom within = N − k', '=N_total-k_groups', 'df_within', '0')
    row(23, 'Degrees of freedom between = k − 1', '=MAX(0,k_groups-1)', 'df_between', '0')
    row(24, 'Mean square within', '=IF(df_within>0,SS_within/df_within,"")', 'MS_within', '0.000000')
    row(25, 'Mean square between', '=IF(df_between>0,SS_between/df_between,"")', 'MS_between', '0.000000')
    row(26, 'F ratio = MS between / MS within', '=IF(AND(df_between>0,ISNUMBER(MS_within)),IF(MS_within>0,MS_between/MS_within,""),"")', 'F_ratio', '0.00')
    row(27, 'p-value of the F test', '=IF(ISNUMBER(F_ratio),FDIST(F_ratio,df_between,df_within),"")', 'p_F', '0.0000')
    verdict(28, '=IF(ISNUMBER(p_F),IF(p_F<alpha,"Groups really differ: there is a day-to-day (between-group) effect, and it is counted below.","No significant difference between groups: the day-to-day term is small, but it is still estimated."),"Only one group, so there is no between-group test. That is fine for a single run.")')
    row(29, 'n₀: effective readings per group', '=IF(df_between>0,(N_total-SUMSQ($J$6:$J$35)/N_total)/df_between,"")', 'n_zero', '0.00', 'equals n when every group has n readings')
    row(30, 'Repeatability s_r = √(MS within)', '=IF(ISNUMBER(MS_within),SQRT(MS_within),IF(N_total>1,s_all,""))', 's_repeat', '0.0000', 'scatter of readings inside a group')
    row(31, 'Between-group s_b = √((MS between − MS within)/n₀)', '=IF(AND(ISNUMBER(MS_between),ISNUMBER(MS_within),ISNUMBER(n_zero)),SQRT(MAX(0,(MS_between-MS_within)/n_zero)),0)', 's_between', '0.0000', 'how far group means wander beyond what s_r explains')
    row(32, 'Reproducibility s_R = √(s_r² + s_b²)', '=IF(ISNUMBER(s_repeat),SQRT(s_repeat^2+s_between^2),"")', 's_reprod', '0.0000', 'the scatter of one reading on a random day')
    row(33, 'Degrees of freedom of s_r', '=IF(df_within>0,df_within,IF(N_total>1,N_total-1,""))', 'nu_repeat', '0')
    row(34, 'Degrees of freedom of s_b (Satterthwaite)', '=IFERROR(IF(AND(s_between>0,ISNUMBER(MS_between)),(MS_between-MS_within)^2/(MS_between^2/df_between+MS_within^2/df_within),""),"")', 'nu_between', '0.0')

    section(wsA, 36, 'B', 'E', '3 · TREND (DRIFT) CHECK')
    row(37, 'Tested on', '=IF(k_groups>1,"group means vs group time (Data row 8)","Group 1 readings vs reading order")', None, '@')
    row(38, 'Points in the trend fit', '=IF(k_groups>1,COUNT($O$6:$O$35),COUNT(Calc!$AH$10:$AH$109))', 'n_trend', '0')
    row(39, 'Slope b (units per time unit, or per reading)', '=IF(n_trend>=3,IFERROR(IF(k_groups>1,SLOPE($P$6:$P$35,$O$6:$O$35),SLOPE(Calc!$AI$10:$AI$109,Calc!$AH$10:$AH$109)),""),"")', 'trend_slope', '0.00000')
    row(40, 'Standard error of the slope', '=IF(n_trend>=3,IFERROR(IF(k_groups>1,STEYX($P$6:$P$35,$O$6:$O$35)/SQRT(DEVSQ($O$6:$O$35)),STEYX(Calc!$AI$10:$AI$109,Calc!$AH$10:$AH$109)/SQRT(DEVSQ(Calc!$AH$10:$AH$109))),""),"")', 'se_slope', '0.00000')
    row(41, 't = b / standard error', '=IF(AND(ISNUMBER(trend_slope),ISNUMBER(se_slope)),IF(se_slope>0,trend_slope/se_slope,""),"")', 't_slope', '0.00')
    row(42, 'p-value of the trend', '=IF(ISNUMBER(t_slope),TDIST(ABS(t_slope),n_trend-2,2),"")', 'p_slope', '0.0000')
    verdict(43, '=IF(ISNUMBER(p_slope),IF(p_slope<alpha,"Significant trend: the process moved while you collected the data. The drift over T is added to the budget.","No significant trend: nothing to add for drift from this data."),"Needs 3 or more points (group times in Data row 8, or 3+ readings in a single run).")')
    row(44, 'Trend half-width over T = |b|·T (0 if no trend)', '=IF(AND(ISNUMBER(p_slope),ISNUMBER(T_span)),IF(p_slope<alpha,ABS(trend_slope)*T_span,0),0)', 'trend_hw', '0.0000')

    section(wsA, 46, 'B', 'E', '4 · AUTOCORRELATION (Group 1, in reading order)')
    row(47, 'Readings in Group 1', '=$J$6', 'n_g1', '0')
    row(48, 'Lag-1 autocorrelation r₁', '=IF(n_g1>=4,IFERROR(SUMPRODUCT(Data!$C$10:INDEX(Data!$C$10:$C$109,n_g1-1)-$K$6,Data!$C$11:INDEX(Data!$C$10:$C$109,n_g1)-$K$6)/DEVSQ(Data!$C$10:$C$109),""),"")', 'r_lag1', '0.000', 'Σ(xᵢ−x̄)(xᵢ₊₁−x̄) / Σ(xᵢ−x̄)²')
    row(49, 'Significance limit 2/√n', '=IF(n_g1>=4,2/SQRT(n_g1),"")', 'r_lim', '0.000')
    verdict(50, '=IF(ISNUMBER(r_lag1),IF(r_lag1>r_lim,"Correlated: neighbouring readings move together, so s/√m is too optimistic. The factor below corrects it.",IF(r_lag1<-r_lim,"Negatively correlated: readings alternate. The template stays cautious and uses a factor of 1.","No significant correlation: the readings behave as independent.")),"Needs 4 or more readings in Group 1.")')
    row(51, 'Variance factor for a mean of m readings (AR(1) model)', '=IF(AND(ISNUMBER(r_lag1),ISNUMBER(r_lim)),IF(AND(r_lag1>r_lim,r_lag1<1),1+2*(r_lag1/(1-r_lag1)-r_lag1*(1-r_lag1^m_avg)/(m_avg*(1-r_lag1)^2)),1),1)', 'infl_m', '0.000', '1 = independent; 3 means the mean is √3 times less certain')
    row(52, 'Effective number of independent readings', '=IF(ISNUMBER(r_lag1),IF(r_lag1>0,n_g1*(1-r_lag1)/(1+r_lag1),n_g1),"")', 'n_eff', '0.0')

    section(wsA, 54, 'B', 'E', '5 · OUTLIER CHECK (Grubbs, deviation from each reading\'s own group mean)')
    row(55, 'Largest |reading − its group mean|', '=IF(N_total>0,MAX(MAX(Calc!$C$10:$AF$109),-MIN(Calc!$C$10:$AF$109)),"")', 'max_dev', '0.0000')
    row(56, 'G = largest deviation / s_r', '=IF(AND(ISNUMBER(max_dev),ISNUMBER(s_repeat)),IF(s_repeat>0,max_dev/s_repeat,""),"")', 'G_stat', '0.000')
    row(57, 'Critical G at α (two-sided)', '=IF(N_total>=3,(N_total-1)/SQRT(N_total)*SQRT(TINV(alpha/N_total,N_total-2)^2/(N_total-2+TINV(alpha/N_total,N_total-2)^2)),"")', 'G_crit', '0.000')
    row(58, 'Outlier flagged?', '=IF(AND(ISNUMBER(G_stat),ISNUMBER(G_crit)),G_stat>G_crit,FALSE)', 'outlier_flag', '@')
    verdict(59, '=IF(ISNUMBER(G_stat),IF(outlier_flag,"Possible outlier, shown in red on the Data sheet. Check the logbook before removing anything.","No outlier flagged."),"Needs 3 or more readings with some scatter.")')

    section(wsA, 61, 'B', 'E', '6 · SHAPE CHECK (are the deviations bell-shaped?)')
    row(62, 'Skewness of the deviations', '=IF(N_total>=3,IFERROR(SKEW(Calc!$C$10:$AF$109),""),"")', 'skew_v', '0.000')
    row(63, 'Limit ±2·√(6/N)', '=IF(N_total>=3,2*SQRT(6/N_total),"")', 'skew_lim', '0.000')
    row(64, 'Excess kurtosis of the deviations', '=IF(N_total>=4,IFERROR(KURT(Calc!$C$10:$AF$109),""),"")', 'kurt_v', '0.000')
    row(65, 'Limit ±2·√(24/N)', '=IF(N_total>=4,2*SQRT(24/N_total),"")', 'kurt_lim', '0.000')
    verdict(66, '=IF(AND(ISNUMBER(skew_v),ISNUMBER(kurt_v)),IF(AND(ABS(skew_v)<=skew_lim,ABS(kurt_v)<=kurt_lim),"Bell-shaped enough: a coverage factor from the t-table is reasonable.","Not bell-shaped: look for an outlier, drift or two populations mixed together before trusting k."),"Needs more readings.")')

    section(wsA, 68, 'B', 'E', '7 · RESOLUTION CHECK')
    row(69, 's_r measured in digit steps', '=IF(AND(ISNUMBER(res),ISNUMBER(s_repeat)),IF(res>0,s_repeat/res,""),"")', 'res_ratio', '0.0')
    verdict(70, '=IF(ISNUMBER(res_ratio),IF(s_repeat=0,"The readings never changed: your scatter cannot see below one digit. Count the resolution row in the budget.",IF(res_ratio<1,"Scatter is smaller than one digit: count the resolution row in the budget.","Scatter spans several digits: resolution already shows up in it. Counting the resolution row anyway is the cautious choice.")),"Enter the resolution on the Data sheet (cell C5).")')

    section(wsA, 72, 'B', 'E', '8 · TYPE A LINES FOR THE BUDGET (the Budget sheet pulls these)')
    for c, t in zip('BCDE', ('Component', 'Standard uncertainty', 'Degrees of freedom', 'How it is computed')):
        put(wsA, c + '73', t, F(bold=True), FH, box=True)
    put(wsA, 'B74', 'Repeatability of the reported result')
    calc(wsA, 'C74', '=IF(ISNUMBER(s_repeat),s_repeat*SQRT(infl_m/(m_avg*d_avg)),"")', '0.0000', True)
    calc(wsA, 'D74', '=nu_repeat', '0')
    put(wsA, 'E74', 's_r × √(factor / (m·d))', F_HELP)
    put(wsA, 'B75', 'Day-to-day (between groups)')
    calc(wsA, 'C75', '=IF(k_groups>1,s_between/SQRT(d_avg),0)', '0.0000', True)
    calc(wsA, 'D75', '=IF(ISNUMBER(nu_between),nu_between,"")', '0.0')
    put(wsA, 'E75', 's_b / √d', F_HELP)
    put(wsA, 'B76', 'Everything the data saw, combined', F(bold=True))
    calc(wsA, 'C76', '=IF(ISNUMBER(C74),SQRT(C74^2+C75^2),"")', '0.0000', True)
    calc(wsA, 'D76', '=IFERROR(IF(C76>0,C76^4/(C74^4/D74+IF(AND(C75>0,ISNUMBER(D75)),C75^4/D75,0)),""),"")', '0.0')
    put(wsA, 'E76', 'root-sum-square; Welch–Satterthwaite degrees of freedom', F_HELP)
    nm(wb, 'u_rep', S, 'C74')
    nm(wb, 'nu_rep', S, 'D74')
    nm(wb, 'u_btw', S, 'C75')
    nm(wb, 'nu_btw', S, 'D75')
    para(wsA, 78, 'B', 'E', 'Choosing m and d. Using this data to describe your process, then calibrating with the mean of m readings on one day: m = readings per calibration, d = 1. '
         'Reporting the grand mean of this whole data set as the result: m = readings per group, d = number of groups. With balanced data, u² then equals MS between / N.', F_HELP, 95)

    # group table
    band(wsA, 4, 'G', 'P', 'GROUP TABLE (automatic)', FILL(TEAL), F(11, True, color='FFFFFF'), 20)
    for c, t in zip('GHIJKLMNOP', ('#', 'Label', 'Time', 'n', 'Mean', 'Std dev', 'SS within (n−1)s²', 'SS between n(x̄ⱼ−x̄)²', 'x for trend', 'y for trend')):
        put(wsA, c + '5', t, F(bold=True, size=9), FH, align=Alignment(wrap_text=True, horizontal='center'), box=True)
    wsA.row_dimensions[5].height = 30
    for j in range(G):
        r = 6 + j
        col = CL(3 + j)
        rng = 'Data!' + col + '$10:' + col + '$109'
        put(wsA, 'G' + str(r), j + 1, F_HELP, align=CEN, box=True)
        link(wsA, 'H' + str(r), '=IF(Data!' + col + '$7="","",Data!' + col + '$7)', '@')
        link(wsA, 'I' + str(r), '=IF(ISNUMBER(Data!' + col + '$8),Data!' + col + '$8,"")', 'General')
        calc(wsA, 'J' + str(r), '=COUNT(' + rng + ')', '0')
        calc(wsA, 'K' + str(r), '=IF(J' + str(r) + '>0,AVERAGE(' + rng + '),"")', '0.0000')
        calc(wsA, 'L' + str(r), '=IF(J' + str(r) + '>1,STDEV(' + rng + '),"")', '0.0000')
        calc(wsA, 'M' + str(r), '=IF(J' + str(r) + '>1,DEVSQ(' + rng + '),0)', '0.000000')
        calc(wsA, 'N' + str(r), '=IF(J' + str(r) + '>0,J' + str(r) + '*(K' + str(r) + '-grand_mean)^2,0)', '0.000000')
        calc(wsA, 'O' + str(r), '=IF(AND(J' + str(r) + '>0,ISNUMBER(I' + str(r) + ')),I' + str(r) + ',"")', 'General')
        calc(wsA, 'P' + str(r), '=IF(AND(J' + str(r) + '>0,ISNUMBER(I' + str(r) + ')),K' + str(r) + ',"")', '0.0000')
    nm(wb, 'group_means', S, 'K6:K35')
    wsA.freeze_panes = 'A4'

    # ---------------- Calc (helper) ----------------
    title(wsC, 'L', 'CALC: helper grids (do not edit)', 'Deviation of every reading from its own group mean, and the single-run trend helpers.')
    put(wsC, 'B9', 'Deviation from group mean →', F(bold=True), FH, box=True)
    for j in range(G):
        col = CL(3 + j)
        put(wsC, col + '9', 'Group ' + str(j + 1), F(bold=True, size=9), FH, align=CEN, box=True)
        wsC.column_dimensions[col].width = 10
        for r in range(R0, R1 + 1):
            put(wsC, col + str(r), '=IF(ISNUMBER(Data!' + col + str(r) + '),Data!' + col + str(r) + "-'Type A'!$K$" + str(6 + j) + ',"")', F_HELP, FG, '0.0000')
    put(wsC, 'AH9', 'Run order x', F(bold=True, size=9), FH, align=CEN, box=True)
    put(wsC, 'AI9', 'Group 1 y', F(bold=True, size=9), FH, align=CEN, box=True)
    for r in range(R0, R1 + 1):
        put(wsC, 'AH' + str(r), '=IF(ISNUMBER(Data!$C' + str(r) + '),' + str(r - R0 + 1) + ',"")', F_HELP, FG, '0')
        put(wsC, 'AI' + str(r), '=IF(ISNUMBER(Data!$C' + str(r) + '),Data!$C' + str(r) + ',"")', F_HELP, FG, '0.0000')
    widths(wsC, {'A': 2, 'B': 28, 'AH': 11, 'AI': 11})

    # outlier highlight on the Data sheet
    wsD.conditional_formatting.add('C10:' + LASTG + '109', FormulaRule(
        formula=['AND(ISNUMBER(C10),outlier_flag,ABS(C10-INDEX(group_means,COLUMN()-2))>=max_dev*(1-1E-9))'],
        fill=FILL('F4B6B6'), font=F(bold=True, color='9C0006')))

    # ---------------- Distributions ----------------
    title(wsT, 'G', 'DISTRIBUTIONS AND DIVISORS', 'How a stated number becomes a standard uncertainty: u = value ÷ divisor. The Budget sheet looks up the divisor here.')
    widths(wsT, {'A': 2, 'B': 16, 'C': 10, 'D': 16, 'E': 58, 'F': 52, 'G': 2})
    for c, t in zip('BCDEF', ('Distribution', 'Divisor', 'Written as', 'Use it when', 'Example')):
        put(wsT, c + '5', t, F(bold=True), FH, box=True)
    for i, (n, f, txt, use, ex) in enumerate(DISTS):
        r = 6 + i
        put(wsT, 'B' + str(r), n, F(bold=True), box=True)
        calc(wsT, 'C' + str(r), f, '0.0000')
        put(wsT, 'D' + str(r), txt, box=True)
        put(wsT, 'E' + str(r), use, align=TOPW, box=True)
        put(wsT, 'F' + str(r), ex, align=TOPW, box=True)
        wsT.row_dimensions[r].height = 28
    wsT['C7'].comment = Comment('Placeholder. For "Normal U,k" the Budget sheet divides by the k you type in its column H.', 'Template')
    nm(wb, 'dist_list', 'Distributions', 'B6:B12')
    nm(wb, 'div_list', 'Distributions', 'C6:C12')
    section(wsT, 14, 'B', 'F', 'WHERE THE DIVISORS COME FROM (variance of each shape with half-width a)')
    der = [('Rectangular', 'σ² = ∫ x² · 1/(2a) dx from −a to a = a²/3', 'so σ = a/√3'),
           ('Triangular', 'σ² = 2∫ x² (a−x)/a² dx from 0 to a = a²/6', 'so σ = a/√6'),
           ('U-shaped (arcsine)', 'x = a·sin θ with θ uniform: σ² = a²·mean(sin²θ) = a²/2', 'so σ = a/√2'),
           ('Normal', 'the certificate already tells you σ: U = k·σ', 'so σ = U/k')]
    for i, (a, b, c) in enumerate(der):
        r = 15 + i
        put(wsT, 'B' + str(r), a, F(bold=True), box=True)
        wsT.merge_cells('C' + str(r) + ':E' + str(r))
        put(wsT, 'C' + str(r), b, box=True)
        put(wsT, 'F' + str(r), c, box=True)

    # ---------------- t-Table ----------------
    title(wsK, 'I', 'COVERAGE FACTOR k FROM THE t-DISTRIBUTION', 'k = t-value for the coverage probability p and ν degrees of freedom. The Budget sheet uses TINV with ν truncated to a whole number (GUM G.4.1).')
    widths(wsK, {'A': 2, 'B': 10, 'C': 11, 'D': 11, 'E': 11, 'F': 11, 'G': 11, 'H': 11, 'I': 2})
    ps = [0.6827, 0.90, 0.95, 0.9545, 0.99, 0.9973]
    put(wsK, 'B4', 'p →', F(bold=True), FH, box=True)
    put(wsK, 'B5', 'ν ↓', F(bold=True), FH, box=True)
    for i, p in enumerate(ps):
        put(wsK, CL(3 + i) + '4', p, F(bold=True), FH, '0.00%', CEN, True)
        put(wsK, CL(3 + i) + '5', ('≈ 1σ', '90 %', '95 %', '≈ 2σ', '99 %', '≈ 3σ')[i], F(bold=True, size=9), FH, align=CEN, box=True)
    nus = list(range(1, 31)) + [35, 40, 45, 50, 60, 70, 80, 100, 200, 'inf']
    for j, nu in enumerate(nus):
        r = 6 + j
        put(wsK, 'B' + str(r), '∞' if nu == 'inf' else nu, F(bold=True), FG, align=CEN, box=True)
        for i in range(len(ps)):
            c = CL(3 + i)
            f = ('=NORMSINV(1-(1-' + c + '$4)/2)') if nu == 'inf' else ('=TINV(1-' + c + '$4,$B' + str(r) + ')')
            calc(wsK, c + str(r), f, '0.000')
    wsK.conditional_formatting.add('F6:F' + str(5 + len(nus)), FormulaRule(formula=['TRUE'], fill=FILL('FCE4D6')))
    wsK.freeze_panes = 'C6'

    # ---------------- Budget ----------------
    S = 'Budget'
    title(wsB, 'Q', 'UNCERTAINTY BUDGET',
          'Rows from your data first, then every Type B effect your data could not see. Mark "Already in data?" = Yes to leave a row out without deleting it.')
    widths(wsB, {'A': 2, 'B': 4, 'C': 46, 'D': 12, 'E': 10, 'F': 11, 'G': 14, 'H': 7, 'I': 11, 'J': 9, 'K': 48, 'L': 9, 'M': 12, 'N': 12, 'O': 13, 'P': 10, 'Q': 13})
    hdr = [('C', 'What is measured'), ('C', 'Result value y'), ('C', 'Units'), ('C', 'Coverage probability p'), ('C', 'Tolerance ± (optional, for TUR)')]
    for i, (c, t) in enumerate(hdr):
        put(wsB, 'C' + str(4 + i), t, F(bold=True))
    wsB.merge_cells('D4:K4')
    inp(wsB, 'D4', 'Example: 10 V reference under test minus the lab 10 V standard, read with a DMM (invented numbers)')
    link(wsB, 'D5', '=grand_mean', '0.0000')
    wsB.merge_cells('E5:K5')
    put(wsB, 'E5', 'Pulled from the Type A sheet (grand mean). Type over it if your result comes from somewhere else.', F_HELP)
    link(wsB, 'D6', '=units', '@')
    inp(wsB, 'D7', 0.9545, '0.00%')
    inp(wsB, 'D8', 2.0, '0.000')
    put(wsB, 'E7', '95.45 % is the usual "k = 2" level for a normal distribution.', F_HELP)
    put(wsB, 'E8', 'The ± tolerance of the unit under test, in the same units. Leave blank to skip the TUR.', F_HELP)
    nm(wb, 'y_val', S, 'D5')
    nm(wb, 'units_b', S, 'D6')
    nm(wb, 'p_cov', S, 'D7')
    nm(wb, 'tol', S, 'D8')

    heads = [('B', '#'), ('C', 'Source of uncertainty'), ('D', 'Type'), ('E', 'Already in data?'), ('F', 'Value as stated'), ('G', 'Distribution'),
             ('H', 'k (cert)'), ('I', 'Sensitivity c'), ('J', 'ν (blank = ∞)'), ('K', 'Notes and evidence'), ('L', 'Divisor'),
             ('M', 'Standard uncertainty u'), ('N', 'Contribution |c·u|'), ('O', '(c·u)²'), ('P', '% of variance'), ('Q', '(c·u)⁴ / ν')]
    for c, t in heads:
        put(wsB, c + '10', t, F(bold=True, color='FFFFFF'), FILL(NAVY), align=Alignment(wrap_text=True, horizontal='center', vertical='center'), box=True)
    wsB.row_dimensions[10].height = 32
    tips = {'E10': 'Yes = this effect already shows up in your data (for example, the operator changed every day and you have several days). The row is kept for the record but left out of the sum, so it is not counted twice.',
            'F10': 'Type the number as the source gives it: a ± half-width, an expanded U, or a standard uncertainty. The Distribution column says which.',
            'G10': 'Pick from the list. Divisors live on the Distributions sheet.',
            'H10': 'Only for "Normal U,k": the coverage factor printed on the certificate.',
            'I10': 'How much the result changes per unit of this input (∂y/∂x). Blank means 1.',
            'J10': 'Degrees of freedom. Type A: from the data. Type B: blank (infinite) unless you doubt the number; ν ≈ ½·(relative doubt)⁻², so 25 % doubt gives 8.',
            'L10': 'Looked up from the Distributions sheet; for "Normal U,k" it is your k.'}
    for ref, t in tips.items():
        wsB[ref].comment = Comment(t, 'Template', width=300, height=140)

    first, last = 11, 35
    examples = [
        ('Repeatability of the result (from data)', 'A', 'No', '=u_rep', 'Normal 1σ', None, 1, '=nu_rep', 'Type A sheet, section 8: s_r × √(factor/(m·d))', 'link'),
        ('Day-to-day variation (from data)', 'A', 'No', '=u_btw', 'Normal 1σ', None, 1, '=nu_btw', 'Type A sheet, section 8: one-way ANOVA', 'link'),
        ('Trend over the time span T (from data)', 'B', 'No', '=trend_hw', 'Rectangular', None, 1, None, 'Non-zero only if the trend test is significant and T > 0', 'link'),
        ('Lab standard: calibration certificate', 'B', 'No', 0.40, 'Normal U,k', 2, 1, None, 'Illustrative: U = 0.40 µV at k = 2 on the certificate', 'in'),
        ('Lab standard: drift since its calibration', 'B', 'No', 0.30, 'Rectangular', None, 1, None, 'Illustrative: ± limit predicted from its history', 'in'),
        ('Lab standard: temperature coefficient', 'B', 'No', 0.10, 'Rectangular', None, 1, None, 'Illustrative: tempco × the room\'s ± temperature range', 'in'),
        ('Resolution of the readings (half a digit)', 'B', 'No', '=IF(ISNUMBER(res),res/2,"")', 'Rectangular', None, 1, None, 'Half of one digit step (GUM F.2.2.1)', 'link'),
        ('Thermal EMFs in the connections', 'B', 'No', 0.10, 'Rectangular', None, 1, None, 'Illustrative: ± limit for copper-to-copper leads', 'in'),
        ('Operator and setup (re-connected every day)', 'B', 'Yes', 0.15, 'Rectangular', None, 1, None, 'Already in the day-to-day scatter: five days, fresh setup each day', 'in'),
        ('DMM gain error on the small difference', 'B', 'No', 0.01, 'Rectangular', None, 1, None, 'Illustrative: 0.5 % of a 2 µV difference', 'in'),
    ]
    for i in range(last - first + 1):
        r = first + i
        R = str(r)
        put(wsB, 'B' + R, i + 1, F_HELP, align=CEN, box=True)
        ex = examples[i] if i < len(examples) else (None,) * 9 + ('in',)
        src, typ, emb, val, dist, k, c, nu, note, kind = ex
        inp(wsB, 'C' + R, src)
        inp(wsB, 'D' + R, typ)
        inp(wsB, 'E' + R, emb)
        (link if kind == 'link' and isinstance(val, str) else inp)(wsB, 'F' + R, val, '0.0000')
        inp(wsB, 'G' + R, dist)
        inp(wsB, 'H' + R, k, '0.00')
        inp(wsB, 'I' + R, c, 'General')
        (link if isinstance(nu, str) else inp)(wsB, 'J' + R, nu, '0.0')
        inp(wsB, 'K' + R, note)
        calc(wsB, 'L' + R, '=IF(OR(F' + R + '="",G' + R + '=""),"",IFERROR(IF(G' + R + '="Normal U,k",IF(ISNUMBER(H' + R + '),H' + R + ',""),INDEX(div_list,MATCH(G' + R + ',dist_list,0))),""))', '0.000')
        calc(wsB, 'M' + R, '=IF(AND(ISNUMBER(F' + R + '),ISNUMBER(L' + R + ')),IF(L' + R + '>0,ABS(F' + R + ')/L' + R + ',""),"")', '0.0000')
        calc(wsB, 'N' + R, '=IF(ISNUMBER(M' + R + '),IF(E' + R + '="Yes",0,ABS(IF(ISNUMBER(I' + R + '),I' + R + ',1)*M' + R + ')),"")', '0.0000')
        calc(wsB, 'O' + R, '=IF(ISNUMBER(N' + R + '),N' + R + '^2,"")', '0.000000')
        calc(wsB, 'P' + R, '=IF(AND(ISNUMBER(O' + R + '),sum_sq>0),O' + R + '/sum_sq,"")', '0.0%')
        calc(wsB, 'Q' + R, '=IF(AND(ISNUMBER(O' + R + '),ISNUMBER(J' + R + ')),IF(J' + R + '>0,O' + R + '^2/J' + R + ',""),"")', '0.00E+00')
    rng = lambda c: c + str(first) + ':' + c + str(last)
    for ref, lst in ((rng('D'), '"A,B"'), (rng('E'), '"Yes,No"'), (rng('G'), 'dist_list')):
        dv = DataValidation(type='list', formula1=lst, allow_blank=True)
        wsB.add_data_validation(dv)
        dv.add(ref)
    wsB.conditional_formatting.add('C' + str(first) + ':Q' + str(last), FormulaRule(formula=['$E' + str(first) + '="Yes"'], font=F(strike=True, color='8C8C8C'), fill=FILL('EDEDED')))
    wsB.conditional_formatting.add('C' + str(first) + ':Q' + str(last), FormulaRule(formula=['AND(ISNUMBER($O' + str(first) + '),$O' + str(first) + '>0,$O' + str(first) + '=MAX($O$' + str(first) + ':$O$' + str(last) + '))'], fill=FILL('FCE4D6')))
    wsB.conditional_formatting.add(rng('P'), DataBarRule(start_type='num', start_value=0, end_type='num', end_value=1, color='B3261E'))

    totals = [
        (37, 'Σ (c·u)²', '=SUM(O11:O35)', 'sum_sq', '0.000000', 'variances add for independent effects'),
        (38, 'Combined standard uncertainty u_c', '=SQRT(sum_sq)', 'u_c', '0.0000', 'u_c = √Σ(c·u)²  (GUM eq. 10)'),
        (39, 'Σ (c·u)⁴ / ν', '=SUM(Q11:Q35)', 'sum_q', '0.00E+00', 'rows with blank ν count as infinite and add nothing here'),
        (40, 'Effective degrees of freedom ν_eff', '=IF(sum_q>0,u_c^4/sum_q,"∞")', 'nu_eff', '0.0', 'Welch–Satterthwaite (GUM G.4.1)'),
        (41, 'Coverage factor k', '=IF(ISNUMBER(nu_eff),IF(nu_eff>=1,TINV(1-p_cov,nu_eff),""),NORMSINV(1-(1-p_cov)/2))', 'k_cov', '0.00', 't-distribution at p, ν_eff truncated to a whole number'),
        (42, 'Expanded uncertainty U = k·u_c', '=IF(ISNUMBER(k_cov),k_cov*u_c,"")', 'U_exp', '0.0000', ''),
        (43, 'Decimal places for two significant digits', '=IF(ISNUMBER(U_exp),IF(U_exp>0,1-INT(LOG10(U_exp)),""),"")', 'n_dec', '0', ''),
        (44, 'U rounded up to two significant digits', '=IF(ISNUMBER(n_dec),ROUNDUP(U_exp,n_dec),"")', 'U_round', 'General', 'rounding up keeps the claim honest (GUM 7.2.6)'),
        (45, 'Result rounded to the same decimal place', '=IF(AND(ISNUMBER(n_dec),ISNUMBER(y_val)),ROUND(y_val,n_dec),"")', 'y_round', 'General', ''),
    ]
    section(wsB, 36, 'C', 'Q', 'RESULT')
    for r, lab, f, name, fmt, note in totals:
        put(wsB, 'C' + str(r), lab, F(bold=True))
        calc(wsB, 'D' + str(r), f, fmt, True)
        nm(wb, name, S, 'D' + str(r))
        if note:
            put(wsB, 'E' + str(r), note, F_HELP)
    put(wsB, 'C47', 'Result statement', F(bold=True))
    wsB.merge_cells('D47:Q47')
    put(wsB, 'D47', '=IFERROR(IF(ISNUMBER(U_round),"y = "&FIXED(y_round,n_dec,TRUE)&" ± "&FIXED(U_round,n_dec,TRUE)&" "&units_b&"   (k = "&FIXED(k_cov,2)&", coverage probability about "&TEXT(p_cov,"0%")&", ν_eff "&IF(ISNUMBER(nu_eff),"= "&FIXED(nu_eff,0),"= ∞")&")",""),"")',
        F(12, True, color='1F2A44'), FK, align=MIDW, box=True)
    wsB.row_dimensions[47].height = 24
    put(wsB, 'C48', 'Largest contributor', F(bold=True))
    wsB.merge_cells('D48:Q48')
    calc(wsB, 'D48', '=IFERROR(INDEX($C$11:$C$35,MATCH(MAX($O$11:$O$35),$O$11:$O$35,0))&"  ("&TEXT(MAX($P$11:$P$35),"0%")&" of the variance)","")', '@')
    put(wsB, 'C49', 'Rows left out', F(bold=True))
    wsB.merge_cells('D49:Q49')
    calc(wsB, 'D49', '=COUNTIF($E$11:$E$35,"Yes")&" row(s) marked Already in data? = Yes, kept for the record and not counted"', '@')
    put(wsB, 'C50', 'Test uncertainty ratio TUR = tolerance / U', F(bold=True))
    calc(wsB, 'D50', '=IF(AND(ISNUMBER(tol),ISNUMBER(U_exp)),IF(U_exp>0,tol/U_exp,""),"")', '0.0" : 1"', True)
    put(wsB, 'E50', '4 : 1 or better is the classic target; below that, use guard bands.', F_HELP)
    wsB.freeze_panes = 'D11'
    wsB.page_setup.orientation = 'landscape'
    wsB.page_setup.fitToWidth = 1
    wsB.sheet_properties.pageSetUpPr.fitToPage = True

    # ---------------- Start Here ----------------
    ws = ws0
    title(ws, 'J', 'UNCERTAINTY BUDGET TEMPLATE',
          'Paste your readings, let the Type A sheet squeeze everything it can out of them, then add only the Type B effects your data could not see.')
    widths(ws, {'A': 2, 'B': 4, 'C': 24, 'D': 14, 'E': 14, 'F': 14, 'G': 14, 'H': 14, 'I': 14, 'J': 14})
    r = 4
    section(ws, r, 'B', 'J', 'HOW TO USE IT')
    steps = [
        'Data sheet: paste readings starting at cell C10, one column per group (a day, an operator or a setup), no gaps. A single column is fine for one run. Put the units in C4 and the display resolution in C5.',
        'Optional: give each group a time in row 8 (day number or date) so the template can test for drift.',
        'Type A sheet: set m (readings averaged in each reported result) and d (groups averaged). The rest is automatic: repeatability, day-to-day variation (one-way ANOVA), a drift test, autocorrelation, an outlier check, a shape check and a resolution check, each with a plain-English verdict.',
        'Budget sheet: the first rows pull the Type A results. Below them, list every Type B effect with its value as stated, its distribution and, for certificates, k. Set "Already in data?" to Yes for any effect your data already captured, so it is not counted twice.',
        'Read the result: combined standard uncertainty, effective degrees of freedom, k from the t-table, expanded uncertainty rounded to two significant digits, the largest contributor, the TUR and a statement ready to paste into a report.',
    ]
    for i, s in enumerate(steps):
        r += 1
        put(ws, 'B' + str(r), i + 1, F(14, True, color=RED), align=Alignment(horizontal='center', vertical='top'))
        para(ws, r, 'C', 'J', s, chars=105)
    r += 2
    section(ws, r, 'B', 'J', 'THE ONE IDEA BEHIND THIS TEMPLATE')
    r += 1
    para(ws, r, 'C', 'J', 'Every effect that changed while you collected your data is already inside its scatter. Repeat readings capture noise. Readings on different days capture day-to-day changes. '
         'Several operators capture operator effects. Effects that stayed fixed (the reference standard\'s calibration error, a constant offset, a temperature you never left) are invisible to the scatter. '
         'Those, and only those, are the Type B rows you add by hand.', F(10, True, color='1F2A44'), 105, FK)
    r += 2
    section(ws, r, 'B', 'J', 'COLOUR KEY')
    keys = [(F_IN, FI, 'Yellow cell, blue text', 'Your inputs. Type or paste here.'),
            (F_CALC, None, 'Black text', 'Formulas. Leave them alone unless you mean to replace them.'),
            (F_LINK, None, 'Green text', 'Pulled from another sheet.'),
            (F_HELP, FG, 'Gray', 'Helper numbers and notes.')]
    for fnt, fl, a, b in keys:
        r += 1
        put(ws, 'C' + str(r), a, fnt, fl, box=True)
        ws.merge_cells('D' + str(r) + ':J' + str(r))
        put(ws, 'D' + str(r), b)
    r += 2
    section(ws, r, 'B', 'J', 'THE MATH IN ONE PLACE')
    maths = ['Mean x̄ = Σxᵢ / n        Standard deviation s = √( Σ(xᵢ − x̄)² / (n − 1) )        Standard deviation of the mean = s / √n',
             'One-way ANOVA: s_r² = MS within,   s_b² = (MS between − MS within) / n₀,   n₀ = (N − Σnⱼ²/N) / (k − 1)',
             'Standard uncertainty u = value ÷ divisor: normal 1σ → 1, certificate U at k → k, rectangular → √3, triangular → √6, U-shaped → √2',
             'Combined: u_c = √Σ(cᵢ·uᵢ)²   for independent inputs, with cᵢ = ∂y/∂xᵢ',
             'Welch–Satterthwaite: ν_eff = u_c⁴ / Σ( (cᵢuᵢ)⁴ / νᵢ )        k = t_p(ν_eff)        U = k·u_c']
    for s in maths:
        r += 1
        para(ws, r, 'C', 'J', s, F(10, color='1F2A44'), 115, FG)
    r += 2
    section(ws, r, 'B', 'J', 'ABOUT THE EXAMPLE')
    r += 1
    para(ws, r, 'C', 'J', 'The workbook ships with an invented example: the difference between a 10 V reference under test and a lab 10 V standard, read with a DMM, ten readings a day for five days, in microvolts. '
         'Its Type B values are illustrative, not any instrument\'s or lab\'s figures. Replace everything yellow with your own numbers. The companion Uncertainty Stackup Trainer workbook teaches each step, and the interactive page is at ' + PAGE + '.', chars=105)
    r += 2
    section(ws, r, 'B', 'J', 'SOURCES')
    for s in SOURCES:
        r += 1
        para(ws, r, 'C', 'J', s, F(9), 115)
    for w in (ws0, wsA, wsT, wsK):
        fit_print(w)
    wb.active = 0
    wb.save(path)


# =====================================================================
# WORKBOOK 2: the trainer
# =====================================================================
CHECK_TOTAL = {}


def build_trainer(path):
    wb = Workbook()
    default_font(wb)
    ws0 = wb.active
    ws0.title = 'Start Here'
    names = ['L1 Spread', 'L2 Type A', 'L3 Type B', 'L4 Sensitivity', 'L5 Combine', 'L6 DoF and k', 'L7 Report', 'L8 Full budget', 'L9 In the data']
    sh = {n: wb.create_sheet(n) for n in names}
    key = wb.create_sheet('Key')
    key.sheet_properties.tabColor = '7F7F7F'
    for i, n in enumerate(names):
        sh[n].sheet_properties.tabColor = ('1F2A44', '0E6E78', 'B3261E', 'F2B134')[i % 4]
    title(key, 'F', 'ANSWER KEY (try first, peek second)', 'Every check on the lesson sheets compares your answer with the expected value on this sheet. The formulas here are one way to get there.')
    widths(key, {'A': 2, 'B': 16, 'C': 52, 'D': 18, 'E': 60, 'F': 2})
    for c, t in zip('BCDE', ('Lesson', 'Item', 'Expected', 'One way to compute it')):
        put(key, c + '4', t, F(bold=True), FH, box=True)
    krow = [5]

    def K(lesson, item, formula, how, fmt='0.000000'):
        r = krow[0]
        krow[0] += 1
        put(key, 'B' + str(r), lesson, box=True)
        put(key, 'C' + str(r), item, box=True)
        calc(key, 'D' + str(r), formula, fmt)
        show_formula(key, 'E' + str(r), how)
        return 'Key!$D$' + str(r)

    def chk(ws, ans, out, keyref, tol=0.005, kind='num', abs_tol=1e-12):
        if kind == 'num':
            f = '=IF(' + ans + '="","",IF(ISNUMBER(' + ans + '),IF(ABS(' + ans + '-' + keyref + ')<=MAX(' + repr(abs_tol) + ',ABS(' + keyref + ')*' + repr(tol) + '),"✓","✗"),"✗"))'
        else:
            f = '=IF(' + ans + '="","",IF(UPPER(TRIM(' + ans + '))=UPPER(' + keyref + '),"✓","✗"))'
        put(ws, out, f, F(14, True), align=CEN, box=True)

    def style_checks(ws, ref):
        ws.conditional_formatting.add(ref, CellIsRule(operator='equal', formula=['"✓"'], fill=FILL('C6EFCE'), font=F(14, True, color='006100')))
        ws.conditional_formatting.add(ref, CellIsRule(operator='equal', formula=['"✗"'], fill=FILL('FFC7CE'), font=F(14, True, color='9C0006')))

    def lesson_head(ws, num, t, goal, idea, formulas, last='H'):
        title(ws, last, 'LESSON ' + str(num) + ' · ' + t, goal)
        r = 4
        section(ws, r, 'B', last, 'THE IDEA')
        for s in idea:
            r += 1
            para(ws, r, 'B', last, s, chars=120)
        for s in formulas:
            r += 1
            para(ws, r, 'B', last, s, F(11, True, color='1F2A44'), 120, FK)
        return r + 2

    def tally(ws, r, rng, n, last='H'):
        put(ws, 'B' + str(r), 'Checks passed on this sheet', F(bold=True))
        calc(ws, 'D' + str(r), '=COUNTIF(' + rng + ',"✓")&" of ' + str(n) + '"', '@', True)
        CHECK_TOTAL[ws.title] = (rng, n)

    def task_head(ws, r, cols=('B', 'D', 'E', 'F'), heads=('Your turn', 'Your answer', 'Check', 'Hint')):
        for c, t in zip(cols, heads):
            put(ws, c + str(r), t, F(bold=True, color='FFFFFF'), FILL(NAVY), box=True)

    # ---------------- L1 ----------------
    ws = sh['L1 Spread']
    widths(ws, {'A': 2, 'B': 46, 'C': 14, 'D': 16, 'E': 14, 'F': 58, 'G': 2, 'H': 2})
    r = lesson_head(ws, 1, 'MEAN AND SPREAD', 'Build a standard deviation by hand, one column at a time, then check it against Excel\'s own.',
                    ['Repeat a measurement and the readings disagree a little. The mean is your best single answer. The standard deviation s says how far a typical reading strays from it.',
                     'Why divide by n − 1 and not n? The mean was computed from the same readings, so the deviations always add up to zero: only n − 1 of them are free. Dividing by n would make s too small on average.'],
                    ['x̄ = Σxᵢ / n            s² = Σ(xᵢ − x̄)² / (n − 1)            s = √s²'])
    section(ws, r, 'B', 'H', 'WORKED EXAMPLE: a gauge block measured 8 times (mm). Click any black cell to see its formula.')
    r += 1
    for c, t in zip('BCDEF', ('Reading', 'x (mm)', 'x − x̄', '(x − x̄)²', 'Formula used in this row')):
        put(ws, c + str(r), t, F(bold=True), FH, box=True)
    ex = [25.0012, 25.0009, 25.0014, 25.0011, 25.0010, 25.0013, 25.0008, 25.0011]
    r0 = r + 1
    for i, v in enumerate(ex):
        rr = str(r0 + i)
        put(ws, 'B' + rr, i + 1, align=CEN, box=True)
        inp(ws, 'C' + rr, v, '0.0000')
        calc(ws, 'D' + rr, '=C' + rr + '-$D$' + str(r0 + 9), '0.0000')
        calc(ws, 'E' + rr, '=D' + rr + '^2', '0.00E+00')
        show_formula(ws, 'F' + rr, '=C' + rr + '-$D$' + str(r0 + 9) + '   and   =D' + rr + '^2')
    rng_ex = 'C' + str(r0) + ':C' + str(r0 + 7)
    rows = [('n (how many readings)', '=COUNT(' + rng_ex + ')', '0'),
            ('Mean x̄', '=AVERAGE(' + rng_ex + ')', '0.00000'),
            ('Σ(x − x̄)²  (sum of squares)', '=SUM(E' + str(r0) + ':E' + str(r0 + 7) + ')', '0.00E+00'),
            ('Variance s² = sum of squares / (n − 1)', '=D' + str(r0 + 10) + '/(D' + str(r0 + 8) + '-1)', '0.00E+00'),
            ('Standard deviation s = √s²', '=SQRT(D' + str(r0 + 11) + ')', '0.000000'),
            ('Excel\'s shortcut: STDEV gives the same s', '=STDEV(' + rng_ex + ')', '0.000000')]
    for i, (lab, f, fmt) in enumerate(rows):
        rr = str(r0 + 8 + i)
        put(ws, 'B' + rr, lab, F(bold=True))
        calc(ws, 'D' + rr, f, fmt, True)
        show_formula(ws, 'F' + rr, f)
    r = r0 + 15
    section(ws, r, 'B', 'H', 'YOUR TURN: ten readings of a 10 V reference, as deviations from 10 V in µV. Scratch columns D and E are yours.')
    r += 1
    for c, t in zip('BCDE', ('Reading', 'x (µV)', 'x − x̄ (scratch)', '(x − x̄)² (scratch)')):
        put(ws, c + str(r), t, F(bold=True), FH, box=True)
    yt = [3.2, 2.9, 3.5, 3.1, 2.8, 3.3, 3.0, 3.4, 2.7, 3.1]
    y0 = r + 1
    for i, v in enumerate(yt):
        rr = str(y0 + i)
        put(ws, 'B' + rr, i + 1, align=CEN, box=True)
        inp(ws, 'C' + rr, v, '0.0')
        inp(ws, 'D' + rr, None)
        ws['D' + rr].fill = FILL('FFF9E6')
        inp(ws, 'E' + rr, None)
        ws['E' + rr].fill = FILL('FFF9E6')
    L1R = "'L1 Spread'!$C$" + str(y0) + ":$C$" + str(y0 + 9)
    r = y0 + 11
    task_head(ws, r)
    tasks = [('How many readings, n?', K('L1', 'n', '=COUNT(' + L1R + ')', '=COUNT(C..:C..)', '0'), 'COUNT the readings.'),
             ('The mean x̄', K('L1', 'Mean', '=AVERAGE(' + L1R + ')', '=AVERAGE(C..:C..)'), 'AVERAGE, or add them up and divide by n.'),
             ('The sum of squares Σ(x − x̄)²', K('L1', 'Sum of squares', '=DEVSQ(' + L1R + ')', '=SUM of column E, or =DEVSQ(C..:C..)'), 'Fill the scratch columns, then SUM column E.'),
             ('The variance s²', K('L1', 'Variance', '=VAR(' + L1R + ')', '=sum of squares/(n-1)'), 'Sum of squares divided by n − 1.'),
             ('The standard deviation s', K('L1', 'Standard deviation', '=STDEV(' + L1R + ')', '=SQRT(variance)'), 'Square root of the variance. Check it with =STDEV.')]
    t0 = r + 1
    for i, (q, kr, hint) in enumerate(tasks):
        rr = str(t0 + i)
        put(ws, 'B' + rr, q)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr)
        put(ws, 'F' + rr, hint, F_HELP)
    style_checks(ws, 'E' + str(t0) + ':E' + str(t0 + 4))
    tally(ws, t0 + 6, 'E' + str(t0) + ':E' + str(t0 + 4), 5)

    # ---------------- L2 ----------------
    ws = sh['L2 Type A']
    widths(ws, {'A': 2, 'B': 58, 'C': 14, 'D': 16, 'E': 10, 'F': 58, 'G': 2, 'H': 2})
    r = lesson_head(ws, 2, 'TYPE A: HOW SURE IS THE MEAN?', 'From the scatter of single readings to the uncertainty of their mean.',
                    ['Any one reading strays by about s. The mean of n readings strays much less, because the strays partly cancel: by a factor of √n. That is the Type A standard uncertainty of a mean.',
                     'Degrees of freedom ν = n − 1 measure how much information s rests on. Few readings means s itself is shaky: its relative uncertainty is about 1/√(2ν).',
                     'Pick the right one: report the mean of n readings and use s/√n; report a single future reading and use s.'],
                    ['u(x̄) = s / √n          ν = n − 1          u(s)/s ≈ 1 / √(2ν)'])
    section(ws, r, 'B', 'H', 'WORKED EXAMPLE: the 8 gauge block readings from Lesson 1')
    r += 1
    e = "'L1 Spread'!$C$" + str(r0) + ":$C$" + str(r0 + 7)
    wex = [('s (from Lesson 1)', '=STDEV(' + e + ')', '0.000000'), ('n', '=COUNT(' + e + ')', '0'),
           ('u(x̄) = s/√n', '=D' + str(r + 1) + '/SQRT(D' + str(r + 2) + ')', '0.000000'), ('ν = n − 1', '=D' + str(r + 2) + '-1', '0'),
           ('Relative uncertainty of s itself ≈ 1/√(2ν)', '=1/SQRT(2*D' + str(r + 4) + ')', '0.0%')]
    for i, (lab, f, fmt) in enumerate(wex):
        rr = str(r + 1 + i)
        put(ws, 'B' + rr, lab, F(bold=True))
        (link if i < 2 else calc)(ws, 'D' + rr, f, fmt)
        show_formula(ws, 'F' + rr, f)
    r += 7
    section(ws, r, 'B', 'H', 'YOUR TURN: use your ten 10 V readings from Lesson 1')
    r += 1
    task_head(ws, r)
    tasks = [('The standard uncertainty of their mean, s/√n (µV)', K('L2', 's/√n', '=STDEV(' + L1R + ')/SQRT(COUNT(' + L1R + '))', '=STDEV(...)/SQRT(COUNT(...))'), 'Your s from Lesson 1, divided by √10.'),
             ('Degrees of freedom ν', K('L2', 'ν', '=COUNT(' + L1R + ')-1', '=n-1', '0'), 'n − 1.'),
             ('The customer will use ONE future reading, not the mean. Its standard uncertainty (µV)?', K('L2', 'u of one reading', '=STDEV(' + L1R + ')', '=STDEV(...)'), 'One reading strays by s, not s/√n.'),
             ('How many readings would halve s/√n compared with n = 10?', K('L2', 'n to halve', '=4*COUNT(' + L1R + ')', '=4*n', '0'), '√n must double, so n must grow 4×.'),
             ('Relative uncertainty of s itself, 1/√(2ν), as a fraction (0.25 = 25 %)', K('L2', 'u(s)/s', '=1/SQRT(2*(COUNT(' + L1R + ')-1))', '=1/SQRT(2*nu)'), 'With ν = 9 the s you computed is only good to about ±24 %.')]
    t0 = r + 1
    for i, (q, kr, hint) in enumerate(tasks):
        rr = str(t0 + i)
        put(ws, 'B' + rr, q, align=TOPW)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr)
        put(ws, 'F' + rr, hint, F_HELP, align=TOPW)
        ws.row_dimensions[t0 + i].height = 28
    style_checks(ws, 'E' + str(t0) + ':E' + str(t0 + 4))
    tally(ws, t0 + 6, 'E' + str(t0) + ':E' + str(t0 + 4), 5)

    # ---------------- L3 ----------------
    ws = sh['L3 Type B']
    widths(ws, {'A': 2, 'B': 56, 'C': 12, 'D': 12, 'E': 8, 'F': 14, 'G': 8, 'H': 46, 'I': 2})
    r = lesson_head(ws, 3, 'TYPE B: TURNING A CLAIM INTO A STANDARD UNCERTAINTY', 'Specs, certificates and resolution become standard uncertainties through a divisor that depends on their shape.',
                    ['Type B means you did not take the data yourself: someone hands you a claim. A spec says ±a. A certificate says U at k = 2. A display shows one digit. Each claim hides a probability shape.',
                     'Divide the number by the right divisor and you get a standard uncertainty that can be combined with everything else. Watch out for resolution: the half-width is HALF a digit.'],
                    ['u = value ÷ divisor     rectangular √3  ·  triangular √6  ·  U-shaped √2  ·  certificate U at k → k  ·  95 % with no k → 1.960'], 'I')
    section(ws, r, 'B', 'I', 'WORKED EXAMPLE: where √3 comes from')
    r += 1
    para(ws, r, 'B', 'I', 'A rectangular distribution on −a..+a has height 1/(2a). Its variance is ∫ x²·(1/(2a)) dx from −a to a = a²/3, so σ = a/√3. The triangular one gives a²/6, the U-shaped (arcsine) a²/2.', chars=125)
    r += 1
    for c, t in zip('BCDF', ('Claim', 'Value', 'Divisor', 'Standard u')):
        put(ws, c + str(r), t, F(bold=True), FH, box=True)
    wex = [('Thermometer spec ±0.2 °C, nothing else known (rectangular)', 0.2, '=SQRT(3)'), ('Certificate U = 0.05 °C at k = 2 (normal)', 0.05, '=2')]
    for i, (lab, v, dv_) in enumerate(wex):
        rr = str(r + 1 + i)
        put(ws, 'B' + rr, lab)
        inp(ws, 'C' + rr, v, '0.000')
        calc(ws, 'D' + rr, dv_, '0.000')
        calc(ws, 'F' + rr, '=C' + rr + '/D' + rr, '0.00000')
    r += 4
    section(ws, r, 'B', 'I', 'YOUR TURN: six claims. Enter the divisor and the standard uncertainty for each.')
    r += 1
    for c, t in zip('BCDEFGH', ('Claim', 'Value', 'Your divisor', 'Check', 'Your u', 'Check', 'Hint')):
        put(ws, c + str(r), t, F(bold=True, color='FFFFFF'), FILL(NAVY), box=True)
    claims = [('Manufacturer\'s spec: ±0.05 °C, no other information', 0.05, 'SQRT(3)', '=C{r}/SQRT(3)', 'Only limits known: rectangular.'),
              ('Display resolution 0.01 °C. The value column holds the half-width: half a digit, 0.005 °C', 0.005, 'SQRT(3)', '=C{r}/SQRT(3)', 'Rectangular over ± half a digit.'),
              ('Certificate: U = 0.012 °C at k = 2', 0.012, '2', '=C{r}/2', 'Divide by the k on the certificate.'),
              ('Certificate: ±0.020 °C at 95 %, no k given', 0.020, 'NORMSINV(0.975)', '=C{r}/NORMSINV(0.975)', 'Assume normal: 1.960.'),
              ('Mismatch error: ±0.03 dB, values crowd the limits', 0.03, 'SQRT(2)', '=C{r}/SQRT(2)', 'U-shaped: √2.'),
              ('Difference of two equal ±0.03 rectangular errors: ±0.06, most likely near zero', 0.06, 'SQRT(6)', '=C{r}/SQRT(6)', 'Triangular: √6.')]
    t0 = r + 1
    for i, (q, v, dv_, uf, hint) in enumerate(claims):
        rr = str(t0 + i)
        put(ws, 'B' + rr, q, align=TOPW)
        inp(ws, 'C' + rr, v, 'General')
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, K('L3', 'Divisor ' + str(i + 1), '=' + dv_, '=' + dv_, '0.0000'))
        inp(ws, 'F' + rr, None, 'General')
        chk(ws, 'F' + rr, 'G' + rr, K('L3', 'u ' + str(i + 1), uf.replace('C{r}', "'L3 Type B'!$C$" + rr), uf.replace('{r}', rr)))
        put(ws, 'H' + rr, hint, F_HELP, align=TOPW)
        ws.row_dimensions[t0 + i].height = 28
    style_checks(ws, 'E' + str(t0) + ':E' + str(t0 + 5))
    style_checks(ws, 'G' + str(t0) + ':G' + str(t0 + 5))
    put(ws, 'B' + str(t0 + 7), 'Checks passed on this sheet', F(bold=True))
    calc(ws, 'D' + str(t0 + 7), '=(COUNTIF(E' + str(t0) + ':E' + str(t0 + 5) + ',"✓")+COUNTIF(G' + str(t0) + ':G' + str(t0 + 5) + ',"✓"))&" of 12"', '@', True)
    CHECK_TOTAL[ws.title] = ('E' + str(t0) + ':G' + str(t0 + 5), 12)

    # ---------------- L4 ----------------
    ws = sh['L4 Sensitivity']
    widths(ws, {'A': 2, 'B': 58, 'C': 14, 'D': 16, 'E': 10, 'F': 58, 'G': 2, 'H': 2})
    r = lesson_head(ws, 4, 'SENSITIVITY COEFFICIENTS: THE LEVER ARMS', 'How much does the result move when one input moves? Find c by calculus, then by the spreadsheet trick.',
                    ['A result is usually computed from inputs: y = f(x₁, x₂, …). Each input\'s uncertainty reaches y through a lever arm, the sensitivity coefficient cᵢ = ∂f/∂xᵢ.',
                     'No calculus? Nudge the input a little each way and watch the output: c ≈ (f(x + h) − f(x − h)) / 2h. This is Kragten\'s spreadsheet method, and it works for any model you can type into a cell.'],
                    ['cᵢ = ∂y/∂xᵢ          contribution = |cᵢ|·u(xᵢ)          c ≈ [f(x + h) − f(x − h)] / 2h'])
    section(ws, r, 'B', 'H', 'WORKED EXAMPLE: a 50 mm steel gauge block at 20.5 °C. L = L₂₀·(1 + α·(t − 20))')
    r += 1
    giv = [('L₂₀ (mm)', 50, '0.000'), ('α (per °C)', 11.5e-6, '0.0E+00'), ('t (°C)', 20.5, '0.00'), ('nudge h (°C)', 0.01, '0.000')]
    g0 = r
    for i, (lab, v, fmt) in enumerate(giv):
        put(ws, 'B' + str(g0 + i), lab)
        inp(ws, 'D' + str(g0 + i), v, fmt)
    L20, AL, T, H = ('$D$' + str(g0 + i) for i in range(4))
    wex = [('L at t (mm)', '=' + L20 + '*(1+' + AL + '*(' + T + '-20))', '0.000000'),
           ('c_t by calculus = L₂₀·α (mm per °C)', '=' + L20 + '*' + AL, '0.00E+00'),
           ('c_t by nudging = [L(t+h) − L(t−h)] / 2h', '=(' + L20 + '*(1+' + AL + '*(' + T + '+' + H + '-20))-' + L20 + '*(1+' + AL + '*(' + T + '-' + H + '-20)))/(2*' + H + ')', '0.00E+00'),
           ('Contribution of u(t) = 0.1 °C (mm)', '=ABS(D' + str(g0 + 5) + ')*0.1', '0.00E+00')]
    for i, (lab, f, fmt) in enumerate(wex):
        rr = str(g0 + 4 + i)
        put(ws, 'B' + rr, lab, F(bold=True))
        calc(ws, 'D' + rr, f, fmt, True)
        show_formula(ws, 'F' + rr, f)
    r = g0 + 9
    section(ws, r, 'B', 'H', 'YOUR TURN: power in a resistor, P = V² / R, with V = 10.0 V and R = 100.0 Ω')
    r += 1
    put(ws, 'B' + str(r), 'V (volts)')
    inp(ws, 'D' + str(r), 10.0, '0.000')
    put(ws, 'B' + str(r + 1), 'R (ohms)')
    inp(ws, 'D' + str(r + 1), 100.0, '0.000')
    put(ws, 'B' + str(r + 2), 'u(V) (volts) and u(R) (ohms)')
    inp(ws, 'C' + str(r + 2), 0.005, '0.000')
    inp(ws, 'D' + str(r + 2), 0.02, '0.000')
    V, R_, UV, UR = ("'L4 Sensitivity'!$D$" + str(r), "'L4 Sensitivity'!$D$" + str(r + 1), "'L4 Sensitivity'!$C$" + str(r + 2), "'L4 Sensitivity'!$D$" + str(r + 2))
    r += 4
    task_head(ws, r)
    tasks = [('P = V²/R (watts)', K('L4', 'P', '=' + V + '^2/' + R_, '=V^2/R')),
             ('c_V = ∂P/∂V = 2V/R (W per V)', K('L4', 'c_V', '=2*' + V + '/' + R_, '=2*V/R')),
             ('c_R = ∂P/∂R = −V²/R² (W per Ω)', K('L4', 'c_R', '=-(' + V + '^2)/' + R_ + '^2', '=-(V^2)/R^2')),
             ('c_V by nudging V with h = 0.001 V', K('L4', 'c_V numeric', '=((' + V + '+0.001)^2/' + R_ + '-(' + V + '-0.001)^2/' + R_ + ')/0.002', '=((V+h)^2/R-(V-h)^2/R)/(2*h)')),
             ('Contribution of u(V): |c_V|·u(V) (W)', K('L4', 'contribution V', '=ABS(2*' + V + '/' + R_ + ')*' + UV, '=ABS(c_V)*u(V)')),
             ('Contribution of u(R): |c_R|·u(R) (W)', K('L4', 'contribution R', '=ABS(' + V + '^2/' + R_ + '^2)*' + UR, '=ABS(c_R)*u(R)'))]
    hints = ['10² / 100.', 'Differentiate V² and keep R.', 'Negative: more R, less power. Excel trap: =-V^2 squares −V, so write =-(V^2)/R^2.', 'Should match c_V almost exactly.', 'Lever arm times wiggle.', 'Use the size, not the sign.']
    t0 = r + 1
    for i, ((q, kr), hint) in enumerate(zip(tasks, hints)):
        rr = str(t0 + i)
        put(ws, 'B' + rr, q)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr)
        put(ws, 'F' + rr, hint, F_HELP)
    style_checks(ws, 'E' + str(t0) + ':E' + str(t0 + 5))
    tally(ws, t0 + 7, 'E' + str(t0) + ':E' + str(t0 + 5), 6)

    # ---------------- L5 ----------------
    ws = sh['L5 Combine']
    widths(ws, {'A': 2, 'B': 58, 'C': 14, 'D': 16, 'E': 10, 'F': 58, 'G': 2, 'H': 2})
    r = lesson_head(ws, 5, 'STACKING IT UP: ROOT-SUM-SQUARE', 'Why independent uncertainties add like the sides of a right triangle, and when they do not.',
                    ['Independent errors rarely all push the same way at once, so adding their sizes overstates the total. Their variances add instead: square, sum, square root.',
                     'If two errors are linked (correlation r), add 2·r·u₁·u₂ inside the root. r = +1 means they move together and add straight; r = −1 means one cancels the other.',
                     'Mechanical tolerance stack-ups use the same idea: worst case adds tolerances, the statistical stack adds variances.'],
                    ['u_c = √( Σ (cᵢuᵢ)² )          with correlation: u_c² = u₁² + u₂² + 2·r·u₁·u₂'])
    section(ws, r, 'B', 'H', 'WORKED EXAMPLE: five stacked parts, each ±0.05 mm (rectangular)')
    r += 1
    w0 = r
    put(ws, 'B' + str(w0), 'Parts in the stack')
    inp(ws, 'D' + str(w0), 5, '0')
    put(ws, 'B' + str(w0 + 1), 'Tolerance of each part ± (mm)')
    inp(ws, 'D' + str(w0 + 1), 0.05, '0.000')
    NP, TOL = '$D$' + str(w0), '$D$' + str(w0 + 1)
    wex = [('Worst case: every part at its limit (mm)', '=' + NP + '*' + TOL, '0.0000'),
           ('u of one part = tolerance/√3 (mm)', '=' + TOL + '/SQRT(3)', '0.00000'),
           ('u_c = √(parts × u²) (mm)', '=SQRT(' + NP + '*D' + str(w0 + 3) + '^2)', '0.00000'),
           ('Statistical stack U = 2·u_c (mm)', '=2*D' + str(w0 + 4), '0.0000'),
           ('Statistical / worst case', '=D' + str(w0 + 5) + '/D' + str(w0 + 2), '0%')]
    for i, (lab, f, fmt) in enumerate(wex):
        rr = str(w0 + 2 + i)
        put(ws, 'B' + rr, lab, F(bold=True))
        calc(ws, 'D' + rr, f, fmt, True)
        show_formula(ws, 'F' + rr, f)
    r = w0 + 8
    section(ws, r, 'B', 'H', 'YOUR TURN: four independent contributions |c·u|, in mV')
    r += 1
    vals = [0.012, 0.005, 0.020, 0.003]
    c0 = r
    for i, v in enumerate(vals):
        put(ws, 'B' + str(c0 + i), 'Contribution ' + str(i + 1))
        inp(ws, 'D' + str(c0 + i), v, '0.000')
    CR = "'L5 Combine'!$D$" + str(c0) + ":$D$" + str(c0 + 3)
    A1, A2 = "'L5 Combine'!$D$" + str(c0), "'L5 Combine'!$D$" + str(c0 + 2)
    r = c0 + 5
    task_head(ws, r)
    tasks = [('Sum of the squares, Σ(c·u)² (mV²)', K('L5', 'sum of squares', '=SUMSQ(' + CR + ')', '=SUMSQ(D..:D..)'), 'Square each, then add.'),
             ('Combined standard uncertainty u_c (mV)', K('L5', 'u_c', '=SQRT(SUMSQ(' + CR + '))', '=SQRT(SUMSQ(...))'), 'Square root of the line above.'),
             ('The straight (worst-case) sum (mV)', K('L5', 'linear sum', '=SUM(' + CR + ')', '=SUM(...)'), 'Just add them.'),
             ('Share of the variance from contribution 3, as a fraction', K('L5', 'share of #3', '=' + A2 + '^2/SUMSQ(' + CR + ')', '=D3^2/SUMSQ(...)'), 'Its square over the sum of squares. One big term dominates.'),
             ('u_c if contributions 1 and 3 are fully correlated (r = +1) (mV)', K('L5', 'u_c correlated', '=SQRT(SUMSQ(' + CR + ')+2*' + A1 + '*' + A2 + ')', '=SQRT(SUMSQ(...)+2*1*u1*u3)'), 'Add 2·r·u₁·u₃ inside the root.')]
    t0 = r + 1
    for i, (q, kr, hint) in enumerate(tasks):
        rr = str(t0 + i)
        put(ws, 'B' + rr, q)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr)
        put(ws, 'F' + rr, hint, F_HELP)
    style_checks(ws, 'E' + str(t0) + ':E' + str(t0 + 4))
    tally(ws, t0 + 6, 'E' + str(t0) + ':E' + str(t0 + 4), 5)

    # ---------------- L6 ----------------
    ws = sh['L6 DoF and k']
    widths(ws, {'A': 2, 'B': 58, 'C': 14, 'D': 16, 'E': 10, 'F': 58, 'G': 2, 'H': 2})
    r = lesson_head(ws, 6, 'DEGREES OF FREEDOM AND THE COVERAGE FACTOR k', 'When some of your numbers rest on only a few readings, k = 2 is not enough. Welch–Satterthwaite tells you how much more.',
                    ['k = 2 covers about 95 % of a normal distribution whose σ you know exactly. With few readings, s is itself uncertain, the distribution of the error is Student\'s t, and you need a bigger k.',
                     'Welch–Satterthwaite blends the degrees of freedom of every component into one ν_eff. Type B components usually count as ν = ∞; if you doubt one by a fraction Δ, give it ν ≈ ½·Δ⁻².',
                     'Excel: k = TINV(1 − p, ν_eff). TINV quietly truncates ν to a whole number, which is exactly what the GUM recommends.'],
                    ['ν_eff = u_c⁴ / Σ( uᵢ⁴ / νᵢ )          k = TINV(1 − 0.9545, ν_eff)          U = k·u_c'])
    section(ws, r, 'B', 'H', 'WORKED EXAMPLE: three components (already multiplied by their c)')
    r += 1
    for c, t in zip('BCD', ('Component', 'u', 'ν')):
        put(ws, c + str(r), t, F(bold=True), FH, box=True)
    comp = [('Repeatability (5 readings)', 0.020, 4), ('Reference certificate (Type B)', 0.015, None), ('Temperature (10 readings)', 0.010, 9)]
    w0 = r + 1
    for i, (lab, u, nu) in enumerate(comp):
        put(ws, 'B' + str(w0 + i), lab)
        inp(ws, 'C' + str(w0 + i), u, '0.000')
        inp(ws, 'D' + str(w0 + i), nu if nu else '∞', '0')
    U3 = 'C' + str(w0) + ':C' + str(w0 + 2)
    wex = [('u_c = √Σu²', '=SQRT(SUMSQ(' + U3 + '))', '0.00000'),
           ('Σ u⁴/ν (Type B adds nothing)', '=C' + str(w0) + '^4/D' + str(w0) + '+C' + str(w0 + 2) + '^4/D' + str(w0 + 2), '0.00E+00'),
           ('ν_eff = u_c⁴ / Σ', '=D' + str(w0 + 4) + '^4/D' + str(w0 + 5), '0.00'),
           ('k = TINV(1 − 0.9545, ν_eff)', '=TINV(1-0.9545,D' + str(w0 + 6) + ')', '0.000'),
           ('U = k·u_c', '=D' + str(w0 + 7) + '*D' + str(w0 + 4), '0.0000')]
    for i, (lab, f, fmt) in enumerate(wex):
        rr = str(w0 + 4 + i)
        put(ws, 'B' + rr, lab, F(bold=True))
        calc(ws, 'D' + rr, f, fmt, True)
        show_formula(ws, 'F' + rr, f)
    r = w0 + 10
    section(ws, r, 'B', 'H', 'YOUR TURN: u₁ = 0.050 from 3 readings (ν = 2), u₂ = 0.030 Type B (ν = ∞), u₃ = 0.040 good to about 10 % (ν = 50)')
    r += 1
    yc = [('u₁ (3 readings)', 0.050, 2), ('u₂ (Type B)', 0.030, None), ('u₃ (±10 % doubt)', 0.040, 50)]
    y0 = r
    for i, (lab, u, nu) in enumerate(yc):
        put(ws, 'B' + str(y0 + i), lab)
        inp(ws, 'C' + str(y0 + i), u, '0.000')
        inp(ws, 'D' + str(y0 + i), nu if nu else '∞', '0')
    Q = "'L6 DoF and k'!"
    u1, u2, u3, n1, n3 = Q + '$C$' + str(y0), Q + '$C$' + str(y0 + 1), Q + '$C$' + str(y0 + 2), Q + '$D$' + str(y0), Q + '$D$' + str(y0 + 2)
    uc = 'SQRT(' + u1 + '^2+' + u2 + '^2+' + u3 + '^2)'
    sm = '(' + u1 + '^4/' + n1 + '+' + u3 + '^4/' + n3 + ')'
    r = y0 + 4
    task_head(ws, r)
    tasks = [('u_c', K('L6', 'u_c', '=' + uc, '=SQRT(SUMSQ(u1,u2,u3))'), 0.005, 'Root-sum-square.'),
             ('Σ uᵢ⁴/νᵢ', K('L6', 'sum u^4/nu', '=' + sm, '=u1^4/2+u3^4/50', '0.00E+00'), 0.005, 'u₂ has ν = ∞ and adds nothing.'),
             ('ν_eff', K('L6', 'nu_eff', '=' + uc + '^4/' + sm, '=u_c^4/sum', '0.000'), 0.01, 'u_c⁴ divided by the line above.'),
             ('k at 95.45 %', K('L6', 'k', '=TINV(1-0.9545,' + uc + '^4/' + sm + ')', '=TINV(1-0.9545,nu_eff)', '0.0000'), 0.01, 'TINV truncates ν_eff to 7.'),
             ('U = k·u_c', K('L6', 'U', '=TINV(1-0.9545,' + uc + '^4/' + sm + ')*' + uc, '=k*u_c'), 0.01, 'Compare with the 2·u_c you would have claimed.'),
             ('A Type B number you trust to ±25 %: its ν = ½·(0.25)⁻²', K('L6', 'nu for 25 %', '=0.5*0.25^-2', '=0.5*0.25^-2', '0'), 0.005, 'GUM G.4.2.')]
    t0 = r + 1
    for i, (q, kr, tol, hint) in enumerate(tasks):
        rr = str(t0 + i)
        put(ws, 'B' + rr, q)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr, tol)
        put(ws, 'F' + rr, hint, F_HELP)
    style_checks(ws, 'E' + str(t0) + ':E' + str(t0 + 5))
    tally(ws, t0 + 7, 'E' + str(t0) + ':E' + str(t0 + 5), 6)

    # ---------------- L7 ----------------
    ws = sh['L7 Report']
    widths(ws, {'A': 2, 'B': 58, 'C': 14, 'D': 16, 'E': 10, 'F': 58, 'G': 2, 'H': 2})
    r = lesson_head(ws, 7, 'EXPANDED UNCERTAINTY AND THE REPORT', 'Round U to two significant digits, round the result to match, and say exactly what you mean.',
                    ['U = k·u_c is the half-width of the interval you claim. Two significant digits are plenty; round U up so the claim never shrinks.',
                     'Then round the result to the same decimal place as U, and state k and the coverage probability.',
                     'Excel trick: the decimal places for two significant digits are 1 − INT(LOG10(U)).'],
                    ['decimals = 1 − INT(LOG10(U))     U → ROUNDUP(U, decimals)     y → ROUND(y, decimals)     TUR = tolerance / U'])
    section(ws, r, 'B', 'H', 'WORKED EXAMPLE: y = 9.9998612 V, U = 0.00001247 V')
    r += 1
    w0 = r
    put(ws, 'B' + str(w0), 'y (V)')
    inp(ws, 'D' + str(w0), 9.9998612, '0.0000000')
    put(ws, 'B' + str(w0 + 1), 'U (V)')
    inp(ws, 'D' + str(w0 + 1), 0.00001247, '0.00000000')
    Y, UU = '$D$' + str(w0), '$D$' + str(w0 + 1)
    wex = [('Decimal places', '=1-INT(LOG10(' + UU + '))', '0'), ('U rounded up', '=ROUNDUP(' + UU + ',D' + str(w0 + 2) + ')', '0.000000'),
           ('y rounded', '=ROUND(' + Y + ',D' + str(w0 + 2) + ')', '0.000000'),
           ('Statement', '=FIXED(D' + str(w0 + 4) + ',D' + str(w0 + 2) + ',TRUE)&" V ± "&FIXED(D' + str(w0 + 3) + ',D' + str(w0 + 2) + ',TRUE)&" V (k = 2, p ≈ 95 %)"', '@')]
    for i, (lab, f, fmt) in enumerate(wex):
        rr = str(w0 + 2 + i)
        put(ws, 'B' + rr, lab, F(bold=True))
        calc(ws, 'D' + rr, f, fmt, True)
        show_formula(ws, 'F' + rr, f)
    r = w0 + 7
    section(ws, r, 'B', 'H', 'YOUR TURN: y = 1.234567 mm and U = 0.002345 mm; the part\'s tolerance is ±0.010 mm')
    r += 1
    y0 = r
    put(ws, 'B' + str(y0), 'y (mm)')
    inp(ws, 'D' + str(y0), 1.234567, '0.000000')
    put(ws, 'B' + str(y0 + 1), 'U (mm)')
    inp(ws, 'D' + str(y0 + 1), 0.002345, '0.000000')
    put(ws, 'B' + str(y0 + 2), 'Tolerance ± (mm)')
    inp(ws, 'D' + str(y0 + 2), 0.010, '0.000')
    Q = "'L7 Report'!"
    Yr, Ur, Tr = Q + '$D$' + str(y0), Q + '$D$' + str(y0 + 1), Q + '$D$' + str(y0 + 2)
    r = y0 + 4
    task_head(ws, r)
    tasks = [('Decimal places for two significant digits of U', K('L7', 'decimals', '=1-INT(LOG10(' + Ur + '))', '=1-INT(LOG10(U))', '0'), 'LOG10(0.002345) ≈ −2.63; INT rounds down to −3.'),
             ('U rounded up to two significant digits', K('L7', 'U rounded', '=ROUNDUP(' + Ur + ',1-INT(LOG10(' + Ur + ')))', '=ROUNDUP(U,decimals)'), 'Up, not to nearest.'),
             ('y rounded to the same decimal place', K('L7', 'y rounded', '=ROUND(' + Yr + ',1-INT(LOG10(' + Ur + ')))', '=ROUND(y,decimals)'), 'Same number of decimals as U.'),
             ('TUR = tolerance / U (unrounded U)', K('L7', 'TUR', '=' + Tr + '/' + Ur, '=tolerance/U', '0.000'), 'Above 4 is comfortable.')]
    t0 = r + 1
    for i, (q, kr, hint) in enumerate(tasks):
        rr = str(t0 + i)
        put(ws, 'B' + rr, q)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr, 0.0005)
        put(ws, 'F' + rr, hint, F_HELP)
    style_checks(ws, 'E' + str(t0) + ':E' + str(t0 + 3))
    tally(ws, t0 + 5, 'E' + str(t0) + ':E' + str(t0 + 3), 4)

    # ---------------- L8 ----------------
    ws = sh['L8 Full budget']
    widths(ws, {'A': 2, 'B': 44, 'C': 12, 'D': 13, 'E': 10, 'F': 12, 'G': 14, 'H': 14, 'I': 8, 'J': 8, 'K': 14, 'L': 2})
    r = lesson_head(ws, 8, 'BUILD A FULL STACKUP', 'Everything at once: a micrometer checked at 25 mm against a gauge block. Fill the yellow cells left to right.',
                    ['For every source: write the value as stated, choose the divisor, get u, multiply by the sensitivity c, and square. Then add the squares, take the root, find ν_eff and k, and expand.',
                     'The repeatability row comes from the ten readings below: your u is s/√10, because the reported value is their mean.'],
                    ['u = value ÷ divisor     contribution = |c|·u     u_c = √Σ(c·u)²     ν_eff = u_c⁴ / Σ((c·u)⁴/ν)     U = k·u_c'], 'K')
    section(ws, r, 'B', 'K', 'THE READINGS: ten micrometer readings of a 25 mm gauge block (mm)')
    r += 1
    rd = [25.001, 25.002, 25.001, 25.000, 25.001, 25.002, 25.001, 25.001, 25.000, 25.001]
    for i, v in enumerate(rd):
        inp(ws, CL(2 + i) + str(r), v, '0.000')
    RD = "'L8 Full budget'!$B$" + str(r) + ":$K$" + str(r)
    r += 2
    for c, t in zip('BCDEFGHIJK', ('Source', 'Value as stated', 'Distribution', 'Divisor', 'u', 'Sensitivity c', '|c·u|', 'Check', 'ν', '(c·u)² scratch')):
        put(ws, c + str(r), t, F(bold=True, color='FFFFFF'), FILL(NAVY), align=Alignment(wrap_text=True, horizontal='center'), box=True)
    ws.row_dimensions[r].height = 30
    srcs = [('Repeatability: s of the readings above (mm)', '=STDEV(' + RD + ')', 'Normal 1σ, then ÷√10', 'STDEV(RD)/SQRT(10)', '1', 9),
            ('Micrometer resolution: one digit = 0.001 mm (half-width 0.0005)', 0.0005, 'Rectangular', '0.0005/SQRT(3)', '1', None),
            ('Gauge block certificate: U = 0.00012 mm at k = 2', 0.00012, 'Normal U,k', '0.00012/2', '1', None),
            ('Temperature difference block vs micrometer: ±1 °C', 1, 'Rectangular', '1/SQRT(3)', '25*11.5E-6', None),
            ('Anvil flatness and parallelism: ±0.0006 mm', 0.0006, 'Rectangular', '0.0006/SQRT(3)', '1', None)]
    b0 = r + 1
    keys8 = []
    for i, (lab, val, dist, ufor, cfor, nu) in enumerate(srcs):
        rr = str(b0 + i)
        put(ws, 'B' + rr, lab, align=TOPW)
        (link if isinstance(val, str) else inp)(ws, 'C' + rr, val, '0.000000' if isinstance(val, str) else 'General')
        put(ws, 'D' + rr, dist, F(size=9), box=True)
        for c in 'EFGH':
            inp(ws, c + rr, None, 'General')
        uexpr = ufor.replace('RD', RD)
        kr = K('L8', '|c·u| row ' + str(i + 1), '=ABS(' + cfor + ')*' + uexpr, '=ABS(c)*' + ufor.replace('RD', 'readings'))
        keys8.append(kr)
        chk(ws, 'H' + rr, 'I' + rr, kr, 0.01)
        put(ws, 'J' + rr, nu if nu else '∞', box=True, align=CEN)
        inp(ws, 'K' + rr, None, 'General')
        ws['K' + rr].fill = FILL('FFF9E6')
        ws.row_dimensions[b0 + i].height = 28
    put(ws, 'B' + str(b0 + 5), 'Sensitivity for temperature: c = L·α = 25 mm × 11.5×10⁻⁶ /°C. All others: c = 1.', F_HELP)
    allc = ','.join(k for k in keys8)
    ucf = 'SQRT(SUMSQ(' + allc + '))'
    r = b0 + 7
    task_head(ws, r, ('B', 'D', 'E', 'F'), ('Totals', 'Your answer', 'Check', 'Hint'))
    tasks = [('Combined standard uncertainty u_c (mm)', K('L8', 'u_c', '=' + ucf, '=SQRT(SUMSQ(contributions))', '0.0000000'), 0.01, 'Root of the sum of your squares.'),
             ('ν_eff (only repeatability has finite ν = 9)', K('L8', 'nu_eff', '=' + ucf + '^4/(' + keys8[0] + '^4/9)', '=u_c^4/(u_rep^4/9)', '0.0'), 0.02, 'Large: the Type B rows dominate.'),
             ('k at 95.45 %', K('L8', 'k', '=TINV(1-0.9545,' + ucf + '^4/(' + keys8[0] + '^4/9))', '=TINV(0.0455,nu_eff)', '0.000'), 0.01, 'Close to 2.'),
             ('U = k·u_c (mm)', K('L8', 'U', '=TINV(1-0.9545,' + ucf + '^4/(' + keys8[0] + '^4/9))*' + ucf, '=k*u_c', '0.0000000'), 0.01, 'About a micrometre. Which row dominates?')]
    t0 = r + 1
    for i, (q, kr, tol, hint) in enumerate(tasks):
        rr = str(t0 + i)
        put(ws, 'B' + rr, q)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr, tol)
        put(ws, 'F' + rr, hint, F_HELP)
    style_checks(ws, 'I' + str(b0) + ':I' + str(b0 + 4))
    style_checks(ws, 'E' + str(t0) + ':E' + str(t0 + 3))
    put(ws, 'B' + str(t0 + 5), 'Checks passed on this sheet', F(bold=True))
    calc(ws, 'D' + str(t0 + 5), '=(COUNTIF(I' + str(b0) + ':I' + str(b0 + 4) + ',"✓")+COUNTIF(E' + str(t0) + ':E' + str(t0 + 3) + ',"✓"))&" of 9"', '@', True)
    CHECK_TOTAL[ws.title] = (('I' + str(b0) + ':I' + str(b0 + 4), 'E' + str(t0) + ':E' + str(t0 + 3)), 9)

    # ---------------- L9 ----------------
    ws = sh['L9 In the data']
    widths(ws, {'A': 2, 'B': 70, 'C': 12, 'D': 16, 'E': 10, 'F': 50, 'G': 2, 'H': 2})
    r = lesson_head(ws, 9, 'BOSS LEVEL: WHAT IS ALREADY IN THE DATA?', 'Squeeze everything you can out of long-term data, then add only what it could not see. No double counting.',
                    ['A check standard was measured 5 times a day for 20 days by 3 operators taking turns. The instrument was re-zeroed every morning, the lab drifted between 19 and 23 °C, and the same reference standard was used throughout.',
                     'Every effect that changed during those 20 days is inside the scatter already. Effects that never changed (the reference standard\'s own error) are invisible to it and must be added as Type B.'],
                    ['s_r = √MS_within     s_b = √((MS_between − MS_within)/n₀)     u for the mean of m readings on one day = √(s_b² + s_r²/m)'])
    section(ws, r, 'B', 'H', 'THE ANOVA SUMMARY (in µV²)')
    r += 1
    an = [('Mean square within days, MS_within (80 degrees of freedom)', 0.64), ('Mean square between days, MS_between (19 degrees of freedom)', 1.89), ('Readings per day n₀', 5), ('Readings averaged in a customer calibration, m', 5)]
    a0 = r
    for i, (lab, v) in enumerate(an):
        put(ws, 'B' + str(a0 + i), lab)
        inp(ws, 'D' + str(a0 + i), v, 'General')
    Q = "'L9 In the data'!"
    MSW, MSB, N0, M = (Q + '$D$' + str(a0 + i) for i in range(4))
    r = a0 + 5
    task_head(ws, r)
    t1 = r + 1
    tasks = [('s_r (µV)', K('L9', 's_r', '=SQRT(' + MSW + ')', '=SQRT(MS_within)'), 'Square root of MS within.'),
             ('s_b (µV)', K('L9', 's_b', '=SQRT((' + MSB + '-' + MSW + ')/' + N0 + ')', '=SQRT((MS_between-MS_within)/n0)'), 'The extra spread of daily means.'),
             ('u from the data for a mean of m = 5 readings on one day (µV)', K('L9', 'u data', '=SQRT((' + MSB + '-' + MSW + ')/' + N0 + '+' + MSW + '/' + M + ')', '=SQRT(s_b^2+s_r^2/m)'), 'Day-to-day does not average away within one day.')]
    for i, (q, kr, hint) in enumerate(tasks):
        rr = str(t1 + i)
        put(ws, 'B' + rr, q)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr)
        put(ws, 'F' + rr, hint, F_HELP)
    r = t1 + 4
    section(ws, r, 'B', 'H', 'IS IT ALREADY IN THE DATA? Type Yes or No for each effect.')
    r += 1
    task_head(ws, r, ('B', 'D', 'E', 'F'), ('Effect', 'Yes or No', 'Check', 'Why'))
    effs = [('Differences between the three operators', 'Yes', 'All three took turns during the 20 days.'),
            ('Zero-setting the instrument', 'Yes', 'It was re-zeroed every morning, so day-to-day scatter carries it.'),
            ('Lab temperature effects between 19 and 23 °C', 'Yes', 'The lab really moved across that range during the data.'),
            ('Re-connecting the check standard each day', 'Yes', 'Fresh connections every day.'),
            ('Display resolution (readings vary over many digits)', 'Yes', 'The scatter is far wider than one digit.'),
            ('The reference standard\'s calibration uncertainty (its certificate)', 'No', 'Same standard every day: its error never changed, so the scatter cannot see it.'),
            ('The reference standard\'s drift since its last calibration', 'No', 'A slow offset relative to its certificate: invisible to the scatter.'),
            ('The customer unit\'s own resolution (the check standard is not the customer unit)', 'No', 'Your data came from a different instrument.')]
    e0 = r + 1
    for i, (q, ans, why) in enumerate(effs):
        rr = str(e0 + i)
        put(ws, 'B' + rr, q, align=TOPW)
        inp(ws, 'D' + rr, None)
        chk(ws, 'D' + rr, 'E' + rr, K('L9', 'In the data? ' + str(i + 1), '="' + ans + '"', ans + ': ' + why, '@'), kind='text')
        put(ws, 'F' + rr, 'Ask: did this effect change while the data was being taken?', F_HELP)
    dv = DataValidation(type='list', formula1='"Yes,No"', allow_blank=True)
    ws.add_data_validation(dv)
    dv.add('D' + str(e0) + ':D' + str(e0 + 7))
    r = e0 + 9
    section(ws, r, 'B', 'H', 'FINAL BUDGET: the data line plus only the "No" effects')
    r += 1
    adds = [('Reference certificate: U = 0.6 µV at k = 2', 0.6, 2), ('Reference drift since calibration: ±0.4 µV, rectangular', 0.4, math.sqrt(3)), ('Customer unit resolution: one digit = 0.1 µV, half-width 0.05 µV, rectangular', 0.05, math.sqrt(3))]
    f0 = r
    for i, (lab, v, dvs) in enumerate(adds):
        put(ws, 'B' + str(f0 + i), lab)
        inp(ws, 'D' + str(f0 + i), v, 'General')
    C1, C2, C3 = (Q + '$D$' + str(f0 + i) for i in range(3))
    udata = '((' + MSB + '-' + MSW + ')/' + N0 + '+' + MSW + '/' + M + ')'
    ucf = 'SQRT(' + udata + '+(' + C1 + '/2)^2+(' + C2 + '/SQRT(3))^2+(' + C3 + '/SQRT(3))^2)'
    r = f0 + 4
    task_head(ws, r)
    t2 = r + 1
    tasks = [('u_c: the data line combined with the three "No" rows (µV)', K('L9', 'u_c', '=' + ucf, '=SQRT(u_data^2+(0.6/2)^2+(0.4/SQRT(3))^2+(0.05/SQRT(3))^2)'), 'Do not add the "Yes" effects again.'),
             ('U at k = 2 (µV)', K('L9', 'U', '=2*' + ucf, '=2*u_c'), 'Double it.')]
    for i, (q, kr, hint) in enumerate(tasks):
        rr = str(t2 + i)
        put(ws, 'B' + rr, q)
        inp(ws, 'D' + rr, None, 'General')
        chk(ws, 'D' + rr, 'E' + rr, kr)
        put(ws, 'F' + rr, hint, F_HELP)
    style_checks(ws, 'E' + str(t1) + ':E' + str(t2 + 1))
    put(ws, 'B' + str(t2 + 3), 'Checks passed on this sheet', F(bold=True))
    calc(ws, 'D' + str(t2 + 3), '=COUNTIF(E' + str(t1) + ':E' + str(t2 + 1) + ',"✓")&" of 13"', '@', True)
    CHECK_TOTAL[ws.title] = ('E' + str(t1) + ':E' + str(t2 + 1), 13)

    # ---------------- Start Here ----------------
    ws = ws0
    title(ws, 'H', 'UNCERTAINTY STACKUP TRAINER', 'Nine short lessons that build an uncertainty budget from the ground up. Every yellow answer cell checks itself.')
    widths(ws, {'A': 2, 'B': 22, 'C': 58, 'D': 12, 'E': 12, 'F': 30, 'G': 2, 'H': 2})
    r = 4
    section(ws, r, 'B', 'H', 'HOW IT WORKS')
    for s in ['Work through the lessons in order; each one uses what the previous one built. Read THE IDEA, click around the WORKED EXAMPLE to see its formulas, then do YOUR TURN.',
              'Type a number or a formula into each yellow cell. The Check cell next to it turns green ✓ when you are right and red ✗ when you are not. Small rounding is forgiven.',
              'Stuck? The Hint column helps; the Key sheet at the end has every answer and one formula that gets there.',
              'When you can do Lesson 9 without peeking, open the Uncertainty Budget Template and use it on real data.']:
        r += 1
        para(ws, r, 'B', 'H', s, chars=120)
    r += 2
    section(ws, r, 'B', 'H', 'YOUR TICKETS (one per correct answer)')
    r += 1
    for c, t in zip('BCDEF', ('Lesson', 'What it teaches', 'Correct', 'Out of', 'Progress')):
        put(ws, c + str(r), t, F(bold=True), FH, box=True)
    about = ['Mean, deviations, sum of squares, s and why n − 1', 's/√n, degrees of freedom, and the uncertainty of s itself',
             'Specs, certificates and resolution into standard uncertainties', 'Sensitivity coefficients by calculus and by nudging (Kragten)',
             'Root-sum-square, worst case, correlation, tolerance stack-ups', 'Welch–Satterthwaite and the coverage factor k from TINV',
             'Rounding U, matching the result, TUR and the statement', 'A complete micrometer budget, start to finish', 'Long-term data, ANOVA, and what NOT to count twice']
    p0 = r + 1
    for i, n in enumerate(names):
        rr = str(p0 + i)
        rng, tot = CHECK_TOTAL[n]
        rngs = rng if isinstance(rng, tuple) else (rng,)
        cnt = '+'.join("COUNTIF('" + n + "'!" + x + ',"✓")' for x in rngs)
        put(ws, 'B' + rr, n, F(bold=True), box=True)
        put(ws, 'C' + rr, about[i], box=True)
        calc(ws, 'D' + rr, '=' + cnt, '0')
        calc(ws, 'E' + rr, tot, '0')
        calc(ws, 'F' + rr, '=REPT("■",D' + rr + ')&REPT("□",E' + rr + '-D' + rr + ')', '@')
        ws['F' + rr].font = F(color=RED)
    rr = str(p0 + len(names))
    put(ws, 'B' + rr, 'TOTAL', F(bold=True), FK, box=True)
    put(ws, 'C' + rr, '=IF(D' + rr + '=E' + rr + ',"Every ticket earned. You can build a budget from scratch.","Keep going: every lesson builds on the one before.")', F(bold=True), FK, box=True)
    calc(ws, 'D' + rr, '=SUM(D' + str(p0) + ':D' + str(p0 + len(names) - 1) + ')', '0', True)
    calc(ws, 'E' + rr, '=SUM(E' + str(p0) + ':E' + str(p0 + len(names) - 1) + ')', '0', True)
    r = p0 + len(names) + 2
    section(ws, r, 'B', 'H', 'COLOUR KEY')
    for fnt, fl, a, b in ((F_IN, FI, 'Yellow cell, blue text', 'Yours: given data, or your answer.'), (F_CALC, None, 'Black text', 'Formulas in the worked examples. Click one to read it.'),
                          (F_LINK, None, 'Green text', 'Pulled from another sheet.'), (F(14, True, color='006100'), FILL('C6EFCE'), '✓', 'Correct.')):
        r += 1
        put(ws, 'B' + str(r), a, fnt, fl, box=True)
        ws.merge_cells('C' + str(r) + ':F' + str(r))
        put(ws, 'C' + str(r), b)
    r += 2
    section(ws, r, 'B', 'H', 'COMPANIONS AND SOURCES')
    r += 1
    para(ws, r, 'B', 'H', 'Interactive page with the same ideas and an automatic analyzer: ' + PAGE + '. Practical workbook: Uncertainty_Budget_Template.xlsx.', chars=120)
    for s in SOURCES:
        r += 1
        para(ws, r, 'B', 'H', s, F(9), 125)
    for n in names:
        sh[n].freeze_panes = 'A4'
        fit_print(sh[n])
    fit_print(ws0)
    fit_print(key)
    wb.active = 0
    wb.save(path)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    build_template(os.path.join(OUT, 'Uncertainty_Budget_Template.xlsx'))
    build_trainer(os.path.join(OUT, 'Uncertainty_Stackup_Trainer.xlsx'))
    print('built', CHECK_TOTAL)
