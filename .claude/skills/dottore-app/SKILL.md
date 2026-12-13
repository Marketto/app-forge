---
name: dottore-app
description: Diagnosi da una schermata (layout rotto, testo tagliato, tema illeggibile). Usala per «guarda qui».
---
# Dottore delle app

1. **Descrivi cosa vedi** nella schermata: app, schermata, larghezza (telefono/PC), tema, lingua, versione se leggibile (dove la mostra l'app, R07). Indica il punto preciso; se non è chiaro, proponi la pagina della skill `segna-punto`.
2. **Confronta con la casistica** (`docs/CASISTICA.md` dell'app e di app-forge): stesso sintomo → stessa causa? Verificalo nel codice, non darlo per scontato.
3. **Riproduci** con Playwright alla stessa larghezza e tema (`npm run ui` copre 5 larghezze × 4 temi) e salva una schermata.
4. **Proponi prima il rimedio più semplice** (una regola CSS, un dato mancante, rigenerare icone/schermate), poi quello strutturale se serve, centralizzato in app-forge quando il problema riguarda più app.
5. Se mancano informazioni chiedi **una sola prova veloce** («succede anche in tema chiaro?», «e dopo aver ricaricato?»).
6. Se la causa non è evidente, passa alla skill `indaga-bug`. Chiudi aggiungendo il caso alla casistica.
