# TP : Systèmes de numération et arithmétique binaire

[:material-file-pdf-box: Télécharger l'énoncé (PDF)](TP_Numeration_arithmetique_binaire.pdf){ .md-button .md-button--primary }

??? note "Voir l'énoncé ici"
    <object data="TP_Numeration_arithmetique_binaire.pdf" type="application/pdf" width="100%" style="min-height: 800px;">
      <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="TP_Numeration_arithmetique_binaire.pdf">Ouvrir l'énoncé</a>.</p>
    </object>

**Objectif :** voir en C comment la machine représente et calcule les nombres en binaire : entiers signés et non signés, débordements, opérateurs bit à bit, conversions entre bases.

**Prérequis :** [CM1 : Systèmes de numération et arithmétique binaire](../../cours/cm1/index.md). Bases du langage C.

| Exercice | Contenu |
| --- | --- |
| 1 | Tester 9 petits programmes et expliquer les résultats : `char` / `unsigned char`, débordement d'une somme, `i/2` et `i>>1`, opérateurs `^`, `&`, `|`, `~` |
| 2 | Déclarer `char a = 16`, `char b = -28`, `unsigned char c = 240` ; afficher leur taille en octets et les bits qui les composent |
| 3 | Écrire les fonctions de conversion binaire → octal, binaire → hexadécimal, hexadécimal → binaire, binaire → décimal |

## Compiler et exécuter votre code

Écrivez ou collez votre programme C, puis cliquez sur **Compiler et exécuter** (ou ++ctrl+enter++). Le code est compilé avec un vrai **gcc** (Linux x86-64) sur les serveurs de [Compiler Explorer](https://godbolt.org), puis exécuté : vous voyez la sortie du programme ou les messages d'erreur du compilateur. Comme sur vos PC, le type `char` y est **signé**.

<div id="cc-runner" class="cc-runner" markdown="0">
  <div class="cc-barre">
    <label>Exemple :
      <select id="cc-exemple">
        <option value="">— votre code —</option>
      </select>
    </label>
    <label>Options gcc : <input id="cc-options" type="text" value="-std=c11 -Wall -O0" spellcheck="false"></label>
    <span id="cc-compilo" class="cc-compilo">gcc</span>
  </div>
  <textarea id="cc-source" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>
  <details class="cc-stdin"><summary>Entrée standard (stdin, facultatif)</summary>
    <textarea id="cc-entree" rows="3" spellcheck="false" placeholder="Texte lu par scanf / getchar"></textarea>
  </details>
  <div class="cc-actions">
    <button id="cc-lancer" class="md-button md-button--primary" type="button">▶ Compiler et exécuter</button>
    <button id="cc-effacer" class="md-button" type="button">Effacer la sortie</button>
    <span id="cc-etat" class="cc-etat"></span>
  </div>
  <pre id="cc-sortie" class="cc-sortie" aria-live="polite">La sortie s'affichera ici.</pre>
</div>

<link rel="stylesheet" href="compilateur.css">
<script src="compilateur.js"></script>

<p class="cc-discret"><a href="correction-tp1.pdf">correction (pdf)</a> · <a href="correction-tp1.pptx">pptx</a></p>
