/* Sample data sets for the Auto-Budget. Invented for teaching; the five-day set is the Excel template's example. */
EO.SAMPLES = {
 "days": {
  "name": "Five days × ten readings (the Excel example)",
  "units": "µV",
  "layout": "cols",
  "res": 0.01,
  "text": "Day 1\tDay 2\tDay 3\tDay 4\tDay 5\n1.80\t1.95\t1.86\t1.91\t1.76\n1.95\t1.97\t1.99\t1.98\t1.79\n1.87\t1.81\t1.72\t1.98\t1.80\n1.69\t2.11\t1.87\t1.82\t1.97\n1.82\t1.78\t1.80\t1.84\t1.77\n1.77\t2.02\t1.93\t1.88\t1.79\n1.83\t1.90\t1.70\t1.96\t1.85\n1.69\t1.86\t1.84\t1.97\t1.73\n1.84\t1.88\t1.89\t1.84\t1.78\n1.84\t1.88\t1.75\t1.85\t1.81",
  "m": 10,
  "d": 1,
  "varied": [
   "days",
   "setup"
  ],
  "tb": "excel"
 },
 "single": {
  "name": "One run: a gauge block read 20 times",
  "units": "mm",
  "layout": "cols",
  "res": 0.0001,
  "text": "25.0013\n25.0010\n25.0009\n25.0007\n25.0011\n25.0014\n25.0012\n25.0013\n25.0014\n25.0010\n25.0017\n25.0010\n25.0013\n25.0017\n25.0012\n25.0012\n25.0011\n25.0013\n25.0008\n25.0011",
  "m": 20,
  "d": 1,
  "varied": [],
  "tb": "gauge"
 },
 "drift": {
  "name": "A drifting standard: 30 daily readings",
  "units": "ppm",
  "layout": "time",
  "res": 0.01,
  "text": "1\t1.92\n2\t1.89\n3\t2.10\n4\t2.24\n5\t2.40\n6\t2.29\n7\t2.23\n8\t2.24\n9\t2.52\n10\t2.70\n11\t2.54\n12\t2.36\n13\t2.44\n14\t2.87\n15\t2.71\n16\t2.46\n17\t2.75\n18\t2.64\n19\t2.76\n20\t2.83\n21\t2.84\n22\t3.07\n23\t3.03\n24\t2.99\n25\t3.19\n26\t3.29\n27\t2.97\n28\t3.22\n29\t3.16\n30\t3.32",
  "m": 1,
  "d": 1,
  "varied": [
   "days",
   "setup",
   "temp"
  ],
  "tb": "blank",
  "T": 30
 },
 "logger": {
  "name": "A logger that remembers: 60 readings, 1 s apart",
  "units": "°C",
  "layout": "cols",
  "res": 0.001,
  "text": "20.037\n20.002\n20.009\n20.003\n20.000\n20.000\n19.978\n19.982\n19.978\n20.025\n20.025\n20.019\n20.014\n20.006\n19.995\n19.994\n20.003\n20.002\n20.016\n20.013\n20.013\n20.032\n20.035\n20.024\n20.020\n20.025\n20.046\n20.036\n20.028\n20.037\n20.022\n20.017\n20.026\n20.031\n20.028\n20.033\n19.995\n20.011\n20.000\n19.983\n19.992\n20.005\n20.001\n19.990\n19.995\n19.998\n20.018\n20.026\n20.026\n20.036\n20.029\n20.015\n20.022\n20.027\n20.022\n20.010\n20.014\n19.984\n19.998\n20.007",
  "m": 60,
  "d": 1,
  "varied": [],
  "tb": "blank"
 },
 "outlier": {
  "name": "One wild reading: a pressure gauge, 15 readings",
  "units": "kPa",
  "layout": "cols",
  "res": 0.01,
  "text": "101.29\n101.31\n101.40\n101.35\n101.24\n101.32\n101.29\n101.33\n101.24\n101.66\n101.33\n101.40\n101.34\n101.35\n101.25",
  "m": 15,
  "d": 1,
  "varied": [],
  "tb": "blank"
 }
};
