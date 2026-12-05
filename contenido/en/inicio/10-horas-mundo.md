---
seccion: "10 World mass in hours"
id: horas-mundo
menu: World mass in hours
oculta: true
---
## World mass of surplus value in labour hours, 2000–{{hm-fin}}

The same criterion as for the United States, applied to {{hm-np}} economies that together account for practically all of world output and population: industry by industry in the 42 WIOD countries and, since 3 December 2026, in another 35 economies from the OECD TiM database that are not in WIOD (Pakistan, Bangladesh, Egypt, the Philippines, Viet Nam, Morocco, Thailand, Nigeria and others); and, since 5 December, with an aggregate ILO-based measurement, in all the other economies of the world with at least 50,000 employees. Those outside WIOD are measured with less information and with their limitations stated below. Up to {{hm-base}}, WIOD industry accounts. From {{.hm-base1}}, OECD industry accounts for the countries that publish them ({{hm-nocde}} in the last year), UN national accounts by industry for the surplus of Brazil and India, ILO surveys by activity section for employment and hours in Brazil, Indonesia, India, Russia, Mexico, Turkey, Cyprus and Malta, OECD employment and labour income by industry (TiM) for the surplus of China, Indonesia and Russia up to 2022, and the ILO aggregate extension for the number of employees in China. The dotted segment marks that everything after {{.hm-base0}} is chained to the WIOD level (in the 42 WIOD countries). For each country, e = pv/v with the employees of the productive industries, and the mass of surplus labour = hours of those employees × e/(1+e). The net version subtracts from surplus value the consumption of fixed capital of the market industries.

[[cifra hm-n | Productive wage earners worldwide, {{.hm-fin}} (millions) | {{.hm-base0}}: {{hm-n14}}]]
[[cifra hm-masa | Annual mass of surplus labour, gross (billion hours) | 2000: {{hm-masa0}}; {{.hm-base0}}: {{hm-masa14}}]]
[[cifra hm-masan | Mass net of depreciation (billion hours) | 2000: {{hm-masan0}}]]
[[cifra hm-e | World rate of surplus value in hours, gross and net | China contributes {{hm-cn}} of the mass; India, {{hm-in}}]]
[[cifra hm-crim | Additional surplus labour of the criminal branch and forced labour, {{.cr-anio}} (outside the central estimate) | <a href="#narco">see the criminal branch</a>]]

### World mass of surplus labour (billion hours per year)

