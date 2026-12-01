# Annexe (option) : le NPU en profondeur

!!! tip "Pour aller plus loin"
    Cette annexe est **optionnelle** : elle sert s'il reste du temps après le cours sur les NPU. Elle est commune aux deux unités, **E4 (Temps plein)** et **E4FE**. Chaque partie se traite seule, en 10 à 20 minutes.

[:material-microsoft-powerpoint: Télécharger les diapositives (PowerPoint)](Annexe-NPU-avance.pptx){ .md-button .md-button--primary } [:material-file-pdf-box: Version PDF](Annexe-NPU-avance.pdf){ .md-button }

??? note "Voir les diapositives ici"
    <object data="Annexe-NPU-avance.pdf" type="application/pdf" width="100%" style="aspect-ratio: 16 / 9; min-height: 420px;">
      <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="Annexe-NPU-avance.pdf">Ouvrir les diapositives</a>.</p>
    </object>

**Prérequis :** le cours sur les NPU de votre unité ([Cours 2, temps plein](../cours2/index.md) ou [cours E4FE](../../../ia-embarque-e4fe/cours/cours1/index.md)) : la MAC, la quantification int8 et le NPU eIQ Neutron de la carte.

<link rel="stylesheet" href="annexe.css">

**Sur cette page :** sept animations pour voir le NPU travailler, de la plus simple à la plus avancée. Appuyez sur **Lecture**, ou avancez pas à pas avec **Suivant** et **Précédent**. Lisez le texte sous l'animation : il explique ce qui se passe à chaque étape.

!!! info "Petit vocabulaire"
    - **Réseau de neurones** : le programme qui reconnaît une image. Il est fait de couches, et chaque couche fait énormément de petits calculs.
    - **MAC** (multiplier puis additionner) : le petit calcul de base d'un réseau : `total = total + a × b`. Un réseau en fait des millions par image.
    - **CPU** : le processeur « à tout faire » de la carte. **NPU** : un accélérateur spécialisé, qui ne sait faire que des réseaux de neurones, mais très vite.
    - **Top d'horloge** : le rythme du circuit. À chaque top, chaque calculateur peut faire un calcul.
    - **Mémoire (SRAM)** : là où sont rangées les données. Aller les chercher prend du temps.
    - **int8** : un nombre entier rangé sur 1 octet (de −128 à 127).

## 1. Pourquoi un NPU ? Faire beaucoup de calculs en même temps

!!! example "Pour comprendre"
    Un supermarché avec une seule caisse ouverte, et le même supermarché avec 16 caisses. Chaque caissier ne va pas plus vite, mais 16 clients passent en même temps.

<div class="npu-anim" data-anim="cpu-npu"></div>

**À retenir :** le NPU ne fait pas chaque calcul plus vite que le CPU. Il en fait **beaucoup en même temps**. Sur la carte, la reconnaissance d'une image passe de **336 ms** (CPU seul) à **12 ms** (NPU).

## 2. Le systolic array : passer les nombres de main en main

!!! example "Pour comprendre"
    Imaginez une grille de 9 élèves. Des cartes avec des nombres arrivent par la gauche et par le haut. À chaque top, chaque élève multiplie les deux nombres qu'il tient, ajoute le résultat à son total, puis **passe** sa carte de gauche à son voisin de droite et sa carte du haut à son voisin du dessous. Personne ne retourne chercher de cartes : elles circulent toutes seules.

L'animation calcule `C = A × B` avec deux tableaux de 3 × 3 nombres. Chaque case de la grille est un petit calculateur.

<div class="npu-anim" data-anim="systolic"></div>

**À retenir :** 27 calculs en 7 tops au lieu de 27, et chaque nombre n'est **lu qu'une fois** en mémoire puis réutilisé en passant de case en case. Lire la mémoire coûte cher : c'est ce qui rend le NPU rapide et économe.

??? note "Pour aller plus loin : et le NPU de la carte ?"
    NXP ne décrit pas son NPU eIQ Neutron comme un systolic array : il **envoie** la même donnée à plusieurs calculateurs à la fois au lieu de la faire passer de voisin en voisin. L'idée de fond est la même : beaucoup de calculs en parallèle, et chaque donnée lue sert plusieurs fois. Le systolic array est utilisé par exemple dans les TPU de Google (grille de 256 × 256).

## 3. La quantification : arrondir les nombres

