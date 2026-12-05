---
name: dottore-app
description: Diagnosi di un problema da una schermata o da una descrizione del proprietario (layout rotto, wizard sfalsato, icona sbagliata, testo tagliato, tema illeggibile). Usala quando arriva una foto/schermata con «guarda qui», «c'è questo problema».
---
# Dottore delle app

1. **Descrivi cosa vedi** nella schermata: app, schermata, larghezza (telefono/PC), tema, lingua, versione nel piè se leggibile. Indica il punto preciso; se non è chiaro, proponi la pagina della skill `segna-punto`.
2. **Confronta con la casistica** (`docs/CASISTICA.md` dell'app e di app-forge): stesso sintomo → stessa causa? Verificalo nel codice, non darlo per scontato.
3. **Riproduci** con Playwright alla stessa larghezza e tema (`npm run ui` copre 5 larghezze × 4 temi) e salva una schermata.
4. **Proponi prima il rimedio più semplice** (una regola CSS, un dato mancante, rigenerare icone/schermate), poi quello strutturale se serve, centralizzato in app-forge quando il problema riguarda più app.
5. Se mancano informazioni chiedi **una sola prova veloce** («succede anche in tema chiaro?», «e dopo aver ricaricato?»).
6. Se la causa non è evidente, passa alla skill `indaga-bug`. Chiudi aggiungendo il caso alla casistica.
