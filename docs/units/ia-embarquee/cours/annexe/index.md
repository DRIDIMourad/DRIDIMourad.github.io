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

**Sur cette page :** des animations interactives pour voir le NPU travailler. Utilisez les boutons **Lecture**, **Suivant** et **Précédent** pour avancer à votre rythme. Les diapositives (en haut) reprennent les mêmes notions avec des exercices corrigés.

## 1. Pourquoi un NPU : beaucoup de MAC en même temps

Un réseau de neurones, c'est surtout des **MAC** (multiplier puis accumuler : `acc = acc + a × b`). Un CPU en fait environ une par cycle d'horloge. Un NPU possède **une grille d'unités MAC** qui travaillent toutes au même cycle.

<div class="npu-anim" data-anim="cpu-npu"></div>

Sur la carte FRDM-MCXN947, MobileNet passe de **336 ms** sur le CPU à **12 ms** sur le NPU : environ 0,28 MAC par cycle contre 7,8.

## 2. Le systolic array, cycle par cycle

Comment alimenter toutes ces MAC sans relire sans arrêt la mémoire ? Dans un **systolic array**, chaque valeur est lue **une seule fois**, puis elle **circule de voisin en voisin** dans la grille : les valeurs de A vont vers la droite, celles de B vers le bas. Chaque cellule (PE) fait une MAC par cycle et garde sa somme. Les données entrent **en biais** pour que `a[i][k]` et `b[k][j]` se rencontrent au bon moment dans le PE `(i, j)`.

<div class="npu-anim" data-anim="systolic"></div>

!!! note "Et le NPU de la carte ?"
    NXP ne décrit pas eIQ Neutron comme un systolic array : il **diffuse** un même vecteur d'entrée vers plusieurs unités de produit scalaire, et garde les sommes dans les unités (*output stationary*). L'idée de fond est la même : beaucoup de MAC en parallèle, et chaque donnée lue sert plusieurs fois. Le systolic array est utilisé par exemple dans les TPU de Google (grille de 256 × 256).

## 3. La quantification int8

Le NPU ne calcule qu'en **entiers**. Chaque poids `x` (float32, 4 octets) est remplacé par un entier `q = round(x / S) + Z` sur 8 bits, avec une **échelle** `S` et un **zéro** `Z`. Changez le nombre de bits : avec peu de bits, l'erreur est visible ; en int8 (256 niveaux), elle devient minuscule.

<div class="npu-anim" data-anim="quantif"></div>

Ce que l'int8 apporte : **4 fois moins de mémoire** et de trafic, des multiplieurs entiers **bien plus petits et sobres** qu'en virgule flottante. Les sommes restent sur 32 bits pour ne pas déborder.

## 4. La conversion pour le NPU

Du modèle entraîné sur le PC au NPU de la carte : quantification, puis **Neutron Converter**, qui regroupe tout ce que le NPU sait faire en un seul opérateur `NeutronGraph`. À l'étape 3, **cliquez une couche** pour la forcer sur le CPU (comme le *task mapping* du TP) et regardez le graphe se couper.

<div class="npu-anim" data-anim="conversion"></div>

## 5. La mémoire : le modèle du toit

Lire une donnée en mémoire coûte bien plus cher qu'une MAC. La performance atteignable est le **minimum** entre la puissance crête du NPU et `bande passante × intensité arithmétique` (nombre d'opérations par octet lu). Déplacez le curseur ou essayez les exemples.

<div class="npu-anim" data-anim="roofline"></div>

## 6. Tiling et double buffering (ping-pong)

Une couche ne tient pas dans la petite **SRAM locale** du NPU. Le compilateur la **découpe en tuiles** que le **DMA** copie une par une. Avec **deux tampons**, le DMA charge la tuile suivante pendant que le NPU calcule la tuile courante. Comparez les deux modes.

<div class="npu-anim" data-anim="tiling"></div>

Contrairement au cache d'un CPU, cette SRAM locale (*scratchpad*) est gérée **par le compilateur** : tout est décidé à l'avance, sur le PC, par le Neutron Converter.

## 7. La fusion d'opérateurs

Sans fusion, chaque opérateur écrit son résultat en mémoire et le suivant le relit. Avec fusion, `Conv`, `+ Biais` et `ReLU` s'enchaînent dans le NPU et seul le résultat final est écrit.

<div class="npu-anim" data-anim="fusion"></div>

Dans un fichier TFLite, c'est déjà le cas : l'opérateur `CONV_2D` porte son biais et son activation (visible dans Netron).

## Contenu des diapositives

1. **Le systolic array** : une grille de 3 × 3 cellules qui multiplie deux matrices, montrée **cycle par cycle** (7 diapositives à faire défiler comme une animation). On y voit pourquoi 27 MAC se font en 7 cycles et pourquoi chaque valeur n'est lue qu'une fois en mémoire. Comparaison avec le NPU Neutron de la carte.
2. **Le goulet mémoire** : énergie d'une lecture contre celle d'un calcul, modèle du toit (*roofline*), **SRAM scratchpad** pilotée par le compilateur contre cache de CPU.
3. **Ce que fait le compilateur** : découpage en tuiles (*tiling*), **double buffering** ping-pong avec le DMA, **fusion d'opérateurs** Conv + Biais + ReLU.
4. **L'impact de la quantification** sur la mémoire, le trafic et l'énergie.
5. **Les métriques d'un NPU** : TOPS, **TOPS/W**, latence contre débit.
6. **Au-delà des MAC** : unités vectorielles (VPU) et de fonctions spéciales (SFU) pour ReLU, GELU, Softmax, LayerNorm et pooling ; ce qui reste sur le CPU de la carte.

La présentation se termine par six exercices corrigés.

<script src="annexe.js"></script>
