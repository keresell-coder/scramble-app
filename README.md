# VM 2026 Scramble

Frittstående scorekort-app for en 4-manns scramble-runde. Ren HTML/CSS/JS
uten byggetrinn og uten server — all data ligger i telefonens `localStorage`.

## Bruk

- 18 hull, par 3/4/5 per hull (redigerbart per hull, standard er par 4).
- Velg hvilken spiller sitt utslag som telte på hullet (kun én per hull).
- Registrer laget sitt totale antall slag på hullet.
- Appen viser fortløpende +/- par, totalt antall slag, og hvor mange
  tellende utslag hver spiller har (minst 2 per spiller i løpet av runden
  er regelen for scramble-formatet — appen varsler hvis noen ligger under
  når runden er ferdigspilt, men stopper deg ikke underveis).

## Kjøre lokalt og legge til på iPhone

1. Stå i denne mappen og start en enkel lokal server, f.eks.:

   ```bash
   python3 -m http.server 8780
   ```

2. Finn maskinens lokale IP (samme wifi som iPhonen), f.eks. `192.168.1.23`,
   og åpne `http://192.168.1.23:8780` i **Safari** på iPhonen.
3. Trykk **Del**-ikonet → **Legg til på Hjem-skjerm**. Appen får eget ikon
   og åpner i fullskjerm som en vanlig app, og virker offline etter første
   åpning (service worker cacher alt).

Scorekortet lagres i telefonens nettleserlager — det følger ikke med hvis du
sletter appen fra hjem-skjermen eller tømmer Safari-data.
