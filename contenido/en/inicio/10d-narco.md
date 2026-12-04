---
seccion: "10d Narco-capital"
id: narco
menu: Narco-capital
---
## Narco-capital: cocaine and synthetic drugs

A whole branch of the capitalist division of social labour, the one that prevailing legality declares criminal, employs labour power paid below its cost of subsistence, and even slave labour. Since the value of a commodity does not depend on whether it was produced by workers with rights or by forced labour, but on socially necessary labour time, that branch is a source of surplus labour (Jiménez Cea, 2026; Márquez Covarrubias, 2023). This section tries to measure how much it weighs under the rules of the map, separating two things that appear together in money: the **surplus labour that is produced** in cultivation, processing and transport, and the **rent that is appropriated** thanks to prohibition, which is paid out of consumers' wages and incomes and enters the formal economy through money laundering. These are declared scenarios, with their assumptions in view; they do not enter the central estimate.
{: .llano }

The result has two scales. On the world scale, the surplus labour produced in the circuit of cocaine and of Mexican synthetics is very small: between {{.nc-sp-b}} and {{.nc-sp-a}} of the world mass of surplus labour in {{.nc-anio}}. The rent of prohibition is much larger: it is equivalent to between {{.nc-rp-b}} and {{.nc-rp-a}} of the world mass, or to {{.nc-pp-b}}–{{.nc-pp-a}} if it is treated as if it were produced. On the national scale, the weight changes by orders of magnitude: the cocaine income captured by Colombian organisations is equivalent to about {{.nc-col-b}} of Colombia's mass of surplus labour (the surplus labour produced by the coca labourers, to between {{.nc-colp-b}} and {{.nc-colp-a}}), and the export revenues of the Mexican cartels to between {{.nc-mex-b}} and {{.nc-mex-a}} of Mexico's. The power of this branch is not explained by the hours it exploits, but by the mass of money it appropriates without producing it and which, once laundered, becomes capital in the formal economy.
{: .llano }

| Result ({{.nc-anio}}) | Low scenario | High scenario |
|---|---|---|
| Hours of productive labour (millions) | {{.nc-h-b}} | {{.nc-h-a}} |
| Surplus labour produced (million hours) | {{.nc-s-b}} | {{.nc-s-a}} |
| Average rate of surplus value | {{.nc-e-b}} | {{.nc-e-a}} |
| Share of the world mass of surplus labour | {{.nc-sp-b}} | {{.nc-sp-a}} |
| Retail value (billion dollars) | {{.nc-men-b}} | {{.nc-men-a}} |
| Value produced by productive labour (billion dollars) | {{.nc-vp-b}} | {{.nc-vp-a}} |
| Rent of prohibition (billion dollars) | {{.nc-r-b}} | {{.nc-r-a}} |
| Rent in world-market hours (millions) | {{.nc-rh-b}} | {{.nc-rh-a}} |
| Rent, share of the world mass | {{.nc-rp-b}} | {{.nc-rp-a}} |
| Variant: rent treated as produced, share of the world mass | {{.nc-pp-b}} | {{.nc-pp-a}} |
| Colombia: income captured / national mass of surplus labour | {{.nc-col-b}} | {{.nc-col-a}} |
| Colombia: surplus labour produced / national mass | {{.nc-colp-b}} | {{.nc-colp-a}} |
| Mexico: export revenues / national mass of surplus labour | {{.nc-mex-b}} | {{.nc-mex-a}} |
| Mexico: surplus labour produced / national mass | {{.nc-mexp-b}} | {{.nc-mexp-a}} |

Sources: UNODC-SIMCI (2024), DEVIDA (2024) and UNODC (2025): coca hectares; Mejía and Rico (2011): labour days per hectare; Prieto-Curiel, Campedelli and Hope (2023): members of the Mexican cartels; Midgette et al. (2019), EMCDDA and Europol (2019, 2022): retail value in the US and the EU; Tobón and Mejía (2026): income captured in Colombia; Kilmer et al. (2010): export revenues of the Mexican cartels; World Bank and Penn World Table 11.0: GDP and hours worked; for rates of surplus value and national masses, the central estimate of the map. Our own assumptions are stated in the calculation. Own calculation.
{: .fuente }

:::como How is it calculated?
**Criterion** (the author's decisions, 3 December 2026). Productive: wage-earning labourers in coca cultivation (raspachines), processing work in laboratories, and transport. Unproductive: retail dealing, hitmen, ‘protection’ and money laundering. Self-employed coca farmers do not form surplus value (the same rule as for the self-employed in the world mass). Slave and forced labour does form surplus value: its wage is the meagre means of subsistence given by its captors; it enters the high scenario for the rate of surplus value.

**Surplus labour produced.** For Colombia, Peru and Bolivia: coca hectares (2023) × labour days per hectare (low 97, Mejía and Rico, 2011; high 150, an assumption based on today's higher yields) × 8 hours × wage-earning share of labour days (0.4–0.7, assumption) × (1 + processing into paste, base and hydrochloride: 0.2–0.4 of cultivation labour, assumption). For Mexico: active cartel members (160,000–185,000) × share in productive labour, in synthetics laboratories, processing and transport (0.3–0.5, assumption) × 2,500–2,900 hours a year (assumption). Surplus labour = hours × e/(1 + e), with e equal to that of each country in the central estimate (low scenario) or at least 4 (high scenario: subsistence wage or forced labour).

**Rent of prohibition.** Retail value of cocaine and synthetics (methamphetamine, amphetamine) in the US and the EU, multiplied by a factor of 1.25–1.6 for the rest of the world (assumption). The value produced by the productive labour of the circuit (hours × GDP per hour of the producing country) is subtracted. What remains is rent: surplus value appropriated, not produced, paid out of consumers' wages and incomes. It is converted into hours with μ̄ = {{.nc-mu}} dollars per hour, the average monetary expression of an hour of labour in the economies of the world mass, weighted by their productive hours. The non-central variant adds that rent to the surplus labour produced, as if all of it had been produced.

**National scale.** The income captured in Colombia (16.5 billion dollars in 2024, 4.4% of GDP; Tobón and Mejía, 2026) and the export revenues of the Mexican cartels (6.2 billion, RAND's best estimate for 2011, to 29 billion, the highest of the published estimates) are converted into hours with each country's GDP per hour and compared with its mass of surplus labour in the central estimate.

**Limits.** All figures on drug trafficking are indirect estimates, with wide ranges. The rent is distributed along the whole chain: a large part stays with distributors in the US and Europe, not with Latin American producers. Cannabis, heroin and fentanyl, synthetics production outside Mexico and laundering work are left out. Since 2014, EU countries include drug trafficking in their GDP, so a small part of this rent is already in the central world mass. Illegal mining will be the next branch to be measured. Results: `narco_escenarios.csv` and `narco_parametros.csv`.
:::
