# Partie 1 — La mémoire centrale

Comment la mémoire est organisée : le processeur, la mémoire et les entrées/sorties reliés par trois bus ; la case mémoire (toujours 1 octet) et son adresse ; le mot (2, 4 ou 8 octets) ; le nombre de bits de l'adresse ; l'alignement ; le boutisme (little-endian et big-endian).

[:material-arrow-left: Retour au CM2](index.md){ .md-button }
[:material-play-circle: Ouvrir le module en plein écran](simulateurs/partie1/index.html){ .md-button .md-button--primary target="_blank" }

## Animations et simulateurs

<iframe id="cm2-p1" src="../simulateurs/partie1/index.html" title="Partie 1 — La mémoire centrale : animations et simulateurs" loading="lazy" style="width: 100%; height: 900px; border: 1px solid var(--md-default-fg-color--lightest); border-radius: 6px;"></iframe>

<script>
(function () {
  var f = document.getElementById("cm2-p1");
  if (!f) return;
  window.addEventListener("message", function (e) {
    if (e.source === f.contentWindow && e.data && e.data.type === "anim-height") f.style.height = (e.data.h + 4) + "px";
  });
})();
</script>

## À retenir

- Une case mémoire contient **toujours 1 octet** et porte un numéro : son **adresse**.
- Un **mot** regroupe 2, 4 ou 8 cases ; sa taille est fixée par le processeur.
- Une adresse sur **n bits** permet de numéroter **2ⁿ** cases.
- Une donnée de t octets est **alignée** si son adresse est un multiple de t.
- Le x86 est **little-endian** : l'octet de poids faible est rangé à la plus petite adresse.
