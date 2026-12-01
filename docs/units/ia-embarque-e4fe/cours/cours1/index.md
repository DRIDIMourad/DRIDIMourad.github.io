# Cours : du réseau de neurones au NPU de la carte MCX N

**Objectif :** comprendre comment une petite carte à quelques euros peut reconnaître une image en une dizaine de millisecondes, et savoir refaire tout le chemin vous-même : **entraîner** un modèle avec eIQ Toolkit, le **convertir** pour le NPU eIQ Neutron, le **regarder** dans Netron et l'**exécuter** sur la carte FRDM-MCXN947.

[:material-microsoft-powerpoint: Télécharger les diapositives (PowerPoint)](Cours-E4FE-NPU.pptx){ .md-button .md-button--primary } [:material-file-pdf-box: Version PDF](Cours-E4FE-NPU.pdf){ .md-button }

??? note "Voir les diapositives ici"
    <object data="Cours-E4FE-NPU.pdf" type="application/pdf" width="100%" style="aspect-ratio: 16 / 9; min-height: 420px;">
      <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="Cours-E4FE-NPU.pdf">Ouvrir les diapositives</a>.</p>
    </object>

Ce cours est fait pour être lu **avec le [TP1 : Architectures NPU, de MobileNet à votre propre modèle](../../tp/tp1/index.md)** : chaque partie se termine par ce que vous ferez concrètement en séance. Les captures d'écran viennent des essais réels sur la carte.

**Plan :**

| Partie | Contenu | Pour le TP |
| --- | --- | --- |
| 1 | La carte FRDM-MCXN947 en bref | Brancher, reconnaître la carte |
| 2 | Ce que calcule un réseau de neurones | Comprendre pourquoi il faut un accélérateur |
| 3 | CPU, GPU, NPU : trois façons de calculer | Interpréter l'écart CPU / NPU |
| 4 | Les caractéristiques d'une architecture NPU | Comprendre ce qu'impose le NPU |
| 5 | Le NPU eIQ Neutron du MCX N947 | Savoir qui fait quoi pendant une inférence |
| 6 | Les outils : MCUXpresso IDE et eIQ Toolkit | Installer, se repérer |
| 7 | La chaîne complète, des photos à la carte | Avoir la carte du TP en tête |
| 8 | Entraîner un modèle avec eIQ Toolkit | Entraîner son modèle de fleurs |
| 9 | Convertir le modèle pour le NPU Neutron | Produire le `.tflite` pour le NPU |
| 10 | Visualiser le réseau | Vérifier le modèle avant de flasher |
| 11 | Exécuter sur la carte | Changer la photo, charger son modèle, flasher, mesurer |
| 12 | À retenir, testez-vous, glossaire | Réviser |

