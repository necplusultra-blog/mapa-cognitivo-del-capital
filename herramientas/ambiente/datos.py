# Arma datos_cache/ambiente/ (relaves, bosques, agua, río Doce) desde la cronología de WISE, las tablas de Our World in Data y Natural Earth.
import csv,gzip,json,math,collections
import sys; D='datos_cache/ambiente/'; F=sys.argv[1] if len(sys.argv)>1 else 'datos_brutos'   # carpeta con los CSV de OWID y el GeoJSON de ríos
# fecha|nombre|pais|lat|lon|empresa|mineral|millones de m3 (o t)|muertos y desaparecidos|tipo|nota
T='''1960-08-17|La Luciana (Reocín)|ESP|43.34|-4.09|Real Compañía Asturiana de Minas|zinc y plomo|0.1|18|relave|
1962-09-26|Huogudu (Gejiu, Yunnan)|CHN|23.36|103.16|Yunnan Tin|estaño|3.68|171|relave|3,3 de relaves y 0,38 de agua
1965-03-28|El Cobre (Nogales)|CHL|-32.65|-71.16||cobre|2.25|200|relave|dos tranques: 1,9 y 0,35; «más de 200» muertos
1966-05-01|Mir (Zgorigrad)|BGR|43.18|23.51||plomo, zinc y cobre|0.45|488|relave|
1966-10-21|Aberfan (Gales)|GBR|51.695|-3.35||carbón|0.162|144|escombrera|
1967-03-01|Fort Meade (Florida)|USA|27.75|-81.80|Mobil Chemical|fosfato|2.05||relave|0,25 de lodos y 1,8 de agua; día no informado
1967-09-13|Iwiny|POL|51.20|15.70||cobre|4.6|18|relave|
1970-09-25|Mufulira|ZMB|-12.53|28.23||cobre|1|89|relave|cerca de 1 millón de toneladas; la fuente da sólo el año
1971-10-30|Certeju de Sus|ROU|45.98|22.97||oro|0.3|89|relave|
1971-12-03|Fort Meade (Florida)|USA|27.76|-81.77|Cities Service|fosfato|9||relave|agua con arcilla
1972-02-26|Buffalo Creek (Virginia Occidental)|USA|37.80|-81.66|Pittston Coal|carbón|0.5|125|relave|
1974-01-21|Valja Fundata (Majdanpek)|SRB|44.41|21.95|RTB|cobre|7||relave|toneladas
1974-11-11|Bafokeng|ZAF|-25.50|27.15||platino|3|12|relave|
1980-10-13|Tyrone (Nuevo México)|USA|32.64|-108.36|Phelps Dodge|cobre|2||relave|
1981-01-20|Lebedinsky|RUS|51.22|37.68||hierro|3.5||relave|
1982-11-08|Sipalay (Negros Occidental)|PHL|9.80|122.45|Marinduque Mining|cobre|28||relave|toneladas
1985-07-19|Stava (Trento)|ITA|46.31|11.50|Prealpi Mineraria|fluorita|0.2|268|relave|
1985-08-25|Niujiaolong (Hunan)|CHN|25.77|113.17|Shizhuyuan|cobre|0.73|49|relave|
1986-04-30|Huangmeishan (Anhui)|CHN|31.65|118.60||hierro||19|relave|la fuente da sólo el año
1988-04-30|Jinduicheng (Shaanxi)|CHN|34.33|109.95||molibdeno|0.7|20|relave|cerca de 20 muertos
1992-01-01|Padcal (Benguet)|PHL|16.28|120.63|Philex Mining|cobre|80||relave|toneladas; día no informado
1994-02-14|Olympic Dam|AUS|-30.44|136.88|WMC|cobre y uranio|5||filtración|hasta 5 millones de m3 de agua contaminada al subsuelo
1994-02-22|Merriespruit|ZAF|-28.13|26.86|Harmony Gold|oro|0.6|17|relave|
1994-07-13|Longjiaoshan (Hubei)|CHN|29.88|115.07|Daye Nonferrous Metals|cobre||31|relave|la cronología lo anota también en 1997 con 28 muertos; se cuenta una vez
1994-10-02|Payne Creek (Florida)|USA|27.66|-81.95|IMC-Agrico|fosfato|6.8||relave|agua
1994-11-19|Hopewell (Florida)|USA|27.90|-82.07|IMC-Agrico|fosfato|1.9||relave|agua
1995-08-19|Omai|GUY|5.45|-58.75|Cambior|oro|4.2||relave|lodo con cianuro
1995-09-02|Placer (Surigao del Norte)|PHL|9.66|125.60|Manila Mining|oro|0.05|12|relave|
1996-03-24|Marcopper (Marinduque)|PHL|13.46|122.00|Placer Dome|cobre|1.6||relave|
1998-04-25|Aznalcóllar|ESP|37.50|-6.25|Boliden|zinc, plomo y cobre|4.5||relave|entre 4 y 5
1999-08-09|Toledo (Cebú)|PHL|10.33|123.70||cobre|5.7||relave|
2000-09-08|Aitik|SWE|67.07|20.95|Boliden|cobre|2.5||relave|agua
2000-10-18|Dachang (Guangxi)|CHN|24.84|107.58||estaño||28|relave|
2006-04-30|Miliang (Shaanxi)|CHN|33.35|109.20|Zhen'an Gold|oro||17|relave|
2007-01-10|Miraí (Minas Gerais)|BRA|-21.20|-42.61|Mineração Rio Pomba Cataguases|bauxita|2||relave|
2007-11-25|Haicheng (Liaoning)|CHN|40.75|122.85|Xiyang|hierro||13|relave|10 muertos y 3 desaparecidos
2008-09-08|Taoshi (Shanxi)|CHN|35.90|111.57|Tashan|hierro|0.19|277|relave|
2008-12-22|Kingston (Tennessee)|USA|35.91|-84.51|TVA|ceniza de carbón|4.1||relave|
2009-08-29|Karamken (Magadán)|RUS|60.25|151.05||oro|1.15|1|relave|1 de agua y 0,15 de relaves
2010-09-21|Yinyan (Guangdong)|CHN|22.35|111.10|Zijin Mining|estaño||22|relave|
2010-10-04|Kolontár (Ajka)|HUN|47.09|17.49|MAL|bauxita|0.7|10|relave|lodo rojo cáustico
2012-08-01|Padcal (Benguet)|PHL|16.28|120.63|Philex Mining|cobre y oro|20.6||relave|toneladas
2014-08-04|Mount Polley (Columbia Británica)|CAN|52.51|-121.60|Imperial Metals|cobre y oro|24.4||relave|7,3 de relaves, 10,6 de agua y 6,5 de agua intersticial
2015-11-05|Mariana (Fundão)|BRA|-20.206|-43.465|Samarco (Vale y BHP)|hierro|32|19|relave|17 muertos y 2 desaparecidos
2015-11-21|Hpakant|MMR|25.61|96.31||jade||113|escombrera|al menos
2015-12-14|Hpakant|MMR|25.63|96.28|Tun Tauk Zabu|jade||21|escombrera|1 muerto y cerca de 20 desaparecidos
2016-08-08|Dahegou (Henan)|CHN|34.70|112.10|Xiangjiang Wanji|bauxita|2||relave|
2016-12-28|Hpakant|MMR|25.66|96.33|Jade Palace|jade||50|escombrera|cerca de 50 desaparecidos
2017-08-28|Jharsuguda (Odisha)|IND|21.80|84.03||ceniza (aluminio)|2.5||relave|
2018-03-09|Cadia (Nueva Gales del Sur)|AUS|-33.46|149.00|Newcrest|oro y cobre|1.33||relave|
2019-01-25|Brumadinho|BRA|-20.119|-44.121|Vale|hierro|12|270|relave|WISE: 267 muertos y varios desaparecidos; recuento oficial: 270; las familias cuentan 272
2019-04-22|Hpakant|MMR|25.60|96.35||jade||57|escombrera|3 muertos y 54 desaparecidos
2020-03-28|Yichun Luming (Heilongjiang)|CHN|47.35|128.60|China Railway Resources|molibdeno|2.53||relave|
2020-07-02|Hpakant|MMR|25.65|96.30||jade||126|escombrera|al menos
2022-09-11|Jagersfontein|ZAF|-29.77|25.43|Stargems|diamantes|5.04|3|relave|2 muertos y 1 desaparecido
2022-11-07|Williamson|TZA|-3.52|33.60|Petra Diamonds|diamantes|12.8||relave|agua y relaves
2024-01-25|Lone Khin (Hpakant)|MMR|25.66|96.27|111 Jade Mining|jade|3||relave|
2024-05-12|Hpakant|MMR|25.59|96.29||jade||25|escombrera|desaparecidos
2024-06-24|Eagle Gold (Yukón)|CAN|64.03|-135.85|Victoria Gold|oro|5.946||pila de lixiviación|
2025-01-13|Hpakant|MMR|25.62|96.36||jade||12|escombrera|12 cuerpos recuperados; se temían más de 50 muertos'''
L=[x.split('|') for x in T.split('\n')]; assert all(len(x)==11 for x in L)
with open(D+'relaves_wise.csv','w',newline='',encoding='utf-8') as f:
    w=csv.writer(f); w.writerow('fecha,lugar,pais,lat,lon,empresa,mineral,volumen_millones,muertos_y_desaparecidos,tipo,nota'.split(',')); w.writerows(L)
