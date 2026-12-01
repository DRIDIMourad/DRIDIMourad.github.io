# IA Embarqué avec les architectures NPU (Unité OUAP)

!!! info "Public"
    Cette unité s'adresse aux étudiants de **E4 (Temps plein)**. Les étudiants de E4FR suivent l'unité [IA embarqué](../ia-embarque-e4fr/index.md).

![IA embarquée : un réseau de neurones entraîné, quantifié puis exécuté sur le NPU du MCX N947](img/ia-embarquee.svg)

Faire tourner un réseau de neurones **sur un microcontrôleur**, sans PC ni cloud : la carte voit une image, la reconnaît en quelques millisecondes grâce à son accélérateur **NPU**, et réagit (LED, message). Dans cette unité, vous entraînez vos propres modèles, vous les adaptez au matériel et vous construisez de vrais petits systèmes intelligents.

<a class="livre3d-teaser" href="livre-3d/">
  <img src="img/livre3d.svg" alt="Un livre ouvert dont les pages font surgir la carte, le NPU, des fleurs, un feu et des drones">
  <span class="livre3d-teaser__texte">
    <span class="livre3d-teaser__kicker">Nouveau · en 3D</span>
    <strong>Feuilletez l'unité comme un livre pop-up</strong>
    <span>La carte, le NPU, les cours, les TD, les TP et le projet surgissent des pages : cliquez sur un élément pour ouvrir le chapitre.</span>
    <span class="livre3d-teaser__bouton">Ouvrir le livre animé →</span>
  </span>
</a>

**Ce que vous saurez faire :** entraîner un classifieur d'images, le quantifier en int8, le convertir pour le NPU eIQ Neutron, l'intégrer dans un firmware et le faire réagir au monde réel.

**Matériel :** carte NXP FRDM-MCXN947, MCUXpresso IDE, eIQ Toolkit, Netron.

<div class="grid cards" markdown>

-   ![La carte FRDM-MCXN947](img/cours1.svg)

    **[Cours 1 : Initiation à la carte FRDM-MCXN947](cours/cours1/index.md)**

    Le microcontrôleur, sa mémoire, ses broches et ses outils.

-   ![Prise en main de la FRDM-MCXN947](img/td1.svg)

    **[TD1 : Prise en main de la carte](td/td1/index.md)**

    LED RGB, boutons, puis les tâches FreeRTOS d'un drone.

-   ![Classification sur NPU](img/tp1.svg)

    **[TP1 : Classification d'images sur NPU](tp/tp1/index.md)**

    Lancer un premier réseau sur la carte, comparer CPU et NPU.

-   ![Entraînement](img/tp2.svg)

    **[TP2 : Entraîner son modèle avec eIQ Portal](tp/tp2/index.md)**

    Jeu de fleurs, entraînement, quantification, déploiement.

-   ![Détection de feu](img/tp3.svg)

    **[TP3 : Détecter un feu sur le NPU](tp/tp3/index.md)**

    Fausses alarmes, feux manqués, LED d'alerte et bouton.

-   ![Flotte de drones](img/projet1.svg)

    **[Projet 1 : Flotte de drones de détection d'accidents](projet/projet1/index.md)**

    Projet évalué : un drone qui voit un accident et prévient ses voisins.

</div>
