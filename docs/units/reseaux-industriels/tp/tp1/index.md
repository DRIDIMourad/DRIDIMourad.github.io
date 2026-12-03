# TP : Messagerie client/serveur en UDP puis en TCP multi-clients

[:material-file-pdf-box: Télécharger l'énoncé (PDF)](TP_Messagerie_UDP_TCP.pdf){ .md-button .md-button--primary }

??? note "Voir l'énoncé ici"
    <object data="TP_Messagerie_UDP_TCP.pdf" type="application/pdf" width="100%" style="min-height: 800px;">
      <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="TP_Messagerie_UDP_TCP.pdf">Ouvrir l'énoncé</a>.</p>
    </object>

**Objectif :** réaliser une messagerie simple entre deux programmes en C, d'abord en UDP, puis en TCP, puis en TCP avec plusieurs clients simultanés. Observer les connexions avec `netstat` et comparer les deux protocoles.

**Prérequis :** [CM1](../../cours/cm1/index.md) (modèle OSI), [CM2](../../cours/cm2/index.md) (IP, TCP/UDP, API sockets) et [CM3](../../cours/cm3/index.md) (modèles d'échange, Modbus TCP). Langage C : pointeurs, structures, tableaux. Notion de thread.

**Environnement :** Windows et Visual Studio, bibliothèque Winsock (`#include <winsock2.h>`, lier `ws2_32.lib`). Port imposé : 5000. Le même TP se fait sous Linux avec `<sys/socket.h>` et `<pthread.h>`.

**Organisation :** binôme, 4 h.

| Partie | Contenu | Durée |
| --- | --- | --- |
| Préparation | Séquences d'appels UDP et TCP, `htons()`, `INADDR_ANY`, fonctions bloquantes | 15 min (avant la séance) |
| 1 | Client/serveur UDP | 1 h |
| 2 | Client/serveur TCP, relevés `netstat`, chronogramme | 1 h |
| 3 | Serveur TCP multi-clients (un thread par client) | 1 h 15 |
| 4 | Tableau comparatif UDP / TCP | 30 min |

**Rendu :** un compte-rendu par binôme : code source commenté, captures d'écran des tests et de `netstat`, réponses argumentées aux questions, tableau comparatif final.