print(len(L),'casos; muertos',sum(int(x[8] or 0) for x in L),'; volumen',round(sum(float(x[7] or 0) for x in L),1),'; sin volumen',sum(not x[7] for x in L))
# bosques
R=list(csv.DictReader(open(F+'/owid_tree-cover-loss-by-dominant-driver.csv'))); K={'permanent_agriculture':'agricultura_ha','hard_commodities':'mineria_energia_ha','settlements__and__infrastructure':'urbanizacion_ha','shifting_cultivation':'cultivo_itinerante_ha','logging':'tala_ha','wildfire':'incendios_ha','other_natural_disturbances':'otras_naturales_ha'}
with gzip.open(D+'bosques_gfw.csv.gz','wt',newline='',encoding='utf-8') as f:
    w=csv.writer(f); w.writerow(['pais','anio',*K.values()])
    for x in R:
        c=x['code']
        if len(c)==3 or c=='OWID_WRL': w.writerow(['MUNDO' if c=='OWID_WRL' else c,x['year'],*[round(float(x['tree_cover_loss_ha__category_'+k] or 0)) for k in K]])
R=list(csv.DictReader(open(F+'/owid_net-deforestation-in-trade.csv')))
with gzip.open(D+'bosques_comercio.csv.gz','wt',newline='',encoding='utf-8') as f:
    w=csv.writer(f); w.writerow(['pais','anio','deforestacion_neta_comercio_ha'])
    for x in R:
        if len(x['code'])==3: w.writerow([x['code'],x['year'],round(float(x['net_traded_deforestation_ha'] or 0))])