**Matériel et logiciels :** carte FRDM-MCXN947 et son câble USB-C, MCUXpresso IDE avec le SDK de la carte (version **2.14.0** dans nos essais), eIQ Toolkit (version **1.17**), Netron ([netron.app](https://netron.app)).

## Partie 1 — La carte FRDM-MCXN947 en bref

La **FRDM-MCXN947** est une carte de développement de NXP. Elle sert à essayer le microcontrôleur **MCX N947** (famille **MCX N**) sans fabriquer de circuit : tout est déjà câblé autour de lui.

Un **microcontrôleur** (MCU) est un ordinateur complet dans une seule puce : processeur, mémoire pour le programme, mémoire pour les données et périphériques pour parler au monde (broches, liaisons série…). Pas de Linux, pas de fichiers : votre programme est seul sur la puce et démarre dès la mise sous tension.

![Les grands blocs du MCX N947](../../../ia-embarquee/cours/cours1/img/mcxn947_blocs.svg)

*Figure 1 — Les grands blocs du MCX N947 (schéma simplifié).*

| Élément | Valeur | Pourquoi c'est important pour l'IA |
| --- | --- | --- |
| Processeur | **2 × Arm Cortex-M33** à **150 MHz** | Exécute votre `main()` et les couches que le NPU ne sait pas faire |
| Accélérateur IA | **NPU eIQ Neutron** (variante N1-16) | Exécute les couches lourdes du réseau |
| Flash | **2 Mo** | Contient le programme **et les poids** du réseau |
| SRAM | **512 Ko** | Contient les calculs intermédiaires du réseau (la *tensor arena*) |
| Sonde **MCU-Link** (USB-C **J17**) | Programme, débogue, alimente la carte et fournit un port série | Un seul câble pour tout |
| LED RGB, boutons SW2 / SW3 | Sorties et entrées simples | Réagir au résultat du réseau |

!!! warning "Le bon connecteur"
    La carte a deux prises USB-C. Le câble va sur **J17 (MCU-Link)**. Sur l'autre prise, la carte s'allume mais MCUXpresso ne trouve pas de sonde.

**Ordre de grandeur.** Un PC a 16 Go de mémoire ; la carte en a 512 Ko, soit **30 000 fois moins**. Un réseau de neurones « classique » n'y tient pas : il faut un réseau **petit** (MobileNet), stocké en **entiers 8 bits** (int8), et un **accélérateur** pour aller vite. C'est tout le sujet de ce cours.

!!! example "Au TP"
    Brancher la carte sur J17, ouvrir MCUXpresso IDE et vérifier dans l'onglet **Installed SDKs** que le SDK `SDK_2.x_FRDM-MCXN947` est bien installé. Notez sa version : elle servira à la partie 9.

## Partie 2 — Ce que calcule un réseau de neurones

Un réseau de neurones pour les images (un **CNN**, réseau convolutif) est une suite de **couches**. Presque tout le travail se passe dans les **convolutions** et les couches **entièrement connectées**. Elles font toutes la même opération, répétée des millions de fois : la **multiplication-accumulation**, ou **MAC**.

```text
acc ← acc + x × w        (x : une valeur de l'image ou de la couche précédente, w : un poids appris)
```

Un neurone, c'est simplement une somme pondérée, suivie d'une fonction d'activation (ReLU) :

```text
y = ReLU( b + w₁·x₁ + w₂·x₂ + … + wₙ·xₙ )
```

![Un neurone vu comme une suite de MAC](../../../ia-embarquee/cours/cours2/img/02_mac.svg)

*Figure 2 — Un neurone : n multiplications, une somme, une activation.*

**Combien de MAC pour une image ?** Le MobileNet du TP (version 0.25, image 128 × 128) fait environ **14 millions de MAC** par image. Le MobileNet complet (image 224 × 224) en fait 569 millions.

**Faisons le calcul pour le processeur seul.** Un Cortex-M33 à 150 MHz fait au mieux 1 à 2 MAC par cycle. Même dans le meilleur des cas, 14 millions de MAC prennent donc plusieurs dizaines de millisecondes ; en pratique, avec les accès mémoire et le reste du code, on mesure **336 ms** sur la carte. Trois images par seconde : trop lent pour suivre une scène qui bouge.

!!! abstract "À retenir"
    Accélérer un réseau de neurones, c'est **faire beaucoup de MAC en même temps** et **amener les données aux multiplieurs assez vite**. Toute l'architecture d'un NPU découle de ces deux besoins.

## Partie 3 — CPU, GPU, NPU : trois façons de calculer

Les trois savent faire des MAC. Ils diffèrent par **le nombre de MAC faites en même temps**, **la souplesse** et **l'énergie** dépensée.

![CPU, GPU et NPU](img/cpu_gpu_npu.svg)

*Figure 3 — Un CPU : peu de cœurs très polyvalents. Un GPU : des milliers de petits cœurs identiques. Un NPU : une matrice de MAC câblée, alimentée par une mémoire locale.*

**Une image pour s'en souvenir : la cuisine.**

- Le **CPU** est un **chef** : il sait tout cuisiner, il lit la recette, s'adapte, mais il n'a que deux mains. Pour 10 000 raviolis, il en a pour la journée.
- Le **GPU** est une **brigade de mille commis** qui font tous le même geste en même temps. Très rapide, mais il faut une grande cuisine et beaucoup d'électricité.
- Le **NPU** est une **machine à raviolis** : elle ne fait **que** des raviolis, mais elle en sort des centaines par minute, dans un coin de la cuisine, pour presque rien.

| | CPU (Cortex-M33 de la carte) | GPU (carte graphique) | NPU (eIQ Neutron de la carte) |
| --- | --- | --- | --- |
| Principe | Une instruction à la fois, sur une ou deux données | Des milliers de fils d'exécution qui font le même calcul | Une matrice de MAC câblée pour les couches de réseaux de neurones |
| MAC par cycle (ordre de grandeur) | 1 à 2 | des milliers | des dizaines à des milliers selon la taille du NPU |
| Ce qu'il sait faire | **Tout** : n'importe quel code C | Tout calcul très parallèle (images 3D, IA, simulation) | **Seulement** les opérateurs prévus (convolutions, couches denses, pooling…) |
| Type de nombres | Entiers et flottants | Surtout flottants (et int8 pour l'IA) | **Entiers 8 bits** (int8) |
| Mémoire | Caches, SRAM de la puce | Mémoire externe rapide de plusieurs Go | Petite mémoire locale + transferts DMA |
| Consommation | Quelques dizaines de mW | Des dizaines à des centaines de W | Faible : bien moins d'énergie par opération que le CPU |
| Programmation | En C, par vous | En CUDA / OpenCL, ou par une bibliothèque | **Pas par vous** : un convertisseur prépare le modèle à l'avance |
| Sur un microcontrôleur ? | Toujours | Jamais | De plus en plus (MCX N de NXP, Ethos-U d'Arm…) |

**Pourquoi pas un GPU dans la carte ?** Un GPU demande des watts et des gigaoctets de mémoire externe. La carte vit avec quelques dizaines de milliwatts et 512 Ko de SRAM. Le NPU est la réponse adaptée : il ne sait faire que des réseaux de neurones, mais il les fait vite et avec très peu d'énergie.

**Le résultat sur notre carte (mesuré au TP de l'unité) :**

| Même modèle, même image | CPU seul (Cortex-M33) | NPU eIQ Neutron |
| --- | --- | --- |
| Temps d'inférence | 336 ms | **12 ms** |
| Images par seconde | ≈ 3 | ≈ 80 |
| Réponse | pizza (96 %) | pizza (96 %) |

Le NPU va **environ 28 fois plus vite**, et donne **exactement la même réponse**. NXP annonce « jusqu'à 42 fois » ; notre mesure CPU a été faite en configuration Debug, et les dernières petites opérations restent sur le CPU dans les deux cas.

!!! abstract "À retenir"
    **CPU** = souple, lent pour l'IA. **GPU** = très rapide mais gourmand, absent des microcontrôleurs. **NPU** = spécialisé, rapide et économe, mais il ne fait que les opérations prévues, en int8.

## Partie 4 — Les caractéristiques d'une architecture NPU

Tous les NPU (Neutron chez NXP, Ethos-U chez Arm, NPU des téléphones…) partagent les mêmes idées. Les connaître explique toutes les contraintes que vous rencontrerez en TP.

**4.1 Une matrice de MAC**

Le cœur du NPU est un grand tableau d'unités MAC qui travaillent toutes au même rythme. Dans le NPU Neutron, chaque unité calcule un **produit scalaire** de deux vecteurs à chaque cycle, et plusieurs unités partagent la même entrée avec chacune ses propres poids. Pour une convolution : plusieurs canaux d'un pixel sont envoyés en même temps à plusieurs filtres. Le NPU avance donc sur **plusieurs canaux et plusieurs filtres à la fois**.

**4.2 Des entiers 8 bits (int8)**

Un multiplieur 8 bits est beaucoup plus petit et plus économe qu'un multiplieur flottant 32 bits : sur la même surface de silicium, on en met beaucoup plus. Les NPU de microcontrôleur calculent donc en **int8**. Conséquence directe : un modèle entraîné en `float32` doit être **quantifié** avant d'aller sur le NPU (partie 8.6).

| | float32 | int8 |
| --- | --- | --- |
| Taille d'un nombre | 4 octets | **1 octet** |
| Taille du modèle | × 1 | **÷ 4** |
| Énergie d'une multiplication | élevée | environ **18 fois moins** |
| Précision du modèle | référence | en général **0 à 2 points de moins** |

**4.3 La mémoire au plus près du calcul**

Lire une donnée en mémoire coûte bien plus d'énergie et de temps qu'une multiplication 8 bits. Un NPU a donc :

- une **mémoire locale** collée aux MAC, où il garde les résultats intermédiaires ;
- un **DMA** (copieur automatique) qui amène la **tuile** de données suivante **pendant** que la tuile courante est calculée ;
- une organisation du calcul (le **flux de données**) qui **réutilise** chaque octet lu le plus de fois possible. Le NPU Neutron garde les sommes partielles dans l'unité de calcul jusqu'à la fin (*output stationary*).

![Hiérarchie mémoire](../../../ia-embarquee/cours/cours2/img/04_memoire.svg)

*Figure 4 — Les poids restent en Flash, les calculs intermédiaires vivent en SRAM, le NPU travaille sur des tuiles copiées par DMA.*

**4.4 Un programme préparé à l'avance**

Un NPU n'exécute pas du C. Un petit **contrôleur** intégré exécute un **microcode** qui dit, couche par couche, quelles tuiles charger et quoi calculer. Ce microcode est produit **sur le PC**, avant le déploiement, par un **convertisseur** (pour nous : le **Neutron Converter**). C'est lui qui découpe chaque couche en tuiles, planifie les transferts et range les poids dans l'ordre qui arrange le NPU.

**4.5 Une liste d'opérateurs limitée**

Le NPU ne sait faire que les opérations pour lesquelles il a été câblé. Pour le MCX N947, NXP indiquait en 2024 :

| Sur le NPU (int8) | Restent sur le CPU |
| --- | --- |
| `CONV_2D`, `DEPTHWISE_CONV_2D`, `FULLY_CONNECTED`, `ADD`, `AVERAGE_POOL_2D`, `MAX_POOL_2D`, `LOGISTIC` | `SOFTMAX`, `MUL`, `SVDF`, `UNIDIRECTIONAL_SEQUENCE_LSTM` |

Tout ce que le NPU ne sait pas faire **retombe sur le CPU** (*CPU fallback*). Le modèle marche toujours, mais plus lentement. Cette liste évolue avec les versions du convertisseur.

**4.6 Comment on mesure un NPU**

| Indicateur | Unité | Ce qu'il dit |
| --- | --- | --- |
| Puissance crête | GOPS, TOPS (milliards / milliers de milliards d'opérations par seconde) | Le maximum théorique : `2 × MAC par cycle × fréquence` |
| Latence | ms par image | Le temps réel d'une inférence, **mesuré sur la carte** |
| Débit | images par seconde | `1000 / latence` |
| Énergie par inférence | mJ | Ce qui décide de l'autonomie sur batterie |
| Empreinte mémoire | Ko | Flash pour le modèle, SRAM pour les calculs |

Les chiffres d'une fiche produit sont des **crêtes théoriques**. Seule la mesure sur la carte, avec **votre** modèle, fait foi.

!!! abstract "À retenir"
    Un NPU = **matrice de MAC** + **int8** + **mémoire locale et DMA** + **microcode préparé par un convertisseur** + **liste d'opérateurs limitée**. Chacune de ces caractéristiques devient une étape de la chaîne du TP.

## Partie 5 — Le NPU eIQ Neutron du MCX N947

**eIQ Neutron** est la famille de NPU de NXP. La même architecture existe en petite taille dans les microcontrôleurs MCX N et en plus grande taille dans les processeurs i.MX. Le MCX N947 embarque une des plus petites versions, la **N1-16**.

D'après NXP, un NPU Neutron contient :

- des **moteurs de calcul** formés d'unités de produit scalaire (la matrice de MAC) ;
- un **contrôleur** dédié qui exécute le microcode ;
- un **DMA multidimensionnel** qui déplace les tuiles sans occuper le CPU ;
- des circuits pour faire **au passage** la remise à l'échelle, l'activation (ReLU) et le pooling ;
- un moteur de **décompression des poids** pour réduire le trafic mémoire ;
- une **mémoire locale** gérée par le logiciel.

**Qui fait quoi pendant une inférence ?**

1. Le **Cortex-M33** exécute `main()`, prépare l'image et lance l'interpréteur **TensorFlow Lite Micro**.
2. L'interpréteur parcourt les opérateurs du modèle dans l'ordre.
3. Quand il rencontre un opérateur **`NeutronGraph`**, il appelle le **pilote Neutron**, qui donne au NPU l'adresse du microcode, des poids et des données.
4. Le **NPU** exécute d'un coup toutes les couches regroupées dans ce `NeutronGraph`.
5. Le CPU reprend la main pour les dernières petites opérations (`Softmax`…) et affiche le résultat.

!!! tip "Netron et Neutron, deux choses différentes"
    **Neutron** est le NPU de NXP (et son convertisseur). **Netron** est un logiciel gratuit pour **visualiser** un réseau de neurones. On utilise les deux, ne les confondez pas.

!!! abstract "À retenir"
    Dans un modèle converti, **tout ce qui est dans un `NeutronGraph` tourne sur le NPU**, tout le reste tourne sur le CPU. Le CPU reste le chef d'orchestre.

## Partie 6 — Les outils : MCUXpresso IDE et eIQ Toolkit

Deux environnements, deux rôles : **eIQ Toolkit** fabrique le modèle sur le PC, **MCUXpresso IDE** fabrique le programme de la carte.

| Outil | Rôle | Partie du cours |
| --- | --- | --- |
| **eIQ Portal** (dans eIQ Toolkit) | Importer les images, choisir un modèle, l'entraîner, l'évaluer, l'exporter en int8 | 8 |
| **Model Tool** (dans eIQ Toolkit) | Ouvrir un modèle, voir son graphe, le **convertir** pour Neutron | 9, 10 |
| **Neutron Converter** | Le convertisseur lui-même, appelé par le Model Tool ou en ligne de commande. **Une version par version de SDK** | 9 |
| **Netron** | Visualiser un réseau, ses couches et ses tenseurs | 10 |
| **SDK MCUXpresso** | Pilotes de la carte, exemples, **TensorFlow Lite Micro** et **pilote Neutron** (composant eIQ) | 11 |
| **MCUXpresso IDE** | Éditer, compiler, flasher, déboguer, terminal série | 11 |

**6.1 eIQ Toolkit et eIQ Portal**

**eIQ** (*edge intelligence*) est l'environnement d'IA embarquée de NXP. eIQ Portal s'ouvre sur deux grands boutons : **CREATE PROJECT** pour la partie apprentissage, **MODEL TOOL** pour regarder et convertir un modèle.

![eIQ Portal : page d'accueil](../../../ia-embarquee/tp/tp1/img/16_eiq_portal.png)

*Figure 5 — La page d'accueil d'eIQ Portal.*

Le menu **SETTINGS** d'eIQ Portal permet de choisir la **version du Neutron Converter** : c'est le réglage le plus important de toute la chaîne (partie 9).

**6.2 MCUXpresso IDE et le SDK**

**MCUXpresso IDE** (basé sur Eclipse) réunit l'éditeur, le compilateur, le débogueur et un terminal série. Le **SDK** de la carte, glissé dans l'onglet **Installed SDKs**, apporte les pilotes et des centaines d'**exemples prêts à compiler**. On ne part jamais d'une page blanche : on **importe un exemple** et on le modifie.

![Version du SDK dans Installed SDKs](../../../ia-embarquee/tp/tp1/img/17_sdk_version.png)

*Figure 6 — Le SDK de la carte : `SDK_2.x_FRDM-MCXN947`, version 2.14.0.*

![Import d'un exemple du SDK](../../../ia-embarquee/tp/tp1/img/01_import_menu.png)

*Figure 7 — File → New → Import SDK example(s)…*

L'exemple qui nous sert de base est **`eiq_examples/tflm_label_image`** : il classe une image stockée dans la Flash et affiche la classe trouvée et le temps d'inférence.

!!! abstract "À retenir"
    **eIQ Toolkit** : entraîner (Portal), convertir et regarder (Model Tool). **MCUXpresso IDE + SDK** : compiler et flasher le programme qui exécute le modèle. Les deux doivent utiliser **la même version** de Neutron.

## Partie 7 — La chaîne complète, des photos à la carte

Un modèle d'IA ne s'écrit pas en C : il **s'apprend** sur le PC à partir d'images, puis il est **transformé** plusieurs fois. Chaque étape produit un fichier qui sert à la suivante.

![La chaîne eIQ](../../../ia-embarquee/cours/cours3/img/chaine_eiq.svg)

*Figure 8 — Les étapes de la chaîne : apprentissage dans eIQ Portal, conversion dans le Model Tool, déploiement dans MCUXpresso IDE.*

| Étape | Outil | Ce qui entre | Ce qui sort |
| --- | --- | --- | --- |
| 1. Préparer les images | Script Python | Photos brutes | `dataset/train/<classe>/`, `dataset/test/<classe>/` |
| 2. Importer | eIQ Portal, *Data Set Curator* | Dossier `dataset/` | Projet avec images étiquetées |
| 3. Entraîner | eIQ Portal, *Trainer* | Images + modèle de base | Modèle **float32** |
| 4. Évaluer | eIQ Portal, *Validate* | Images de test | Précision, matrice de confusion |
| 5. Quantifier, exporter | eIQ Portal, *Deploy* | Modèle float32 | `modele_int8.tflite` |
| 6. Convertir pour le NPU | Model Tool / Neutron Converter | `modele_int8.tflite` | `modele_npu.tflite` (avec `NeutronGraph`) |
| 7. Visualiser | Netron | Les deux `.tflite` | Vérification : entrée, sortie, couches NPU / CPU |
| 8. Exécuter | MCUXpresso IDE | Modèle en tableau C + image | Résultat et temps sur le terminal |

!!! abstract "À retenir"
    On **apprend en float32 sur le PC**, on **exécute en int8 sur la carte**. Entre les deux : la **quantification** (float32 → int8) puis la **conversion Neutron** (int8 → int8 + microcode du NPU).

## Partie 8 — Entraîner un modèle avec eIQ Toolkit

**8.1 Préparer les images**

Le réseau n'apprend que ce que montrent ses images. Trois règles suffisent pour commencer :

- **des classes équilibrées** : à peu près le même nombre d'images par classe (300 par fleur dans nos essais) ;
- **deux jeux séparés** : environ **80 %** des images pour l'entraînement (*train*), **20 %** pour le test (*test*). Les images de test ne servent **jamais** à apprendre : elles mesurent si le modèle reconnaît des images **nouvelles** ;
- **le même format partout** : images carrées **128 × 128** en couleurs **RGB**, préparées de la même façon pour l'entraînement **et** pour la carte.

eIQ Portal (importeur **Structured folders**) attend deux niveaux de dossiers ; le nom du dossier devient le nom de la classe :

```text
dataset_fleurs/          <- le dossier à sélectionner
├── train/
│   ├── marguerite/
│   ├── pissenlit/
│   └── ...
└── test/
    ├── marguerite/
    ├── pissenlit/
    └── ...
```

![Data Set Curator : bon import](../../../ia-embarquee/tp/tp2/img/03b_curator_bon_import.png)

*Figure 9 — Un import correct : 5 classes, 240 images d'entraînement et 60 de test par classe, aucune image sans étiquette.*

!!! warning "Les deux erreurs classiques"
    Sélectionner le dossier **au-dessus** de `dataset_fleurs/` : eIQ Portal crée deux classes `train` et `test`. Sélectionner un dossier **sans** `train/` et `test/` : toutes les images arrivent *Unlabeled*.

**8.2 Ne pas partir de zéro : l'apprentissage par transfert**

Entraîner un réseau à partir de rien demande des millions d'images et des jours de calcul. On part donc d'un réseau **déjà entraîné** sur ImageNet (1,2 million d'images). Ses premières couches savent déjà reconnaître des bords, des textures, des formes. On remplace seulement la **dernière couche** (une sortie par classe) et on ajuste doucement le reste.

![Transfer learning](../../../ia-embarquee/cours/cours3/img/transfer_learning.svg)

*Figure 10 — On garde l'extracteur appris sur ImageNet, on apprend une nouvelle tête avec nos classes.*

Résultat : quelques centaines d'images par classe et **deux minutes** de calcul sur un PC portable suffisent.

**8.3 Choisir le modèle de base**

L'assistant **SELECT MODEL** pose trois questions : le type de problème (**Classification**), la priorité (**Performance** = petit et rapide) et la cible (**MCU**). Pour notre carte, il propose un **MobileNet V2** de largeur **Alpha = 0.35**.

**MobileNet** est une famille de réseaux pensée pour l'embarqué. Son astuce : chaque convolution classique est remplacée par une convolution **par canal** (`DEPTHWISE_CONV_2D`) suivie d'une convolution **1 × 1** (`CONV_2D`). Le calcul est divisé par **8 à 9** pour une précision proche. **Alpha** règle le nombre de filtres : plus petit = plus rapide, mais moins précis.

**8.4 Les réglages de l'entraînement**

![Réglages du Trainer](../../../ia-embarquee/tp/tp2/img/03c_trainer_reglages.png)

*Figure 11 — Le panneau de réglages du Trainer.*

| Réglage | Signification | Valeur conseillée |
| --- | --- | --- |
| **Weight Initialization** | Point de départ des poids | `imagenet` (apprentissage par transfert) |
| **Input Size** | Taille de l'image d'entrée | `128,128,3` |
| **Epochs To Train** | Nombre de passages sur toutes les images | 10 |
| **Batch Size** | Images traitées avant chaque correction des poids | 10 |
| **Learning Rate** | Taille des corrections | 0.0001 (petit : on ne veut pas effacer ce qu'ImageNet a appris) |

**8.5 Lire les courbes et évaluer**

Pendant l'entraînement, deux courbes s'affichent : la **précision** (doit monter) et la **perte** (doit descendre), pour les images d'entraînement (ligne) et de test (points).

![Courbe de précision](../../../ia-embarquee/tp/tp2/img/04_trainer_precision_v2.png)

*Figure 12 — Précision sur 10 époques : l'entraînement monte jusqu'à 0,97, le test se stabilise vers 0,9.*

**C'est la courbe de test qui compte.** Si l'entraînement continue de progresser alors que le test stagne, le modèle commence à apprendre ses images **par cœur** (*surapprentissage*) : inutile d'aller plus loin.

Ensuite, **VALIDATE** passe toutes les images de test dans le modèle et dresse la **matrice de confusion** : une ligne par classe réelle, une colonne par classe prédite. La diagonale compte les bonnes réponses ; le reste montre **quelles classes sont confondues**.

![Matrice de confusion](../../../ia-embarquee/tp/tp2/img/06_confusion.png)

*Figure 13 — Matrice de confusion des 5 fleurs : la diagonale est bien remplie, quelques erreurs entre fleurs proches.*

**8.6 Quantifier et exporter en int8**

Le modèle entraîné est en float32. Le NPU veut de l'int8 : à l'export (**DEPLOY**), eIQ Portal le **quantifie**. Chaque tenseur reçoit deux nombres, un pas `scale` et un décalage `zero_point` :

```text
valeur réelle ≈ scale × (q − zero_point)        q entier de −128 à 127
```

![Quantification affine](../../../ia-embarquee/cours/cours3/img/quantification.svg)

*Figure 14 — L'intervalle des valeurs réelles est découpé en 256 pas réguliers.*

Pour choisir ces pas, eIQ Portal fait passer quelques images dans le modèle (**calibration**, réglage *Number of Samples*) et mesure l'intervalle réel de chaque couche.

![Réglages d'export](../../../ia-embarquee/tp/tp2/img/08_export_v2.png)

*Figure 15 — Les réglages d'export : TensorFlow Lite, int8 en entrée et en sortie, quantification Per Channel.*

| Réglage d'export | Valeur | Pourquoi |
| --- | --- | --- |
| Format | **TensorFlow Lite** | Le format que lisent le convertisseur et la carte |
| Input / Output Data Type | **int8** / **int8** | Le NPU et le programme de la carte travaillent en int8 |
| Quantization | **Per Channel** | Un pas par filtre : plus précis que Per Tensor |

!!! warning "Pas d'export direct pour le NPU"
    eIQ Portal ne sait pas exporter directement pour le NPU Neutron (c'est écrit dans ses notes de version). On exporte un `.tflite` **int8**, puis on le **convertit** avec le Model Tool : c'est la partie 9.

!!! example "Au TP"
    Importer le jeu de fleurs, laisser SELECT MODEL choisir le MobileNet V2, entraîner 10 époques (environ 2 minutes), lire la matrice de confusion, puis exporter `fleurs_int8.tflite` en int8 / Per Channel.

!!! abstract "À retenir"
    Train et test **séparés**, **apprentissage par transfert** depuis ImageNet, on surveille la **courbe de test**, on lit la **matrice de confusion**, on exporte en **int8 Per Channel**.

## Partie 9 — Convertir le modèle pour le NPU Neutron

**9.1 Ce que fait le convertisseur**

Le **Neutron Converter** prend un `.tflite` int8 ordinaire et rend un `.tflite` dans lequel toutes les couches que le NPU sait faire sont **regroupées** dans un ou plusieurs nœuds **`NeutronGraph`**. Il travaille en trois temps :

1. **Optimize** : simplifie le graphe (fusions de couches, suppressions inutiles) ;
2. **Extract** : regroupe les couches supportées qui se suivent en un `NeutronGraph` ;
3. **Generate** : découpe en tuiles, planifie, génère le **microcode** et réorganise les **poids** pour le NPU.

Ce qui n'est pas dans un `NeutronGraph` reste une couche normale, exécutée par le CPU.

**9.2 La règle d'or : même version partout**

Le microcode produit sur le PC doit être compris par le **pilote Neutron compilé dans le programme de la carte**. Les deux doivent venir de **la même version du SDK**. Sinon, au chargement du modèle, la carte **redémarre en boucle**.

![Boucle de redémarrage](../../../ia-embarquee/tp/tp1/img/19_reset_loop.png)

*Figure 16 — Le symptôme d'un convertisseur de mauvaise version : la carte redémarre sans arrêt.*

À faire **avant chaque conversion** :

1. Dans MCUXpresso IDE, onglet **Installed SDKs** : lire la version du SDK de la **carte** (`SDK_2.x_FRDM-MCXN947`), ici **2.14.0**.
2. Dans eIQ Portal, **SETTINGS → Neutron converter** : choisir **la même** version (**MCUXpresso SDK 2.14.0**).

![SETTINGS d'eIQ Portal](../../../ia-embarquee/tp/tp2/img/02_eiq_settings_neutron.png)

*Figure 17 — Le convertisseur réglé sur la version du SDK de la carte.*

**9.3 Convertir avec le Model Tool**

1. eIQ Portal → **MODEL TOOL** → **File → Open** le fichier `modele_int8.tflite`.
2. **File → Convert → TensorFlow Lite for Neutron**.
3. Cible (**Neutron target**) : **mcxn94x**. Vérifier que le chemin du convertisseur contient bien la version du SDK.
4. **Convert**, puis enregistrer sous `modele_npu.tflite`.

![Fenêtre de conversion](../../../ia-embarquee/tp/tp1/img/18_conversion.png)

*Figure 18 — La fenêtre de conversion : version du convertisseur, cible `mcxn94x`, options.*

La même chose en ligne de commande (exécutable du dossier `bin\neutron-converter\MCU_SDK_<version>\` d'eIQ Toolkit) :

```text
neutron-converter --input modele_int8.tflite --output modele_npu.tflite --target mcxn94x
```

**9.4 Choisir soi-même ce qui va sur le NPU : le *task mapping***

Par défaut, tout ce qui est supporté part sur le NPU. Le champ **Custom options** permet de garder des couches sur le CPU, pour mesurer leur coût ou contourner un problème :

| Option | Effet |
| --- | --- |
| `exclude-operator-types DEPTHWISE_CONV_2D` | Toutes les couches de ce type restent sur le CPU |
| `include-operator-types CONV_2D` | Seules les couches de ce type vont sur le NPU |
| `exclude-operators 14` | La couche n° 14 reste sur le CPU |
| `include-operators 0,1,2` | Seules ces couches vont sur le NPU |

![Option exclude-operators](../../../ia-embarquee/tp/tp1/img/21_config_E.png)

*Figure 19 — Conversion avec l'option `exclude-operators 14`.*

Une couche gardée **au milieu** du réseau le coupe en **deux** `NeutronGraph` : les données sortent du NPU, le CPU calcule lentement, puis le NPU repart. Une couche gardée **à la fin**, là où les données sont petites (comme `SOFTMAX`), ne coûte presque rien.

!!! example "Au TP"
    Régler SETTINGS sur la version du SDK, convertir `fleurs_int8.tflite` en `fleurs_npu.tflite`, puis essayer quelques *task mappings* et comparer les temps sur la carte.

!!! abstract "À retenir"
    Le convertisseur regroupe les couches supportées en **`NeutronGraph`** (microcode + poids). **Version du convertisseur = version du SDK de la carte**, sinon redémarrage en boucle.

## Partie 10 — Visualiser le réseau

Avant de flasher, on **regarde** le modèle. Deux outils au choix : **Netron** ([netron.app](https://netron.app), on glisse le fichier dans la page) ou le **Model Tool** d'eIQ Portal. Cliquer sur une couche affiche ses attributs, ses tenseurs et leurs paramètres de quantification.

**10.1 Avant / après conversion**

![Netron : modèle d'origine](../../../ia-embarquee/tp/tp1/img/15_netron_cpu.png)

*Figure 20 — Modèle **avant** conversion : une longue chaîne de `Conv2D` et `DepthwiseConv2D`, tout s'exécute sur le CPU.*

![Netron : modèle converti](../../../ia-embarquee/tp/tp1/img/14_netron_npu.png)

*Figure 21 — Le **même** modèle après conversion : un seul `NeutronGraph` (sur le NPU), puis 4 petites opérations CPU.*

| | Avant conversion | Après conversion |
| --- | --- | --- |
| Nombre d'opérateurs (MobileNet du TP) | 32 | 5 |
| Sur le NPU | rien | `NeutronGraph` = toutes les convolutions et le pooling |
| Sur le CPU | tout | `Slice`, `Reshape`, `Softmax`, `Dequantize` |
| Temps sur la carte | 336 ms | 12 ms |

Pour le modèle de fleurs entraîné dans eIQ Portal : **65** opérateurs avant conversion (35 `CONV_2D`, 17 `DEPTHWISE_CONV_2D`, 10 `ADD`…), **4** après (`NeutronGraph`, `SLICE`, `RESHAPE`, `SOFTMAX`).

**10.2 Les trois règles de lecture**

1. Tout nœud **`NeutronGraph`** s'exécute sur le **NPU**. Ses entrées constantes sont le **microcode** (quelques Ko) et les **poids réorganisés** (l'essentiel du fichier).
2. Tout opérateur TFLite **standard** encore visible s'exécute sur le **CPU**. Notez leur liste : il faudra les déclarer dans le programme (partie 11).
3. Un **seul** `NeutronGraph` est le cas idéal. Plusieurs `NeutronGraph` signifient des allers-retours NPU ↔ CPU.

![Réseau coupé en deux](../../../ia-embarquee/tp/tp1/img/22_netron_E.png)

*Figure 22 — Avec `exclude-operators 14`, la Conv2D n° 14 reste sur le CPU et coupe le réseau en deux `NeutronGraph`.*

**Un détail amusant :** dans le MobileNet du TP, le `NeutronGraph` sort 1 004 valeurs alors qu'il y a 1 001 classes. Le NPU calcule par **blocs de 4** ; le `Slice` du CPU retire les 3 valeurs en trop. C'est une contrainte matérielle visible dans le graphe.

**10.3 La check-list Netron**

| Vérifier | Valeur attendue |
| --- | --- |
| Entrée | `int8`, `[1, 128, 128, 3]` |
| Sortie | `int8`, `[1, N]` avec N = nombre de classes |
| Modèle converti | au moins un `NeutronGraph`, idéalement un seul |
| Opérateurs CPU | une courte liste en fin de réseau, notée pour l'ops resolver |

!!! abstract "À retenir"
    Dans Netron : **`NeutronGraph` = NPU**, le reste = CPU. On vérifie l'entrée int8 128 × 128 × 3, la sortie à N classes, et on note les opérateurs CPU.

## Partie 11 — Exécuter sur la carte

On part de l'exemple **`tflm_label_image`** du SDK, qui fonctionne déjà, et on remplace quelques fichiers.

**11.1 Le déroulé du programme**

```text
MODEL_Init()            charge le modèle, réserve la mémoire de travail (tensor arena)
boucle :
    IMAGE_GetImage()     copie l'image dans l'entrée du modèle
    MODEL_ConvertInput() pixels 0..255 -> int8 (on retire environ 128)
    MODEL_RunInference() exécute le graphe : NPU pour le NeutronGraph, CPU pour le reste
    MODEL_ProcessOutput() lit les scores, affiche la classe gagnante et le temps
```

C'est **TensorFlow Lite Micro** qui exécute le modèle sur le Cortex-M33. Quand il rencontre le `NeutronGraph`, il le confie au NPU par le pilote Neutron.

**11.2 Changer la photo à classer (projet MobileNet)**

Premier essai à faire avec l'exemple `tflm_label_image` tel quel (le MobileNet de NXP, 1 001 classes ImageNet) : lui donner **votre** photo. L'image n'est pas lue depuis un fichier au démarrage : elle est **compilée dans le programme**, sous forme d'un tableau C dans `source/image/image_data.h`. Changer de photo, c'est donc **régénérer ce fichier et recompiler**.

**Ce que la carte attend.** Le programme ne redimensionne rien : il copie les octets tels quels dans l'entrée du modèle. L'image doit faire exactement **128 × 128 pixels**, **3 couleurs RGB**, soit **128 × 128 × 3 = 49 152 octets**.

*Étape 1 — Choisir une photo.* Un objet qui fait partie des classes ImageNet (liste dans `labels.h`) : `banana`, `coffee mug`, `pizza`, `laptop`… L'objet doit **remplir l'essentiel du cadre**.

*Étape 2 — La convertir en `image_data.h`.* Dans un dossier `tools/` du projet, placer la photo et le script `img2c.py`. Il fait le même prétraitement qu'à l'entraînement : carré centré, 128 × 128, conversion BGR → RGB (OpenCV lit les images en BGR).

```python
# img2c.py : convertit une photo en image_data.h pour tflm_label_image
# Usage : python img2c.py pizza.jpg pizza
import sys
import cv2

src = sys.argv[1]
name = sys.argv[2] if len(sys.argv) > 2 else "mon_image"

img = cv2.imread(src)                         # lit en BGR
h, w = img.shape[:2]
c = min(h, w)                                 # carré centré : on coupe les bords
img = img[(h - c) // 2:(h - c) // 2 + c, (w - c) // 2:(w - c) // 2 + c]
img = cv2.resize(img, (128, 128), interpolation=cv2.INTER_AREA)
img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)    # le modèle attend du RGB

with open("image_data.h", "w") as f:
    f.write('#define STATIC_IMAGE_NAME "%s"\n' % name)
    f.write("static const uint8_t image_data[] = {\n")
    img.tofile(f, ", ", "0x%02X")
    f.write("\n};\n")
print("image_data.h écrit :", img.shape, "=", img.size, "octets")
```

Dans MCUXpresso : clic droit sur `tools/` → **Show in Local Terminal → Git Bash**, installer une fois `python -m pip install opencv-python numpy`, puis lancer `python img2c.py pizza.jpg pizza`. Le script doit afficher **`(128, 128, 3) = 49152 octets`**.

![Conversion d'une photo avec img2c.py](../../../ia-embarquee/tp/tp1/img/11_img2c.png)

*Figure 23 — La conversion : chaque image donne bien 49 152 octets.*

*Étape 3 — Remplacer, recompiler, tester.*

1. Garder l'original : renommer `source/image/image_data.h` en `image_data_stopwatch.h`.
2. Copier le nouveau `image_data.h` dans `source/image/`, puis clic droit sur le projet → **Refresh** (F5).
3. **Build**, puis **Debug** → **Resume**.
4. Lire la ligne `Detected: ...` dans le terminal série.

![Résultat avec une photo de pizza](../../../ia-embarquee/tp/tp1/img/12_pizza.png)

*Figure 24 — La nouvelle image dans `source/image` et le résultat : pizza (96 %) en 12 ms.*

!!! tip "« No label detected (0%) » ?"
    Aucune classe ne dépasse le seuil d'affichage (`DETECTION_TRESHOLD`, 23 % dans `source/demo_config.h`). Baissez-le à 5 et recompilez pour voir quand même la meilleure classe. Souvent, c'est que l'objet est trop petit dans l'image ou qu'il n'existe pas dans ImageNet.

**À observer :** le temps d'inférence **ne change pas** d'une photo à l'autre, car le réseau fait toujours les mêmes calculs. Seuls la classe et le score changent. Pour tester plusieurs photos sans recompiler à chaque fois, le TP met plusieurs images dans le même fichier et les parcourt avec une boucle `for`.

**11.3 Charger un nouveau modèle dans le projet MobileNet (exemple : les fleurs)**

On garde le projet `tflm_label_image` qui fonctionne, et on remplace le MobileNet de NXP (1 001 classes) par **votre** modèle converti, par exemple `fleurs_npu.tflite` (MobileNet V2, 5 fleurs, sorti de la partie 9). Le reste du programme ne change pas.

| Fichier | Ce qu'il contient | Ce qu'il faut faire |
| --- | --- | --- |
| `source/model/model_data.h` | Le `.tflite` sous forme de tableau C (en Flash) | Remplacer les octets, changer **`MODEL_NAME`** et **`kTensorArenaSize`** |
| `source/model/model_mobilenet_ops_npu.cpp` (ops resolver) | La liste des opérateurs compilés dans le programme | Les opérateurs **CPU** vus dans Netron, plus `NEUTRON_GRAPH` |
| `source/labels.h` | Le nom de chaque classe | Les 5 fleurs, **dans l'ordre d'eIQ Portal** |
| `source/image/image_data.h` | L'image à classer | Une photo de fleur convertie avec `img2c.py` (partie 11.2) |

*Étape 1 — Sauvegarder.* Copier `source/model/model_data.h` dans `tools/` sous deux noms : `model_data_dorigin.h` (le point de départ du script) et `model_data_mobilenet.h` (pour revenir au MobileNet plus tard). Copier aussi `fleurs_npu.tflite` dans `tools/`.

*Étape 2 — Transformer le `.tflite` en `model_data.h`.* Le fichier d'origine contient, en plus des octets du modèle, des réglages utiles (placement en Flash, alignement, taille de la mémoire de travail). Le script `swap_model.py` **garde cet en-tête** et remplace seulement les octets :

```python
# swap_model.py : remplace les octets du modèle dans le model_data.h d'origine
# Usage : python swap_model.py model_data_dorigin.h fleurs_npu.tflite
import sys, re

orig_h, tflite = sys.argv[1], sys.argv[2]
txt = open(orig_h, encoding="utf-8", errors="ignore").read()
data = open(tflite, "rb").read()

# repère le tableau model_data[] ... = { ... };
m = re.search(r"(model_data\s*\[\s*\][^=]*=\s*\{)(.*?)(\}\s*;)", txt, re.S)
if not m:
    sys.exit("Tableau model_data introuvable dans " + orig_h)

lines = ["    " + ", ".join("0x%02X" % b for b in data[i:i+16]) + ","
         for i in range(0, len(data), 16)]
new = txt[:m.start(2)] + "\n" + "\n".join(lines) + "\n" + txt[m.end(2):]

# met à jour une éventuelle longueur codée en dur
new = re.sub(r"(model_data_len\s*=\s*)\d+", r"\g<1>%d" % len(data), new)

open("model_data.h", "w", encoding="utf-8").write(new)
print("model_data.h écrit :", len(data), "octets (en-tête d'origine conservé)")
```

Dans le terminal ouvert sur `tools/` : `python swap_model.py model_data_dorigin.h fleurs_npu.tflite`.

*Étape 3 — Ajuster deux lignes de `model_data.h`*, puis le copier à la place de `source/model/model_data.h` :

```c
#define MODEL_NAME "fleurs_npu"                  // sinon le terminal affiche encore l'ancien nom
constexpr int kTensorArenaSize = 300 * 1024;     // le MobileNet V2 demande ≈ 288 Ko de SRAM
```

Si l'arena est trop petite, le terminal le dit précisément (`Failed to resize buffer. Requested: ..., available ..., missing: ...`) : on la met un peu au-dessus de *Requested*.

*Étape 4 — Déclarer les opérateurs (ops resolver).* Ouvrir le modèle converti dans Netron et noter les opérateurs restés **hors** du `NeutronGraph`. Pour `fleurs_npu.tflite` : `SLICE`, `RESHAPE`, `SOFTMAX`. Dans `model_mobilenet_ops_npu.cpp`, garder les `#include` et écrire :

```cpp
tflite::MicroOpResolver &MODEL_GetOpsResolver()
{
    static tflite::MicroMutableOpResolver<4> s_microOpResolver;   // au moins le nombre de Add...

    s_microOpResolver.AddSlice();       // opérateurs exécutés par le CPU
    s_microOpResolver.AddReshape();
    s_microOpResolver.AddSoftmax();
    s_microOpResolver.AddCustom(tflite::GetString_NEUTRON_GRAPH(),   // le morceau exécuté par le NPU
                                tflite::Register_NEUTRON_GRAPH());

    return s_microOpResolver;
}
```

Un opérateur manquant empêche le modèle de démarrer (`Didn't find op for builtin opcode ...`) ; un opérateur en trop coûte seulement un peu de Flash. C'est pourquoi le TP, qui essaie plusieurs *task mappings*, déclare d'un coup tous les opérateurs possibles (`<11>`).

*Étape 5 — Remplacer les classes.* Dans `source/labels.h`, remplacer le contenu du tableau (les 1 001 noms ImageNet) par les 5 fleurs, en gardant la ligne de déclaration :

```c
    "marguerite",
    "pissenlit",
    "rose",
    "tournesol",
    "tulipe"
```

La sortie n° 0 du modèle correspond au premier nom, la n° 1 au deuxième… **L'ordre doit être celui d'eIQ Portal** (celui des lignes de la matrice de confusion, en général alphabétique).

*Étape 6 — Une photo de fleur, puis tester.* Convertir une photo de fleur avec `img2c.py` (partie 11.2), la copier dans `source/image/`, **Refresh** (F5), **Build**, **Debug**, **Resume**. Le terminal doit afficher le nouveau nom de modèle et une fleur :

![Le modèle de fleurs sur la carte](../../../ia-embarquee/tp/tp2/img/09_resultat_carte.png)

*Figure 25 — Le modèle de fleurs chargé dans le projet MobileNet : tournesol (80 %) en 16 ms.*

!!! tip "Revenir au MobileNet de NXP"
    Recopier `model_data_mobilenet.h` sous le nom `source/model/model_data.h`, remettre l'ops resolver et le `labels.h` d'origine. Gardez une copie de ces fichiers avant de les modifier.

**11.4 Compiler, flasher, lire le résultat**

1. **Build** (marteau) : vérifier `0 errors` et regarder le **résumé mémoire** (Flash et SRAM).
2. **Debug** avec la sonde **MCU-Link** (LinkServer), puis **Resume** (F8).
3. Ouvrir le **terminal série** : **115 200 bauds, 8 bits, sans parité, 1 bit de stop**.

![Résumé mémoire de compilation](../../../ia-embarquee/tp/tp1/img/04_build.png)

*Figure 26 — Le résumé mémoire : le modèle occupe près de la moitié d'une banque de Flash, la tensor arena une bonne part de la SRAM.*

**11.5 Les mesures de référence**

| Modèle | Exécution | Temps d'inférence | Résultat |
| --- | --- | --- | --- |
| MobileNet V1 0.25, 1 001 classes (NXP) | NPU | 12 ms | pizza (96 %) |
| MobileNet V1 0.25, 1 001 classes (NXP) | CPU seul | 336 ms | pizza (96 %) |
| MobileNet V2 0.35, 5 fleurs (eIQ Portal) | NPU | 16 ms | tournesol (80 %) |

Ce qu'on en retient :

- le NPU accélère d'environ **28 fois** pour **la même réponse** ;
- le temps **ne dépend pas de l'image** : le réseau fait toujours les mêmes calculs ;
- pour comparer deux essais, garder la **même configuration** de compilation (Debug contre Debug) et faire **plusieurs mesures**.

**11.6 Quand ça ne marche pas**

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| La carte redémarre en boucle au chargement du modèle | Convertisseur d'une autre version que le SDK | Même version dans Installed SDKs et SETTINGS, reconvertir |
| `Didn't find op for builtin opcode ...` | Opérateur absent de l'ops resolver | L'ajouter (liste lue dans Netron) |
| `Failed to resize buffer ... missing` | Tensor arena trop petite | Augmenter `kTensorArenaSize` au-dessus de la valeur *Requested* (par exemple `300 * 1024`) |
| L'ancien nom de modèle s'affiche | `MODEL_NAME` non modifié | Le changer dans `model_data.h` |
| Réponses fausses mais toujours « décalées » | Ordre de `labels.h` différent d'eIQ Portal | Réordonner `labels.h` |
| Toujours la même classe | Image de mauvaise taille ou en BGR, modèle exporté en float32 | Refaire `image_data.h`, vérifier l'entrée int8 dans Netron |

!!! example "Au TP"
    Faire tourner le MobileNet fourni sur une série d'images (une boucle sur plusieurs images), comparer NPU et CPU, puis remplacer le modèle par le vôtre, compter les bonnes réponses sur les photos de fleurs et noter le temps d'inférence pour chaque *task mapping*.

!!! abstract "À retenir"
    Quatre fichiers à changer : **modèle** (`MODEL_NAME`, arena), **ops resolver**, **labels** (ordre d'eIQ Portal), **image** (128 × 128 RGB). Le terminal série donne la classe, le score et le temps.

## Partie 12 — À retenir, testez-vous, glossaire

**Les 8 idées du cours**

1. La carte **FRDM-MCXN947** : 2 Cortex-M33 à 150 MHz, un NPU eIQ Neutron, **2 Mo de Flash** (poids) et **512 Ko de SRAM** (calculs).
2. Un réseau de neurones, c'est surtout des **MAC** : des millions par image.
3. **CPU** souple mais lent, **GPU** rapide mais gourmand, **NPU** spécialisé, rapide et économe.
4. Un NPU : **matrice de MAC**, **int8**, **mémoire locale + DMA**, **microcode préparé hors ligne**, **liste d'opérateurs limitée**.
5. **eIQ Portal** entraîne (transfert depuis ImageNet) et exporte en **int8**.
6. Le **Neutron Converter** regroupe les couches supportées en **`NeutronGraph`** ; sa version doit être **celle du SDK de la carte**.
7. **Netron** montre ce qui tourne sur le NPU (`NeutronGraph`) et sur le CPU (le reste).
8. Sur la carte, on change **modèle, ops resolver, labels, image** ; le NPU va **~28 fois** plus vite que le CPU, pour la même réponse.

**Testez-vous**

??? question "1. Pourquoi un modèle float32 ne peut-il pas aller directement sur le NPU Neutron ?"
    Le NPU ne calcule qu'en entiers 8 bits. Il faut d'abord **quantifier** le modèle en int8 (export d'eIQ Portal), puis le **convertir** avec le Neutron Converter.

??? question "2. Citez deux différences entre un GPU et un NPU."
    Le GPU est programmable pour tout calcul parallèle, travaille surtout en flottant et consomme des dizaines à des centaines de watts avec une mémoire externe de plusieurs Go. Le NPU ne fait que les couches de réseaux de neurones prévues, en int8, avec une petite mémoire locale et très peu d'énergie.

??? question "3. Le MobileNet du TP fait 14 millions de MAC par image et tourne en 12 ms sur le NPU. Combien d'images par seconde ? Combien de MAC par seconde ?"
    1000 / 12 ≈ **83 images par seconde**. 14 M / 0,012 s ≈ **1,2 milliard de MAC par seconde**.

??? question "4. À quoi servent les images de test ? Peut-on les utiliser pour entraîner ?"
    Elles mesurent si le modèle reconnaît des images **qu'il n'a jamais vues**. Si on entraîne dessus, la mesure devient trop optimiste et ne dit plus rien du comportement sur la carte.

??? question "5. Pendant l'entraînement, la précision d'entraînement atteint 0,99 mais celle de test plafonne à 0,85 depuis l'époque 4. Que se passe-t-il ?"
    **Surapprentissage** : le modèle apprend ses images par cœur. On peut s'arrêter vers 4 époques, ajouter des images ou de l'augmentation de données.

??? question "6. Juste après avoir flashé un modèle converti, la carte redémarre en boucle. Que vérifiez-vous en premier ?"
    Que la version du **Neutron Converter** (eIQ Portal → SETTINGS) est la même que celle du **SDK de la carte** (Installed SDKs, ligne `SDK_2.x_FRDM-MCXN947`).

??? question "7. Dans Netron, un modèle converti contient : `NeutronGraph`, `MUL`, `NeutronGraph`, `SOFTMAX`. Qu'est-ce qui tourne sur le CPU ? Est-ce une bonne conversion ?"
    `MUL` et `SOFTMAX` tournent sur le CPU. Le `MUL` au milieu coupe le réseau en deux `NeutronGraph` : allers-retours NPU ↔ CPU, donc plus lent. Il faudrait éviter cette couche dans l'architecture du modèle.

??? question "8. Pourquoi un `SOFTMAX` sur le CPU coûte-t-il presque rien, alors qu'une convolution gardée au milieu du réseau coûte cher ?"
    Le `SOFTMAX` est à la fin et ne traite que N valeurs. Une convolution au milieu traite une grande image intermédiaire sur le CPU, lentement, et coupe le réseau en deux.

??? question "9. Netron montre `NeutronGraph`, `SLICE`, `RESHAPE`, `SOFTMAX`. Que mettez-vous dans l'ops resolver ?"
    `AddSlice()`, `AddReshape()`, `AddSoftmax()` et `AddCustom(GetString_NEUTRON_GRAPH(), Register_NEUTRON_GRAPH())`, avec au moins `<4>` dans `MicroMutableOpResolver`.

??? question "10. La carte annonce `rose` pour toutes les tulipes et `tournesol` pour toutes les roses, avec des scores élevés. Cause ?"
    L'ordre des noms dans `labels.h` n'est pas celui des classes d'eIQ Portal.

**Glossaire**

| Terme | Définition |
| --- | --- |
| MCU | Microcontrôleur : processeur, mémoires et périphériques dans une seule puce |
| NPU | *Neural Processing Unit* : accélérateur dédié aux réseaux de neurones |
| MAC | Multiplication-accumulation `acc ← acc + x × w`, l'opération de base d'un réseau |
| int8 / float32 | Entier sur 8 bits / nombre à virgule sur 32 bits |
| Quantification | Passage de float32 à int8 avec un pas (`scale`) et un décalage (`zero_point`) |
| Apprentissage par transfert | Partir d'un réseau déjà entraîné et ne réapprendre que la fin |
| Époque | Un passage sur toutes les images d'entraînement |
| Surapprentissage | Le modèle apprend ses images par cœur et reconnaît mal les nouvelles |
| Matrice de confusion | Tableau classe réelle × classe prédite |
| `.tflite` | Fichier TensorFlow Lite : opérateurs, tenseurs et poids d'un modèle |
| NeutronGraph | Opérateur qui regroupe les couches exécutées par le NPU |
| Task mapping | Répartition des couches entre NPU et CPU |
| Tensor arena | Zone de SRAM où TensorFlow Lite Micro range les calculs intermédiaires |
| Ops resolver | Liste des opérateurs compilés dans le programme de la carte |
| Netron | Logiciel de visualisation de réseaux de neurones (à ne pas confondre avec Neutron) |

**Pour aller plus loin :** les cours de l'unité E4 temps plein détaillent chaque partie : [la carte](../../../ia-embarquee/cours/cours1/index.md), [les architectures NPU](../../../ia-embarquee/cours/cours2/index.md), [la chaîne eIQ](../../../ia-embarquee/cours/cours3/index.md).

**Sources**

- NXP, [fiche produit MCX N](https://www.nxp.com/docs/en/fact-sheet/MCXNFS.pdf) : CPU, mémoires, gain « jusqu'à 42× ».
- NXP, [Introducing the eIQ Neutron NPU](https://nxp.com/company/about-nxp/smarter-world-blog/BL-INTRODUCING-THE-NXP-EIQ-NPU) : blocs de l'architecture Neutron.
- NXP et Politecnico di Torino, [eIQ Neutron: Redefining Edge-AI Inference with Integrated NPU and Compiler Innovations](https://arxiv.org/abs/2509.14388) (2025) : unités de produit scalaire, flux *output stationary*, tuiles.
- NXP, [Neutron Converter](https://eiq.nxp.com/learning-hub/tools/neutronSdk/softwareTools/NeutronConverter.html) · [compatibilité Neutron SDK / MCUXpresso SDK](https://eiq.nxp.com/learning-hub/tools/neutronSdk/userGuide/mcuxCompatMatrix.html) · [notes de version eIQ Toolkit](https://www.nxp.com/docs/en/release-note/EIQTRN.pdf).
- NXP Community, [How to get started with NPU and ML in MCX](https://community.nxp.com/t5/MCX-Microcontrollers-Knowledge/How-to-get-started-with-NPU-and-ML-in-MCX-Microcontrollers/ta-p/1788440) : opérateurs supportés.
- TensorFlow, [modèles MobileNet V1](https://github.com/tensorflow/models/blob/master/research/slim/nets/mobilenet_v1.md) · [TensorFlow Lite for Microcontrollers](https://www.tensorflow.org/lite/microcontrollers).
- M. Horowitz, *Computing's Energy Problem (and what we can do about it)*, ISSCC 2014 : énergie des opérations 8 bits et 32 bits.
- Mesures : essais de l'unité sur FRDM-MCXN947, MCUXpresso IDE 11.9.0, SDK 2.14.0, eIQ Toolkit 1.17, configuration Debug. Vos chiffres varieront un peu.
