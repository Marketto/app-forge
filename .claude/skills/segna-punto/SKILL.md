---
name: segna-punto
description: Far indicare un punto disegnando su una schermata. Usala per richieste ambigue («quel pulsante lì»).
---
# Segna sull'immagine

1. Prepara l'immagine: una schermata dell'app alla larghezza giusta (Playwright o quella che ha mandato lui).
2. Crea la pagina: `npx -y github:Marketto/app-forge segna <immagine> -o segna.html --domanda "Dove vuoi…?"` (in app-forge: `node tools/segna.mjs`; MCP: `segna`).
3. Pubblicala come artifact (o mandagli il file): lui disegna con il dito, aggiunge una nota per segno e copia il prompt che si genera da solo.
4. Il prompt contiene, per ogni segno, la zona in % di larghezza e altezza: trova l'elemento in quella zona (stessa larghezza della schermata) e **ripetigli a parole** cosa hai capito prima di modificare.
5. Per le scelte grafiche che ne nascono vale sempre R00 (pagina di proposte).
