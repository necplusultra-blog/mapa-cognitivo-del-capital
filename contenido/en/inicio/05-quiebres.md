---
seccion: "05 Endogenous breaks"
id: quiebres
menu: Endogenous breaks
---
## Endogenous breaks

How many specifications detect a break in trend in each year. No break point is fixed in advance.

The detector is a statistical procedure. It divides the series of each measurement into segments, fits to each one the straight line that follows it best and notes the years in which one ends and another begins. Each bar counts how many measurements show a change of course in that year. The tall bars say that many measurements turn at the same time, which is to be expected: they all come from the same accounts.
{: .llano }

[[grafico c-quiebres corto]]

Sources: BEA: national accounts (NIPA), GDP by industry and fixed assets; BLS: establishment survey (CES, via FRED). Own break detector applied to the 288 specifications (Bai and Perron, 1998; 2003).
{: .fuente }

### Breaks, or one year’s resemblance to the next?

One year’s rate of profit closely resembles that of the year before. In series of that kind, the detector finds breaks even when there are none. To see how much that effect weighs, it was applied to thousands of simulated series with the same resemblance and without any break: it finds {{.cx-sin}} per series, almost as many as in the real ones ({{.cx-obs}}). That is why these years describe the shape of the curves but do not prove a change of epoch.
{: .llano }

[[tabla t-cx-sens: Configuration | Breaks per specification | In simulated series without any | Most frequent years (no. of specifications)]]

Sources: those of the previous chart; own simulation. The full test is in the [methodology](metodologia.html#objeciones).
{: .fuente }

:::como How are the breaks calculated?
Piecewise linear trends are fitted to each specification, with up to 5 breaks and a minimum segment length of h years, by dynamic programming (as in Bai and Perron, 2003). The number of breaks m is chosen by minimising BIC = n·ln(RSS/n) + k·ln(n), with k = 3m + 2. The chart adds up, year by year, how many specifications place a break in that year (baseline configuration: h = 8, BIC). The table repeats the calculation with h = 6 and h = 10, and with the more demanding LWZ criterion.

The simulated series follow y<sub>t</sub> = ρ·y<sub>t−1</sub> + error, with the ρ of each specification (median: {{.cx-persist}}), with no trend and no breaks. The BIC criterion assumes that errors are independent from one year to the next; when they are not, it finds too many breaks (Nunes, Newbold and Kuan, 1996).
:::
