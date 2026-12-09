# Biblioteca SOS Caldaie

La biblioteca pubblica permette la ricerca per parole chiave e filtri. Ogni scheda rimanda alla fonte e mantiene un indirizzo condivisibile.

https://gianbenve95.github.io/soscaldaie-portale/

| Raccolta | Edizione del 9 dicembre 2026 | Destinazione |
| --- | ---: | --- |
| Articoli | 2.911 | Record dell’editore con DOI, citazione RIS |
| Strumenti | 3.214 | Sorgente Modelica a revisione fissa e script .mos |
| Risorse | 3.704 | Un archivio TMYx per coppia Paese/stazione WMO |

Le fonti, le condizioni di accesso e le licenze sono indicate in [fonti.html](docs/fonti.html). Le quattro guide ARERA, i registri regionali e i sei calcolatori utilizzabili nel browser sono aggiuntivi. L'unico spazio promozionale dell'edizione è un’autopromozione SOS Caldaie. Il motore elabora le interrogazioni sul dispositivo.

## Esecuzione locale

```sh
python3 -m http.server 8000 --directory docs
```

Per integrare la biblioteca in un sito statico, copiare il contenuto di `docs` in una directory servita dal sito. Link, schede, script ed esportazioni utilizzano percorsi relativi. L'indice si apre da `index.html`. I conteggi e gli SHA-256 dei tre cataloghi si trovano in `docs/edizione.json`.

## Dati e verifiche

Lo script `scripts/catalogo.py` accetta `articoli`, `strumenti` oppure `risorse`. Scrive i JSON in `docs/dati`. La variabile `SOS_SOURCE_CACHE` deve puntare a una directory contenente i sorgenti seguenti.

- `buildings/` dal repository lbl-srg/modelica-buildings, commit `ad48324b74e9751e2e49dac5fe3c4dcb546755a2`.
- `aix/` dal repository RWTH-EBC/AixLib, commit `9c91fd3fd26a804891d7fe5404c2125b1dc9d000`.
- `region.kml` dall’[indice europeo Climate.OneBuilding](https://climate.onebuilding.org/sources/Region6_Europe_TMYx_EPW_Processing_locations.kml).
- Per gli articoli lo script interroga Crossref e memorizza le pagine del risultato. Un aggiornamento successivo del registro bibliografico può cambiare l’ordine o i metadati dei risultati.

`scripts/verifica-fonti.py docs/dati` controlla ogni URL, l'unicità e la dichiarazione di ogni componente nel relativo file Modelica. I test Chromium controllano ricerca, paginazione, calcolatori, esportazioni e resa mobile/desktop. Impostare `PLAYWRIGHT_MODULE` e `CHROME_BIN` per usare le installazioni locali.