Hours of unpaid labour that capital obtains in a year in the economies measured, which together account for most of world output. The gross line counts all surplus labour; the net line deducts the part of the new value that merely replaces worn-out machines and buildings. The gross line grows with a few dips (2009, the pandemic); the net line stagnated in 2008, fell in 2009, recovered its 2007 level in 2011, grew strongly until 2015 and has hardly grown since: it falls with the pandemic and in 2025 barely exceeds its 2018 level. The dotted segment indicates that from 2015 the figures are chained to those of 2014. To this mass must be added, in plain view, that of the criminal branch of the economy and of forced labour, which official statistics do not see: between {{.cr-tt-sb}} and {{.cr-tt-sa}} more surplus labour in {{.cr-anio}} (see ['Narco-capital and the criminal branch'](#narco)).
{: .llano }

[[leyenda l-hm]]
[[grafico c-hm]]

Sources: WIOD, Socio-Economic Accounts 2016 and national input–output tables (2000–2014); OECD: national accounts by industry (tables 6 and 7) and TiM 2025 (China, Indonesia, Russia and the 35 economies outside WIOD, 2000–2022); UN: national accounts, table 2.6 (Brazil and India); Reserve Bank of India: India KLEMS (2024); ILO (ILOSTAT): employees, employment, hours and labour share; Penn World Table 11.0: depreciation and hours. Own calculation.
{: .fuente }

<div id="rn-bloque" hidden markdown="1">

### Does the slowdown of the net mass hold up? Different estimates of depreciation in China and India

China and India contribute almost half of the world mass, and their depreciation is the most uncertain estimate in the whole measurement. Here the net mass is recalculated with five alternative estimates, changing only the depreciation of those two countries: lower and higher than the central one, the World Bank's, the median of the other countries, and that of 2018 held fixed. In all of them, the net mass grows strongly between 2000 and 2018 (by between +32% and +35%) and then grows very little: between 2018 and the last year it changes {{rn-rango}}. The slowdown is not an effect of how depreciation is estimated. Its intensity does depend on which economies are measured and on how India is measured after 2020: with only the 42 WIOD countries, the net mass hardly grows (+1.8%); if India's rate of surplus value follows the OECD TiM database (sensitivity row in ‘How much each assumption weighs’), it grows by around 5.5% (between +5.4% and +6.2%). In either case, growth collapses relative to 2000–2018.
{: .llano }

[[leyenda l-rn]]
[[grafico c-rn corto]]

Sources: WIOD, Socio-Economic Accounts 2016 and national input–output tables (2000–2014); OECD: national accounts by industry (tables 6 and 7) and TiM 2025 (China, Indonesia, Russia and the 35 economies outside WIOD, 2000–2022); UN: national accounts, table 2.6 (Brazil and India); Reserve Bank of India: India KLEMS (2024); ILO (ILOSTAT): employees, employment, hours and labour share; Penn World Table 11.0: depreciation and hours; World Bank: consumption of fixed capital (NY.ADJ.DKAP.GN.ZS). Own calculation.
{: .fuente }

[[tabla t-rn: Depreciation in China and India | 2000 | 2018 | Last year | 2000–2018 | 2018–last year]]

:::como How are these variants calculated?
Only the depreciation/GDP ratio of China and India changes; the other countries remain as in the central estimate. **Central:** Penn World Table, δ·K/Y. **PWT × 0.8 and × 1.2:** a depreciation rate 20% lower or higher. **World Bank:** consumption of fixed capital as a % of gross national income (NY.ADJ.DKAP.GN.ZS), with the last observation carried forward into subsequent years. **Median:** the median depreciation/GDP of the other countries measured in that year. **Constant from 2018:** the 2018 ratio held fixed, to isolate the effect of its subsequent increase. In all cases, r = k · depreciation/GDP × market value added / v, with the same calibration k as in the central estimate (and, for India 2015–2020, the change measured by the UN); e<sub>net</sub> = e − r; net mass = hours × e<sub>net</sub> / (1 + e<sub>net</sub>), as in the central estimate. Result: `mundo_neta_robustez.csv`.
:::

</div>

<div id="amp-bloque" hidden markdown="1">

### The economies outside WIOD: how much they weigh and how well they are measured

The 42 WIOD countries account for most of world output, but leave out a large part of the global South. Since 3 December 2026, the central estimate includes another {{amp-n}} economies measured with the same by-industry criterion using the OECD TiM database, among them Pakistan, Bangladesh, Egypt, the Philippines, Viet Nam, Morocco, Thailand, Malaysia, Argentina, South Africa, Colombia and Nigeria. In {{.amp-fin}} they contribute {{amp-obr}} million productive wage earners. Since 5 December, another {{.agr-n}} economies, all the others in the world, have been added with a coarser measurement ({{amp-total}} economies in all; see below). With all of them, the gross mass of surplus labour reaches {{amp-masa}} billion hours, against {{amp-masa42}} with only the 42 countries ({{amp-dif}}). The shape of the series does not change: the gross mass grows {{amp-b}} between 2000 and {{.amp-fin}} (42 countries: {{amp-b0}}); the net mass grows {{amp-n18}} between 2000 and 2018 (42 countries: {{amp-n18c}}) and {{amp-nf}} since 2018 (42 countries: {{amp-nfc}}). What changes is the diagnosis for recent years: with the new economies, the net mass is not strictly stagnant but grows very slowly.

These economies are measured with less information than the WIOD countries, and they should be read with their limits in view:

- **Level without an anchor.** Their rate of surplus value is not chained to a WIOD level: it is the one given by TiM and the ILO, and it depends on imputing the income of the self-employed with the average wage of the employees in their section. Where self-employment is massive and low-paid, that imputation overstates their income and understates e.
- **Data ending in 2022.** TiM runs to 2022; from 2023 the series follows the ILO labour share, modelled employees and hours, as in the extension of the central estimate.
- **Missing or incomplete data.** Where there are no ILO surveys by section, the share of employees is the modelled total; years with e out of range are interpolated within each country; Saudi Arabia and Hong Kong are left out of this measurement for having fewer than 15 valid years (Saudi Arabia enters with the aggregate measurement, below); there is no depreciation by industry, so it is attributed to capital in proportion to its value added; the block B adjustments use the median of the WIOD countries.
- **Doubtful levels.** Some economies have very high net rates of surplus value (Egypt, Morocco) or very low ones (Nigeria, Viet Nam); in Côte d'Ivoire a cap is applied (no e may exceed the maximum of the 42 countries that year). The table shows them so that they can be checked one by one.

That is why the site keeps the 42-country measurement as a contrast variant (the ‘only the 42 WIOD countries’ lines in the chart and a row in the table ‘How much each assumption weighs’).

**The rest of the world.** So that the map covers all the economies of the world, since 5 December 2026 the central estimate also includes the {{.agr-n}} economies that have no industry tables (first those of Sub-Saharan Africa, Central Asia and the Middle East; then all the others): {{.agr-ssa-n}} in Sub-Saharan Africa ({{.agr-ssa-o}} million productive wage earners), {{.agr-me-n}} in the Middle East and North Africa, with Afghanistan ({{.agr-me-o}} million), {{.agr-ac-n}} in Central Asia ({{.agr-ac-o}} million), {{.agr-al-n}} in Latin America and the Caribbean ({{.agr-al-o}} million), {{.agr-ao-n}} in East Asia and the Pacific ({{.agr-ao-o}} million), {{.agr-as-n}} in South Asia ({{.agr-as-o}} million) and {{.agr-eu-n}} in Europe ({{.agr-eu-o}} million), among them Iran, Saudi Arabia, Algeria, Kenya, Ethiopia, Iraq, Venezuela, Uzbekistan, North Korea, Sri Lanka, Guatemala, Cuba, Ecuador and Serbia. Only microstates with fewer than 50,000 employees and Kosovo, which has no ILO data, remain outside. In all they contribute {{.agr-obr}} million productive wage earners; without them, the gross mass would be {{.agr-masa77}} billion hours (the central estimate is {{.agr-dif}} larger), and the net mass would grow {{.agr-nfc}} since 2018 instead of {{.agr-nf}}. Their measurement is much coarser than that of the 77: it does not distinguish industries; the productive share of wage earners and the ratio between the by-industry rate of surplus value and the one implied by the labour share are taken from the TiM economies (those of its World Bank region when there are at least three, for the productive share); and the ILO labour share is, in these countries, a modelled estimate (in Venezuela, for example, so low that the rate of surplus value stays at the cap set by the maximum of the 42). The 77 economies measured by industry remain as a second contrast variant (lines in the chart and a row in the table ‘How much each assumption weighs’).
{: .llano }

[[leyenda l-amp]]
[[grafico c-amp corto]]

Sources: OECD, TiM 2025 (persons employed, compensation of employees and value added by industry, 2000–2022); ILO (ILOSTAT): employees and persons employed by section, weekly hours, labour share and modelled employees; Penn World Table 11.0: depreciation. For the 42 WIOD countries, the sources of the first chart in this section. Own calculation.
{: .fuente }

[[tabla t-amp: Economy | Productive wage earners (millions) | e | Net e | Surplus labour (billion h) | Source of the wage earners]]

[[tabla t-agr: Economy of aggregate measurement | Region | Productive wage earners (millions) | e | Net e | Surplus labour (billion h)]]

:::como How are the economies outside WIOD measured?
For each TiM economy not in WIOD, each year and each ISIC rev. 4 section: the share of employees s<sub>j</sub> comes from the ILO labour force surveys (a single source per country, interpolated between years); without data by section, the ILO's modelled total share. Persons employed by section are those of TiM or, where TiM lacks them, the ILO's structure by section times modelled total employment. The income of non-employees is imputed with the average wage of the employees of their section, cp<sub>j</sub> = compensation<sub>j</sub> × (1 − s<sub>j</sub>) / s<sub>j</sub>, capped at the section's value added (where TiM compensation already includes that income —because it exceeds the total labour share estimated by the ILO: Vietnam, DR Congo, Belarus, São Tomé—, it is separated with s<sub>j</sub>). With the same criterion by industry as the central estimate: v = Σ<sub>productive</sub> compensation; pv = Σ<sub>market</sub> value added − cp − v; N = Σ<sub>productive</sub> persons employed × s<sub>j</sub>; H = N × ILO weekly hours per person employed × 52. Education and health by their capitalist part, block B with the median of the WIOD countries. PWT depreciation attributed to capitalist production in proportion to its value added, r = (δK/Y) × (1 + e), because the PWT's figure includes the capital of the self-employed, massive in these economies (without this rule, Nigeria would have a negative net rate). Cap: no new economy has an e higher than the maximum of the 42 countries measured that year (it mainly affects Côte d'Ivoire); it is applied before and after the block B adjustments. Economies enter if they have at least 15 valid TiM years between 2000 and 2022 (Saudi Arabia, which enters with the aggregate measurement, and Hong Kong are left out); years with e out of range are interpolated within each country, so that the sum does not jump. After 2022, extension as in the central estimate (ILO labour share, modelled employees and hours). Main limitation: where self-employment is massive and low-income, imputing the average wage of employees overstates that income and understates e, as in India. Results: `mundo_horas_paises_ampliado.csv` (these economies, by year) and `mundo_horas_42_wiod.csv` (the variant with only the 42 countries).

**Economies of aggregate measurement (since 5 Dec. 2026).** All the economies of the World Bank classification that are not among the 77 and have at least 50,000 employees are included (those of Sub-Saharan Africa, Central Asia and the Middle East were added first; the others the same day). For each one and each year: employees = ILO modelled employees; N = employees × f, with f = productive employees / total employees, median of the TiM economies of the same World Bank region (if there are at least three) or of all; Central Asia is calibrated with the post-Soviet TiM economies —Kazakhstan, Belarus and Ukraine—, which also give its k, its hours and its δK/Y; e = k × (1 − LS) / LS, with LS = the ILO labour share (which imputes the labour income of the self-employed) and k = median, among the TiM economies, of their by-industry e divided by the e implied by their own labour share; H = N × annual hours per productive employee (median of the TiM economies); r = (PWT δK/Y) × (1 + e), or the median of the TiM economies where the PWT has no datum. Same cap on e as the TiM economies, applied before and again after the block B adjustments (rent of premises and household financial services, with the median of the WIOD countries, as in the TiM economies); in the second cap, r is rescaled with (1 + e). The ILO labour share starts in 2004: in 2000–2003 the 2004 value is used, and after its last datum the last one is repeated; modelled employees are extended in the same way; the calibration discards cases with f > 1.2 or k outside 0.1–10. Depreciation is not calibrated with the OECD/PWT ratio. Limits: no industries, f and k borrowed from other economies, labour share modelled by the ILO. Results: `mundo_horas_paises_agregados.csv`, `mundo_horas_agregados_diagnostico.csv` and `mundo_horas_77_ramas.csv` (the variant without them).
:::

</div>

### World rate of surplus value in hours: surplus labour / necessary labour

How many hours a productive wage earner in the world works for capital for each hour worked to replace his or her wage. It is almost the same at the beginning and at the end of the period (it rises until 2007 and falls until 2012): on average, world capital has not raised the degree of exploitation in this century. The mass grows because there are more wage earners, not because each one works more for capital. The net version falls, because each hour of labour sets in motion more fixed capital that has to be replaced.
{: .llano }

[[leyenda l-hme]]
[[grafico c-hme corto]]

Sources: WIOD, Socio-Economic Accounts 2016 and national input–output tables (2000–2014); OECD: national accounts by industry (tables 6 and 7) and TiM 2025 (China, Indonesia, Russia and the 35 economies outside WIOD, 2000–2022); UN: national accounts, table 2.6 (Brazil and India); Reserve Bank of India: India KLEMS (2024); ILO (ILOSTAT): employees, employment, hours and labour share; Penn World Table 11.0: depreciation and hours. Own calculation.
{: .fuente }

:::como+ How is the number of productive workers calculated?
**Criterion.** A wage earner is productive when his or her wage is money invested as capital and his or her surplus labour is converted into surplus value. That is why casual labourers count, whatever the duration of their employment, and so do agricultural wage earners when their wage is capital. Own-account (self-employed) workers do not count, nor do those who work for a wage that is a mere means of circulation: the state (except its enterprises that sell commodities for profit), non-profit institutions and employer households.

1. **2000–{{.hm-base0}} (WIOD, Socio-Economic Accounts 2016).** For each country, the employees (EMPE) and their hours (H_EMPE) of the productive industries are added up. Excluded are the circulation industries (trade G45–G47, finance and insurance K64–K66, legal, accounting and management services M69–M70, advertising M73) and those outside capitalist production (real estate L68, public administration O84, households T, extraterritorial organisations U). Education (P85) and health (Q) count only in their capitalist part: the part paid for by the state or by non-profit institutions is left out (see step 6).
2. **China.** WIOD does not distinguish employees in China. The total number of employees is taken from the ILO modelled estimates and distributed among the non-agricultural industries in proportion to their employment in WIOD: s = ILO employees / (ILO employment × (1 − WIOD agricultural share)). Productive employees are the employment of the non-agricultural productive industries × s. Chinese agriculture is almost entirely family-based and has no employees in the sources, so it does not contribute. Hours assume a 46-hour week and 50 weeks (sensitivity: 44 and 49 hours).
3. **From {{.hm-base1}}, OECD countries (national accounts table 7).** Employees (SAL) and their hours, by ISIC Rev. 4 section, with the same industry criterion. The series is chained to the WIOD level of 2014: N<sub>t</sub> = N<sub>WIOD,2014</sub> × N<sub>OECD,t</sub> / N<sub>OECD,2014</sub>; hours per employee likewise.
4. **From {{.hm-base1}}, countries without employees by industry in the OECD data: measurement by section with the ILO.** For Brazil, Indonesia, India, Russia, Mexico, Turkey, Cyprus and Malta, the labour force surveys harmonised by the ILO give the employees, their hours and their mean earnings by activity section. With a single survey per country, from the first year available from 2014 onwards (India: 2018; Russia: 2017), the productive share of employees, the weekly hours of the productive sections and the productive share of the wage bill are measured, and with them the number of productive employees, their hours and the rate of surplus value of the aggregate extension are corrected. China does not publish employees by section in the ILO data; their number and rate of surplus value are measured up to 2022 with OECD employment and labour income by industry (TiM), and thereafter follow the aggregate extension.
5. **From {{.hm-base1}}, aggregate extension (ILO).** N<sub>t</sub> = N<sub>2014</sub> × total employees<sub>t</sub> / total employees<sub>2014</sub> (ILO modelled estimates), keeping the productive share of 2014; hours per person employed follow the ILO weekly hours. **India:** WIOD counts both regular employees and casual labourers as employees; the ILO series only covers regular employees. For India, N is extended with total ILO employment times the share of workers who are not own-account workers in the official surveys (NSS 2011-12 and PLFS 2017-18 to 2023-24).
6. **Public and non-profit education and health.** The calculation is done twice, with all of education and health in and with all of it out. The central estimate combines both according to the non-capitalist share g of each country: g = (general government employment + non-profit institutions employment − public administration employment) / education and health employment, using the OECD accounts by institutional sector; outside them, the ILO surveys of public employment by activity, and where there are none, the median of the countries measured. In the United States the non-profit share according to the BLS is added. Necessary hours, surplus-labour hours and employees are combined as (1 − g) × ‘in’ + g × ‘out’. The shares are in `mundo_horas_parte_publica.csv`. Employees of state enterprises that sell commodities for profit count as productive: their wage is capital.
7. **Economies outside WIOD.** The 35 TiM economies are measured by section with the OECD TiM database and the ILO, and all the other economies of the world, without industry tables, with an aggregate ILO-based measurement; both methods are described in the drop-down ‘How are the economies outside WIOD measured?’ (below).
8. The world total is the sum of the countries. The source for each country and year is in [mundo_horas_paises.csv](descargas/).
:::

:::como+ How is the world mass of surplus value calculated?
1. **Variable capital (v):** compensation of the employees of the productive industries (WIOD: COMP; OECD: D1).
2. **Surplus value (pv):** gross value added of the market industries (all except L68, O84, T, U and the non-capitalist part of education and health) − labour income imputed to own-account workers − v. That income is LAB − COMP in WIOD and, in the OECD data, non-employees × mean compensation per employee in the same section. The wages of the circulation industries remain within pv: they are deductions from the total mass of surplus value.
3. **Rate of surplus value:** e = pv/v, in national currency (with two adjustments from the section [what counts as surplus value](#supuestos): e' = e + (B3 − B4) · (1 + e + cp/v), where B3 adds the rent that the market industries pay for premises and offices (surplus value produced and ceded to landed property) and B4 subtracts the financial services that households pay for out of their wages (surplus value displaced from the wage), both as shares of market value added; floor of 0.01), so that no currency conversion is needed. From 2015, e is chained to the WIOD level of 2014 with the change measured by industry in the OECD data (table 6) or, where there is none, with the ILO labour share: e<sub>t</sub> = e<sub>2014</sub> × [(1 − LS<sub>t</sub>)/LS<sub>t</sub>] / [(1 − LS<sub>2014</sub>)/LS<sub>2014</sub>]. In Brazil (2015–2020) and India (2015–2022), e is measured industry by industry with the UN national accounts (table 2.6: compensation, mixed income and value added by section) and chained in the same way; in India, the labour income of the self-employed comes from the India KLEMS labour share. In China, Indonesia and Russia (2015–2022), e is measured industry by industry with OECD employment and labour income by industry (TiM 2025, consistent with its world tables) and chained in the same way; in Indonesia and Russia, the income of the self-employed is imputed with the average wage of the employees of each section (ILO). India is measured with the UN and India KLEMS up to 2022 (see methodology §11); its TiM variant for 2020–2022 appears as a sensitivity. In the other countries measured by section with the ILO (and in Brazil after 2020 and India after 2022, re-anchored in the last year measured), 1 + e<sub>t</sub> is multiplied by q<sub>b</sub>/q<sub>t</sub>, where q is the productive share of the wage bill: if the productive wage bill grows, v grows and e falls.
4. **Net version:** e<sub>net</sub> = e − r, with r = consumption of fixed capital of the market industries / v. In the OECD data it is measured by industry (P51C). Where there is no measurement, r = (PWT δ·K/Y) × (1 + e): the depreciation of the whole economy is distributed in proportion to value added, and capital is assigned the share of its own value added, v + pv (not the wear and tear of the means of own-account workers, which are not capital; the previous rule, over all market value added, appears in the sensitivity table). In the 42 WIOD countries it is calibrated with the country's own 2014 OECD/PWT ratio or, outside the OECD, with the median of those ratios ({{hm-kmed}}), because PWT depreciation includes dwellings and public capital; in the economies outside WIOD it is not calibrated (see their own drop-down).
5. **Mass in hours:** surplus labour = H × e / (1 + e) for each country, summed over all of them. The world rate in hours is Σ surplus labour / Σ necessary labour. Observations for the WIOD years with e outside (0, 8) are excluded because of data anomalies: {{hm-excl}}.
:::

### The largest centres of surplus labour, {{.hm-fin}}

The countries where most surplus labour is produced. China and India together account for almost half of the total.
{: .llano }

[[tabla t-hm: Country | Productive wage earners (millions) | Gross e | Net e | Gross surplus labour (billion hours) | % of total | Source of the wage earners]]

### How much each assumption weighs (central estimate, with China)

Each row changes a single assumption relative to the central estimate. The rows marked as contrast are not alternative readings of the adopted criterion: they show how much the casual labourers of India and the agricultural wage labour of India and China weigh in the world mass.
{: .nota }

Each row changes a single assumption and shows how much the total changes. It serves to tell which figures are firm and which depend on decisions.
{: .llano }

[[tabla t-hms: Year | Case | Surplus labour (billion hours) | Productive wage earners (millions) | Difference | Note]]

:::como Diagnostics of the OECD–WIOD splice in 2014
If the two sources measure the same thing, the 2014 ratios should be close to 1. WIOD sets the level; the OECD only supplies the subsequent change. The column ‘r PWT’ is Penn World Table depreciation without calibration: its distance from ‘r OECD’ is what the calibration corrects.

[[tabla t-hmd: Country | e WIOD | e OECD | Employees OECD/WIOD | Hours OECD/WIOD | r PWT | r OECD | Last OECD year]]
:::

Caveats: the figures after 2014 are chained, not newly measured levels; in the OECD countries the change is indeed measured by industry. China is an estimate. There is no within-industry correction at the world scale. The world sum counts hours of exploited labour, not abstract labour time of the world market: according to Marx, the more productive national labour counts on the world market as more intensive labour, and that weighting is left for the transformation phase. Because of differences in definition, the e of the United States here does not coincide with that of the United States section.
{: .nota }