!!! example "Pour comprendre"
    Au supermarché, on peut arrondir les prix à l'euro près : 2,37 € devient 2 €. C'est plus simple à calculer, et on perd un peu de précision. Avec une règle plus finement graduée (au centime près), on ne perd presque rien.

Le réseau est entraîné avec des nombres à virgule (4 octets chacun). Le NPU ne sait calculer qu'avec des **entiers**. On remplace donc chaque nombre par la graduation la plus proche sur une « règle » : c'est la **quantification**.

<div class="npu-anim" data-anim="quantif"></div>

**À retenir :** en **int8** (8 bits, 256 graduations), l'erreur est minuscule et chaque nombre prend **1 octet au lieu de 4** : le modèle est 4 fois plus petit et le NPU peut le calculer.

## 4. La conversion : préparer le réseau pour le NPU

!!! example "Pour comprendre"
    Une recette écrite pour un grand chef doit être réécrite pour un robot de cuisine : on simplifie les quantités (l'arrondi), puis on regroupe tout ce que le robot sait faire en un seul programme. Ce qu'il ne sait pas faire, le cuisinier (le CPU) le fait à la main.

<div class="npu-anim" data-anim="conversion"></div>

**À retenir :** le convertisseur met dans un seul **paquet** (le NeutronGraph) tout ce que le NPU sait faire. Plus le paquet est coupé en morceaux, plus le CPU et le NPU perdent de temps à se repasser le travail.

## 5. La mémoire : le NPU attend-il ses données ?

!!! example "Pour comprendre"
    Huit cuisiniers dans une cuisine, mais un seul livreur qui apporte un ingrédient à chaque fois. Si chaque ingrédient ne sert qu'à un plat, sept cuisiniers attendent les bras croisés. Si chaque ingrédient sert à huit plats, tout le monde travaille.

<div class="npu-anim" data-anim="roofline"></div>

**À retenir :** un NPU n'est rapide que si **chaque donnée apportée par la mémoire sert à beaucoup de calculs**. Sinon, il attend la mémoire.

## 6. Le découpage en morceaux et les deux plateaux (ping-pong)

!!! example "Pour comprendre"
    Le NPU a une toute petite mémoire : il ne peut pas recevoir toutes les données d'un coup. On les découpe en **morceaux** (on dit « tuiles »). Un livreur, le **DMA**, les apporte un par un. Avec deux plateaux, il remplit le second pendant que le NPU travaille sur le premier.

<div class="npu-anim" data-anim="tiling"></div>

**À retenir :** avec deux plateaux, le NPU n'attend presque plus. Tout ce planning (taille des morceaux, ordre des livraisons) est **préparé à l'avance sur le PC** par le convertisseur.

## 7. La fusion : ne pas ranger les données entre deux étapes

!!! example "Pour comprendre"
    Pour cuisiner, on peut couper les légumes, les ranger au frigo, les ressortir pour les assaisonner, les ranger, les ressortir pour les cuire… ou tout enchaîner sur le plan de travail. Le résultat est le même, mais la deuxième façon est bien plus rapide.

<div class="npu-anim" data-anim="fusion"></div>

**À retenir :** la **fusion** enchaîne plusieurs opérations dans le NPU sans repasser par la mémoire : mêmes calculs, beaucoup moins d'allers-retours.

## Contenu des diapositives

1. **Le systolic array** : une grille de 3 × 3 cellules qui multiplie deux matrices, montrée **cycle par cycle** (7 diapositives à faire défiler comme une animation). On y voit pourquoi 27 MAC se font en 7 cycles et pourquoi chaque valeur n'est lue qu'une fois en mémoire. Comparaison avec le NPU Neutron de la carte.
2. **Le goulet mémoire** : énergie d'une lecture contre celle d'un calcul, modèle du toit (*roofline*), **SRAM scratchpad** pilotée par le compilateur contre cache de CPU.
3. **Ce que fait le compilateur** : découpage en tuiles (*tiling*), **double buffering** ping-pong avec le DMA, **fusion d'opérateurs** Conv + Biais + ReLU.
4. **L'impact de la quantification** sur la mémoire, le trafic et l'énergie.
5. **Les métriques d'un NPU** : TOPS, **TOPS/W**, latence contre débit.
6. **Au-delà des MAC** : unités vectorielles (VPU) et de fonctions spéciales (SFU) pour ReLU, GELU, Softmax, LayerNorm et pooling ; ce qui reste sur le CPU de la carte.

La présentation se termine par six exercices corrigés.

<script src="annexe.js"></script>
