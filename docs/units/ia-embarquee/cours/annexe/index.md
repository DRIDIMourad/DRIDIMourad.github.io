# Annexe (option) : le NPU en profondeur

!!! tip "Pour aller plus loin"
    Cette annexe est **optionnelle** : elle sert s'il reste du temps après le cours sur les NPU. Elle est commune aux deux unités, **E4 (Temps plein)** et **E4FE**. Chaque partie se traite seule, en 10 à 20 minutes.

[:material-microsoft-powerpoint: Télécharger les diapositives (PowerPoint)](Annexe-NPU-avance.pptx){ .md-button .md-button--primary } [:material-file-pdf-box: Version PDF](Annexe-NPU-avance.pdf){ .md-button }

??? note "Voir les diapositives ici"
    <object data="Annexe-NPU-avance.pdf" type="application/pdf" width="100%" style="aspect-ratio: 16 / 9; min-height: 420px;">
      <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="Annexe-NPU-avance.pdf">Ouvrir les diapositives</a>.</p>
    </object>

**Prérequis :** le cours sur les NPU de votre unité ([Cours 2, temps plein](../cours2/index.md) ou [cours E4FE](../../../ia-embarque-e4fe/cours/cours1/index.md)) : la MAC, la quantification int8 et le NPU eIQ Neutron de la carte.

**Contenu des diapositives :**

1. **Le systolic array** : une grille de 3 × 3 cellules qui multiplie deux matrices, montrée **cycle par cycle** (7 diapositives à faire défiler comme une animation). On y voit pourquoi 27 MAC se font en 7 cycles et pourquoi chaque valeur n'est lue qu'une fois en mémoire. Comparaison avec le NPU Neutron de la carte.
2. **Le goulet mémoire** : énergie d'une lecture contre celle d'un calcul, modèle du toit (*roofline*), **SRAM scratchpad** pilotée par le compilateur contre cache de CPU.
3. **Ce que fait le compilateur** : découpage en tuiles (*tiling*), **double buffering** ping-pong avec le DMA, **fusion d'opérateurs** Conv + Biais + ReLU.
4. **L'impact de la quantification** sur la mémoire, le trafic et l'énergie.
5. **Les métriques d'un NPU** : TOPS, **TOPS/W**, latence contre débit.
6. **Au-delà des MAC** : unités vectorielles (VPU) et de fonctions spéciales (SFU) pour ReLU, GELU, Softmax, LayerNorm et pooling ; ce qui reste sur le CPU de la carte.

La présentation se termine par six exercices corrigés.
