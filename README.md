# Supermarket Sales Analysis Dashboard (V.2)

> Part of the portfolio of **Abdulazeem Shaikh** · [Portfolio & CV](https://lscmdigital.org/about/) · [LSCM Digital](https://lscmdigital.org) · [All projects](https://github.com/Fishcake-ui)

**Stack:** HTML, CSS, JavaScript, D3 v7 · Python (pandas, NumPy, SciPy)  
**Methods:** ANOVA with effect sizes, correlation testing, distribution and outlier analysis, 95% confidence intervals

An interactive dashboard for the BlinkIT supermarket dataset (8,523 product records, 10 outlets). It answers the four objectives in the Sapphire IQ project brief and backs each answer with statistical tests. Despite the repository name, this is a different dataset from the [Supermart Grocery Sales Dashboard](https://github.com/Fishcake-ui/supermart-grocery-dashboard).

## Key findings

- **Totals:** sales of ₹12.02 lakh, an average of ₹140.99 per record, average visibility 0.0661 (0.0705 excluding zero values).
- **Categories:** the top four (Fruits and Vegetables, Snack Foods, Household, Frozen Foods) bring 50.6% of sales. Fruits and Vegetables is highest and Seafood lowest.
- **Sales behaves like item price:** the same item has almost the same Sales value in every outlet (median variation 0.8%, against 44% across all records).
- **Outlet totals follow assortment size:** an outlet's total sales correlate 0.999 with its number of records. Outlet type and location tier make no difference to average sales (ANOVA p = 0.88 and 0.98).
- **Visibility has no link to sales** (Pearson r = -0.001, p = 0.90).
- **Distribution:** nearly symmetric and flat (skewness 0.13, excess kurtosis -0.89). No record is an outlier by the 1.5 × IQR rule; 13 high-priced records lie beyond 2 standard deviations.
- **Category averages differ** (ANOVA p < 0.001), but category explains only about 1% of the variation (eta squared 0.013).

## Dashboard sections

| Section | Brief objective | Analysis |
|---|---|---|
| 1 | Overall sales performance | Total sales, average per record, average visibility, price check, visibility histogram |
| 2 | Category and sales comparison | Top 4 vs rest, category ranking, outlet type totals with records and averages |
| 3 | Outlet performance and relationships | Outlet sales split Low Fat / Regular, category share by outlet type, visibility vs sales (deciles and heat map) |
| 4 | Statistical analysis | Mean, median, min, max, SD, CV, IQR, histogram, unusual records, average by category / outlet type / tier with 95% confidence intervals |

Filters for outlet type, location tier and fat content update every chart; the tests use the full sample.

## Data cleaning and caveats

- Fat labels standardised: `LF` and `low fat` to Low Fat, `reg` to Regular. Non-food categories are all labelled Low Fat.
- 526 records have visibility of exactly 0 (a data error); they are kept in totals and flagged.
- Outlet Size is inconsistent for OUT010, OUT017 and OUT045 and is not used.
- Item Weight is missing for 1,463 records and is not used.
- The currency is not stated in the file; ₹ is assumed.

## Repository layout

```
index.html         the dashboard
ss.css             styles
ss-core.js         formatting helpers and all calculations
ss-draw.js         charts and tables (D3 v7)
dash-shim.js       small runtime that loads the data and redraws on filter changes
data/              original Excel file and the cleaned CSV the page reads
outputs/stats.json results of the statistical tests
analysis/stats.py  Python script: cleaning and all tests
Project_Brief.pdf  the original project brief
```

## Run it

```bash
python -m http.server 8000
# open http://localhost:8000
```

Or publish with **GitHub Pages**: Settings, Pages, Deploy from branch, `main`, `/ (root)`.

To regenerate the statistics:

```bash
pip install pandas numpy scipy openpyxl
python analysis/stats.py data/Supermarket_Sales_Analysis_Dashboard_V2.xlsx outputs
mv outputs/supermarket_clean.csv data/
```

## About the author

**Abdulazeem Shaikh**, Logistics Systems Developer and Student Researcher. BBA Logistics and Supply Chain Management, Symbiosis Skills and Professional University, Pune (2025 to 2028). Founder of [LSCM Digital](https://lscmdigital.org). Lean Six Sigma Master Black Belt.

- Portfolio and CV: [lscmdigital.org/about](https://lscmdigital.org/about/)
- LinkedIn: [abdulazeem-shaikh](https://www.linkedin.com/in/abdulazeem-shaikh)
- Email: abdulazeem.shaikh@lscmdigital.org

Built in December 2026 for a Sapphire IQ Business Analytics internship project brief.
