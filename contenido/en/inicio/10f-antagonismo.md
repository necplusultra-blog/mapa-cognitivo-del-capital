---
seccion: "10f Class antagonism"
id: antagonismo
menu: Class antagonism
oculta: si
---
## Class antagonism: revolts and general strikes, 2018–2026

The reproduction of capital is also the reproduction of the capital relation and, with it, of class antagonism. The preceding series show the capital relation as a movement of magnitudes: mass of surplus labour, transfers, appropriation. This section records the points on the planet where that reproduction runs into difficulties that are expressed openly in struggle. Between {{.an-desde}} and {{.an-corte}} there were {{.an-fuertes}} strong episodes of revolt in {{.an-paises}} countries. An episode counts as strong if it had at least 100,000 people at its peak, lasted three months or more, was a national general strike, or met repression with ten or more deaths. Of these episodes, {{.an-clase}} had an explicit class content: a general strike, wages, pensions or labour legislation, or the price of the means of subsistence (fuel, transport, bread, electricity, consumption taxes). The chart counts them by year of onset.
{: .llano }

[[cifra an-fuertes-c | strong episodes of revolt, 2018–2026 | Carnegie and verified additions]]
[[cifra an-clase-c | with an explicit class content | labour or subsistence]]
[[cifra an-hg-c | national general strikes | own register]]

[[leyenda l-antag]]
[[grafico c-antag]]

Sources: Carnegie Endowment for International Peace, Global Protest Tracker (public spreadsheet downloaded on 10 December 2026); general strikes, epicentres and deaths from repression verified one by one in human-rights, trade-union and press sources (full list in the download `antagonismo_episodios.csv`; the Carnegie spreadsheet as downloaded and the additions with their sources are in the repository, in `datos_cache/carnegie/` and `datos_cache/antagonismo/`). Own calculation.
{: .fuente }

The countries that had at least one class episode account for {{.an-obreros}} million of the world's {{.an-obreros-m}} million productive proletarians in 2018, and {{.an-masa}} of the world mass of surplus labour. The figure is driven above all by India, where the trade-union centres called five national general strikes between 2019 and 2025, each with tens of millions of strikers. The episodes fall into two groups, though neither is homogeneous. **Struggles over labour** (general strikes, wages, pensions) are concentrated in economies with a relatively low rate of surplus value (median {{.an-e-trab}}): France, Argentina, Portugal, Italy, Belgium, Brazil, Nigeria; India and Greece, with high rates, are the exception. **Subsistence revolts** break out where the rate of surplus value is higher (median {{.an-e-sub}}) and the reproduction of labour power depends on subsidised or administered prices: Sudan, Iran, Kazakhstan, Sri Lanka, Lebanon, Kenya, Angola; also in Pakistan and Haiti, where the rate is lower. In this second group, natural-resource rents weigh more on average ({{.an-renta-sub}} of GDP, against {{.an-renta-trab}}), but the average is driven by a few rentier economies: the medians are {{.an-renta-sub-med}} and {{.an-renta-trab-med}}.
{: .llano }

[[tabla t-antag: Country | Strong episodes (class) | General strikes | Recorded deaths | Rate of surplus value (2018) | Value transfer (2018) | PWT rate of profit, 2013–2018]]

Sources: episodes, as above; rate of surplus value in hours and value transfer in prices of production (OECD ICIO tables), the map's central estimate; gross rate of profit from Penn World Table 11.0, (1 − labour share) × GDP ÷ capital, in percentage points. The transfer is positive if the economy receives value and negative if it cedes it.
{: .fuente }

Is the revolt preceded by a particular fall in the rate of profit? The second chart follows, in each country, the PWT rate of profit over the five years before each class episode (index 100 five years earlier) and compares it with the median of all countries over the same years. At the median, the rate of the countries in revolt falls by {{.an-tray}} over those five years, and that of all countries by {{.an-tray-m}}: revolts do not break out where the rate falls most, but against the background of a general fall. What sets these countries apart in the register is not, then, a particular fall in the rate. The differences that do appear point to each economy's place in world reproduction and to the way labour power is reproduced there; the chart suggests them, it does not demonstrate them as causes.
{: .llano }

