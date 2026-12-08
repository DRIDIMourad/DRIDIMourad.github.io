# Partie 2 — Du programme à l'exécutable

Comment un programme C devient un exécutable : la chaîne de compilation (préprocesseur, compilateur, assembleur, éditeur de liens), la disposition du programme en mémoire (code, données, tas, pile), le format ELF et ses sections, la syntaxe d'une ligne d'assembleur et l'écriture des constantes. Avec, pour préparer le TP2 : assembler et lier à la main (as, ld, _start) et inspecter un exécutable (file, readelf, size, hexdump).

[:material-arrow-left: Retour au CM2](index.md){ .md-button }
[:material-play-circle: Ouvrir le module en plein écran](simulateurs/partie2/index.html){ .md-button .md-button--primary target="_blank" }

## Animations et simulateurs

<iframe id="cm2-p2" src="../simulateurs/partie2/index.html" title="Partie 2 — Du programme à l'exécutable : animations et simulateurs" loading="lazy" style="width: 100%; height: 900px; border: 1px solid var(--md-default-fg-color--lightest); border-radius: 6px;"></iframe>

<script>
(function () {
  var f = document.getElementById("cm2-p2");
  if (!f) return;
  window.addEventListener("message", function (e) {
    if (e.source === f.contentWindow && e.data && e.data.type === "anim-height") f.style.height = (e.data.h + 4) + "px";
  });
})();
</script>

## À retenir

- gcc enchaîne quatre outils : **préprocesseur**, **compilateur** (.s, texte), **assembleur** (.o, ELF), **éditeur de liens** (exécutable, ELF).
- L'**assembleur** est un langage (du texte) ; **ELF** est un format de fichier binaire.
- En mémoire : **.text** (code), **.data** (globales initialisées), **.bss** (globales à zéro, pas stockées dans le fichier), **tas** (malloc), **pile** (variables locales).
- Une **directive** commence par un point et s'adresse à l'assembleur ; une **instruction** s'adresse au processeur.
- Un nombre qui commence par 0 est lu en **octal** : 010 vaut 8.
