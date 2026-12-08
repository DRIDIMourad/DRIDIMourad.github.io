# CM2 : La mémoire centrale

**Plan :** la mémoire centrale (cases, mots, adresses, alignement, boutisme) · du programme à l'exécutable (chaîne de compilation, ELF, syntaxe de l'assembleur) · les données en mémoire (directives, SASM, gdb) · préparer le TP2.

[:material-file-pdf-box: Télécharger la présentation (PDF)](CM2-Memoire-centrale.pdf){ .md-button .md-button--primary }
[:material-microsoft-powerpoint: Version PowerPoint](CM2-Memoire-centrale.pptx){ .md-button }

<object data="CM2-Memoire-centrale.pdf" type="application/pdf" width="100%" style="aspect-ratio: 16 / 9; min-height: 420px;">
  <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="CM2-Memoire-centrale.pdf">Ouvrir la présentation</a>.</p>
</object>

## Le cours en trois parties

Chaque partie a sa page, avec des animations et des simulateurs pour manipuler les notions, puis des exercices corrigés.

<div class="grid cards" markdown>

-   **[Partie 1 · La mémoire centrale](partie1.md)**

    Bus, case mémoire et adresse, mot, 2ⁿ cases, alignement, little-endian et big-endian.

-   **[Partie 2 · Du programme à l'exécutable](partie2.md)**

    gcc -E, -S, -c, ld ; fichier objet et exécutable ELF ; sections ; syntaxe d'une ligne d'assembleur.

-   **[Partie 3 · Les données en mémoire](partie3.md)**

    Directives .byte, .word, .int, .quad, .ascii, .fill, .lcomm, .align ; premier programme ; observer la mémoire avec gdb.

</div>

!!! tip "Préparer le TP2"
    Les dernières diapos du cours (« Préparer le TP2 ») reprennent, sur des exemples voisins, tout ce dont vous aurez besoin en séance : `_start` et `main`, `file`, `readelf`, `size`, `hexdump`, la traduction de déclarations C et l'analyse d'un petit programme avec gdb. [Aller au TP2](../../tp/tp2/index.md).