[[leyenda l-antag-tray]]
[[grafico c-antag-tray]]

Sources: Penn World Table 11.0 (Feenstra, Inklaar and Timmer, 2015), up to 2023; episodes, as above. Own calculation.
{: .fuente }

Carnegie's database records episodes; ACLED (Armed Conflict Location & Event Data) records events: every protest and every violent demonstration reported by the local press, week by week and region by region. Between 2018 and 2025 it coded {{.an-acled-total}} protests and violent demonstrations, with {{.an-acled-muertes}} deaths from force used against protesters or in clashes. {{.an-acled-parte}} of those events took place in the {{.an-acled-n}} countries that had at least one strong episode of class content, home to {{.an-acled-pob}} of the world population in 2018. Antagonism is not exhausted by the episodes that erupt: it is a constant murmur that condenses at certain points. On the globe, countries can be coloured by the number of protests per million inhabitants, and diamonds mark the fifteen regions with most events each year.
{: .llano }

Sources: ACLED, data aggregated by week and administrative region (downloaded on 11 December 2026, up to the week of 28 November); Raleigh, Kishi and Linke (2023). ACLED's terms do not allow its data to be republished: the repository keeps only annual totals by country and the fifteen hotspots of each year (`datos_cache/acled/`), and the program `herramientas/acled.py` rebuilds them from ACLED's files, which anyone can download with a free account. Own calculation.
{: .fuente }

:::como How is it calculated?
**Episodes.** The starting point is Carnegie's *Global Protest Tracker*, which since 2017 has recorded the most significant anti-government protests in the world (1,084 in the downloaded spreadsheet). An episode is strong if it meets at least one of Pablo Jiménez Cea's four criteria: a peak of 100,000 people or more, a duration of three months or more, a national general strike, or repression with ten or more deaths. Size and duration are read from the spreadsheet (and from Carnegie's flags for large and long protests). General strikes that Carnegie does not record (India 2019, 2020 and 2022; Brazil 2019; Argentina 2024 and 2025; Nigeria 2024; Italy and Portugal 2025) and deaths from repression are added with their source, one by one.

**Explicit class content.** A general strike, or a trigger in labour (wages, pensions, labour legislation, strikes) or in the reproduction of labour power (fuel, transport, food, electricity, cost of living, subsidies, consumption taxes, austerity), according to the name and trigger recorded by Carnegie, not according to who takes part. Protests by landowning farmers, environmental protests and police protests are kept apart. Openly reactionary or pro-government mobilisations are excluded ({{.an-excl}}).

**Epicentre.** The one set by the episode's sources; otherwise, the capital recorded by Carnegie. On the globe it is drawn in that city.

**Limits.** Carnegie records protests against governments: strikes against employers only appear in the ILO series (some 40 economies with data since 2018) and in the general strikes added. Every protest database depends on what the press reports: where repression prevents visible protest, the absence of revolts is not the absence of antagonism. China hardly appears in Carnegie or the ILO data; the China Dissent Monitor (Freedom House) counted 5,343 protests in 2025, 44% more than in 2024; in the last quarter of 2025, more than half were led by workers. **ACLED.** Protests (peaceful, with police intervention or with excessive force) and violent demonstrations are added together; "mob violence" is left out, because it is not always class antagonism (it includes lynchings and communal attacks). ACLED's coverage grows over time: Asia, Africa, the Middle East and Latin America from 2018; Europe and the US from 2020; Canada and Oceania from 2021; the last year is incomplete. The share of events in countries with class episodes is therefore somewhat biased upwards in 2018 and 2019. ACLED's death figures and those of the episode register do not always match: for the Iranian episode that began in December 2025, ACLED codes some 27,600 deaths in demonstrations in 2026, while the register uses Carnegie's figure (7,000). No index of "weak links" is calculated: the cross-tabulation is shown so that it can be read.
:::

On the globe, the "Class antagonism" layer places each episode at its epicentre, distinguishes those with a class content and allows countries to be coloured by working days lost to strikes (ILO) or by protests per million inhabitants (ACLED). The flows of value, the planetary mine, war and class struggle can thus be seen together.