R=list(csv.DictReader(open(F+'/owid_freshwater-withdrawals-as-a-share-of-internal-resources.csv')))
with open(D+'agua_fao.csv','w',newline='',encoding='utf-8') as f:
    w=csv.writer(f); w.writerow(['pais','anio','estres_hidrico_pct'])
    for x in R:
        c=x['code']
        if (len(c)==3 or c=='OWID_WRL') and x['_6_4_2__er_h2o_stress__no_breakdown']: w.writerow(['MUNDO' if c=='OWID_WRL' else c,x['year'],x['_6_4_2__er_h2o_stress__no_breakdown']])
# el camino del lodo: arroyos Santarém, Gualaxo do Norte y Carmo (trazado aproximado) y el río Doce (Natural Earth) hasta el mar
d=json.load(open(F+'/ne_10m_rivers_lake_centerlines.geojson')); r=[f for f in d['features'] if f['properties'].get('name')=='Doce' and f['properties'].get('rivernum')==515][0]['geometry']['coordinates']
r=[tuple(p[:2]) for l in sorted(r,key=lambda l:l[0][0]) for p in l]; a=[(-43.465,-20.206),(-43.418,-20.237),(-43.36,-20.272),(-43.28,-20.283),(-43.19,-20.305),(-43.11,-20.285),(-43.04,-20.283),(-42.97,-20.275)]
i=min(range(len(r)),key=lambda i:math.hypot(r[i][0]-a[-1][0],r[i][1]-a[-1][1])); print('unión',i,r[i]); c=a+r[i+1:]
km=[0]
for p,q in zip(c,c[1:]): km.append(km[-1]+math.hypot((q[0]-p[0])*math.cos(math.radians(20)),q[1]-p[1])*111.2)
print('km trazados',km[-1],c[-1]); can=(-42.86,-20.21); j=min(range(len(c)),key=lambda i:math.hypot(c[i][0]-can[0],c[i][1]-can[1])); print('Candonga km',km[j],c[j])
with open(D+'rio_doce.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['lon','lat','km_trazado']); w.writerows([[round(p[0],4),round(p[1],4),round(k,1)] for p,k in zip(c,km)])
