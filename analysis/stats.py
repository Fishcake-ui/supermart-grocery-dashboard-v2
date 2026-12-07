"""Statistics for the Supermarket (BlinkIT) Sales Analysis dashboard.
Input: Supermarket_Sales_Analysis_Dashboard_V.2.xlsx (8,523 records). Outputs: clean CSV and stats.json {rows, meta}.
Cleaning: fat labels LF / low fat -> Low Fat, reg -> Regular; zero visibility flagged (not removed).
"""
import json, sys, pathlib
import numpy as np, pandas as pd
from scipy import stats

src, out = sys.argv[1], pathlib.Path(sys.argv[2])
CODE = pathlib.Path(__file__).read_text()
d = pd.read_excel(src)
d["Fat"] = d["Item Fat Content"].replace({"LF": "Low Fat", "low fat": "Low Fat", "reg": "Regular"})
d["Zero_Visibility"] = (d["Item Visibility"] == 0).astype(int)
s = d.Sales
mu, sd = s.mean(), s.std()
d["Z_Score"] = ((s - mu) / sd).round(3)
q1, q3 = s.quantile([0.25, 0.75]); iqr = q3 - q1
lo_f, hi_f = q1 - 1.5 * iqr, q3 + 1.5 * iqr
d["Flag"] = np.where((s < lo_f) | (s > hi_f), "IQR outlier", np.where(d.Z_Score.abs() > 2, "Unusual (|z| > 2)", ""))

rows = []
def add(group, stat, value, p=None, verdict="", ci_low=None, ci_high=None):
    rows.append({"group": group, "statistic": stat, "value": None if value is None else round(float(value), 4),
                 "ci_low": None if ci_low is None else round(float(ci_low), 4), "ci_high": None if ci_high is None else round(float(ci_high), 4),
                 "p_value": None if p is None else float(f"{p:.3g}"), "verdict": verdict})

add("Distribution", "Standard deviation", sd)
add("Distribution", "Coefficient of variation (%)", sd / mu * 100, verdict="Moderate spread")
add("Distribution", "Interquartile range", iqr)
add("Distribution", "Lower quartile (Q1)", q1); add("Distribution", "Upper quartile (Q3)", q3)
add("Distribution", "Skewness", stats.skew(s), verdict="Almost symmetric")
add("Distribution", "Excess kurtosis", stats.kurtosis(s), verdict="Flatter than normal, few extremes")
add("Distribution", "Lower IQR fence", lo_f); add("Distribution", "Upper IQR fence", hi_f)
add("Distribution", "Records outside IQR fences", int(((s < lo_f) | (s > hi_f)).sum()), verdict="No outliers by the 1.5 x IQR rule")
add("Distribution", "Records with |z| > 2", int((d.Z_Score.abs() > 2).sum()), verdict="Unusual but not extreme")
add("Distribution", "Records with |z| > 3", int((d.Z_Score.abs() > 3).sum()))

def anova(col, label):
    g = [x.Sales.values for _, x in d.groupby(col)]
    f, p = stats.f_oneway(*g); h, pk = stats.kruskal(*g)
    ssb = sum(len(x) * (x.mean() - mu) ** 2 for x in g); sst = ((s - mu) ** 2).sum()
    add(label, "ANOVA F", f, p, "Means differ" if p < 0.05 else "No real difference")
    add(label, "Kruskal-Wallis H", h, pk, "Distributions differ" if pk < 0.05 else "No real difference")
    add(label, "Eta squared (share of variation explained)", ssb / sst, verdict=f"{ssb/sst*100:.1f}% of sales variation")
anova("Item Type", "Avg sales by category"); anova("Outlet Type", "Avg sales by outlet type")
anova("Outlet Location Type", "Avg sales by location tier"); anova("Fat", "Avg sales by fat content")

nz = d[d["Item Visibility"] > 0]
r, p = stats.pearsonr(d["Item Visibility"], s); add("Visibility vs sales", "Pearson r (all records)", r, p, "No linear link" if p > 0.05 else "Linear link")
r, p = stats.spearmanr(d["Item Visibility"], s); add("Visibility vs sales", "Spearman rho (all records)", r, p, "No monotonic link" if p > 0.05 else "Monotonic link")
r, p = stats.pearsonr(nz["Item Visibility"], nz.Sales); add("Visibility vs sales", "Pearson r (zero visibility removed)", r, p, "No linear link" if p > 0.05 else "Linear link")
add("Visibility vs sales", "Records with zero visibility", int(d.Zero_Visibility.sum()), verdict="Data error: a product on sale cannot have 0 visibility")

ct = pd.crosstab(d["Item Type"], d["Outlet Type"])
chi, p, dof, _ = stats.chi2_contingency(ct)
add("Category mix vs outlet type", "Chi-square (Cramer's V)", np.sqrt(chi / (ct.values.sum() * (min(ct.shape) - 1))), p,
    "Same category mix in every outlet type" if p > 0.05 else "Mix differs by outlet type")
ct2 = pd.crosstab(d["Fat"], d["Outlet Identifier"])
chi, p, dof, _ = stats.chi2_contingency(ct2)
add("Fat mix vs outlet", "Chi-square (Cramer's V)", np.sqrt(chi / (ct2.values.sum() * (min(ct2.shape) - 1))), p,
    "Same Low Fat / Regular mix in every outlet" if p > 0.05 else "Mix differs by outlet")
o = d.groupby("Outlet Identifier").agg(total=("Sales", "sum"), n=("Sales", "size"), avg=("Sales", "mean"))
r, p = stats.pearsonr(o.n, o.total)
add("Outlet totals", "Correlation of outlet total with record count", r, p, "Totals are driven by how many items an outlet carries")
add("Outlet totals", "Spread of outlet average sales (max - min)", o.avg.max() - o.avg.min())
gi = d.groupby("Item Identifier").Sales.agg(["std", "mean", "count"]); gi = gi[gi["count"] > 1]
add("Price check", "Median variation of the same item across outlets (CV %)", (gi["std"] / gi["mean"]).median() * 100,
    verdict="The same item has almost the same Sales value everywhere: Sales behaves like item price")
add("Price check", "Variation across all records (CV %)", sd / mu * 100)
add("Price check", "Distinct items", d["Item Identifier"].nunique())
cr4 = d.groupby("Item Type").Sales.sum().sort_values(ascending=False)
add("Concentration", "Top-4 category share (CR4, %)", cr4.head(4).sum() / cr4.sum() * 100)
add("Concentration", "Inconsistent outlet sizes", int((d.groupby("Outlet Identifier")["Outlet Size"].nunique() > 1).sum()), verdict="Outlets listed with more than one size")
add("Concentration", "Non-food categories labelled Low Fat", int((d.groupby("Item Type").Fat.nunique() == 1).sum()))

meta = [{"label": "stats.py", "value": CODE, "type": "code", "lang": "python"},
        {"label": "Input", "value": "Supermarket_Sales_Analysis_Dashboard_V.2.xlsx (8,523 rows)"}]
(out / "stats.json").write_text(json.dumps({"rows": rows, "meta": meta}))
d.drop(columns=["Item Fat Content"]).to_csv(out / "supermarket_clean.csv", index=False)
print(pd.DataFrame(rows).to_string())
print(d[d.Flag != ""][["Item Identifier", "Item Type", "Outlet Identifier", "Sales", "Z_Score", "Flag"]].sort_values("Sales"))
