---
seccion: "10h Billionaires, monopolies and the concentration of wealth"
id: riqueza
menu: Billionaires and monopolies
oculta: si
---
## Billionaires, monopolies and the concentration of wealth

In {{.rq-anio}}, {{.rq-n}} people owned fortunes of more than a billion dollars, adding up to {{.rq-f}} trillion dollars. In 2000 there were {{.rq-n2000}}, with {{.rq-f2000}} trillion. That wealth results from the concentration and monopolisation of the social conditions of production, and from enormous masses of surplus labour already performed. It exists, above all, in the form of shares and other titles, and its price on the stock market also anticipates surplus labour that has not yet been performed. It can be compared with labour time: divided by the average value of an hour of labour in the world ({{.rq-mu}} dollars), billionaire wealth equals {{.rq-horas}} billion hours, {{.rq-pct}} of all the surplus labour humanity produces in a year. The figure says how many hours that fortune is equivalent to today. It does not distinguish the part that comes from surplus labour already performed from the part that anticipates the future, and it changes with the stock market. The chart follows that fortune and the stock-market value of the world's ten largest corporations, which rose from {{.rq-t2000}} to {{.rq-t}} trillion dollars.
{: .llano }

[[cifra rq-n-c | billionaires in 2026 | Forbes, via Wikipedia]]
[[cifra rq-f-c | trillion dollars of wealth | Forbes]]
[[cifra rq-pct-c | of the annual mass of surplus labour, in hours | own calculation]]

[[leyenda l-riqueza]]
[[grafico c-riqueza]]

Sources: Forbes, *The World's Billionaires* (2000–2026), and the ten largest corporations by market capitalisation, via Wikipedia; average value of an hour of labour (μ̄) and gross mass of surplus labour from the map's central estimate. Own calculation.
{: .fuente }

In US non-financial corporations, about half of the price of shares ({{.rq-pa}} in {{.rq-pa-anio}}) is backed today by accumulated capital; the other half is anticipation. It is not the first time: in 1965 accumulated capital was equivalent to 62%. In 1982, with the stock market at its lowest point, it was worth more than three times what the shares were worth.
{: .llano }

Sources: Federal Reserve, *Financial Accounts of the United States* (Z.1), net worth at replacement cost (TNWMVBSNNCB) and market value of shares (NCBEILQ027S), via FRED. Own calculation.
{: .fuente }

Concentration is not limited to the top. According to the World Inequality Database, in {{.rq-wid-anio}} the richest 1% of the world's adults held {{.rq-r1}} of net wealth, the richest 10% {{.rq-r10}}, and the poorest half of humanity {{.rq-r50}}. In income, measured at purchasing power parity, the richest 10% receive {{.rq-i10}} and the poorest 50% {{.rq-i50}}. The world's 50 largest corporations, 26 headquartered in the US and 12 in China (11 of the 50 are state-owned), sold {{.rq-ing}} trillion dollars in their latest fiscal year. On the globe, the "Billionaires and monopolies" layer shows where billionaires live and where the largest corporations are headquartered, and the colours for the wealth of the richest 1% and of the poorest half show concentration by country.
{: .llano }

Sources: World Inequality Database (CC BY 4.0), personal net wealth (at market exchange rates) and pre-tax income (at purchasing power parity), adults, equal split within couples; Fortune Global 500 2026, via Wikipedia.
{: .fuente }

:::como How is it calculated?
**Billionaires.** Number and total wealth from Forbes' annual list (March or April of each year), as recorded by Wikipedia; the ten largest fortunes of 2026 and the number of billionaires by country.

**In labour time.** Wealth ÷ μ̄, the average value of an hour of labour in the world (GDP at current prices ÷ hours worked, weighted by each economy's hours; the same μ̄ that converts military spending and the criminal branch into hours), and then ÷ the gross mass of surplus labour of the year in the central estimate. For 2026 the 2025 μ̄ and mass are used. It is an equivalence with the present price of these titles, not a count of hours worked. That price brings together capital already accumulated and the capitalisation of expected profits. The second part can rise or collapse without any change in the surplus labour already performed.

**Accumulated capital and anticipation.** Net worth of US non-financial corporations at replacement cost ÷ market value of their shares, averaging the quarters published for each year ({{.rq-pa-82}} in 1982, {{.rq-pa}} in {{.rq-pa-anio}}). These are all US non-financial corporations, not the billionaires' companies. Net worth includes land and buildings at market prices: it is accumulated capital, not a direct measure of surplus labour. The full series is in [riqueza_patrimonio_acciones.csv](descargas/riqueza_patrimonio_acciones.csv).

**Monopolies.** The 50 largest corporations by revenue (Fortune Global 500 2026) and the ten largest by market capitalisation at the end of each year (third quarter for 2026). The total capitalisation of the world's listed companies comes from the World Bank.

**Concentration.** World Inequality Database: each group's share of the personal net wealth and pre-tax income of adults. For the world, wealth is converted at market exchange rates, because a property title is bought and sold on the world market; income, at purchasing power parity, because what matters is the means of life it buys in each country. At market exchange rates income inequality is greater: in {{.rq-wid-anio}} the richest 10% receive {{.rq-i10-mer}} and the poorest 50% {{.rq-i50-mer}}. Wealth figures combine surveys, tax records, national accounts and rich lists; in many countries they are estimates with wide margins.
:::
