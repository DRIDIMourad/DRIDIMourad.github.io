# Partie 3 — Les données en mémoire

Déclarer des données en assembleur (.byte, .word, .int/.long, .quad, .ascii/.asciz, .fill, .lcomm), les aligner avec .align, utiliser les étiquettes et le symbole point, puis observer la mémoire du programme avec gdb (x/NFU).

[:material-arrow-left: Retour au CM2](index.md){ .md-button }
[:material-play-circle: Ouvrir le module en plein écran](simulateurs/partie3/index.html){ .md-button .md-button--primary target="_blank" }

## Animations et simulateurs

<iframe id="cm2-p3" src="../simulateurs/partie3/index.html" title="Partie 3 — Les données en mémoire : animations et simulateurs" loading="lazy" style="width: 100%; height: 900px; border: 1px solid var(--md-default-fg-color--lightest); border-radius: 6px;"></iframe>

<script>
(function () {
  var f = document.getElementById("cm2-p3");
  if (!f) return;
  window.addEventListener("message", function (e) {
    if (e.source === f.contentWindow && e.data && e.data.type === "anim-height") f.style.height = (e.data.h + 4) + "px";
  });
})();
</script>

## À retenir

- **.byte** = 1 octet, **.word** = 2, **.int**/**.long** = 4, **.quad** = 8 ; les valeurs sont rangées en little-endian.
- **.asciz** ajoute le \0 final, **.ascii** non.
- **.align n** ajoute des octets de remplissage pour que la donnée suivante soit à une adresse multiple de n.
- **len = . - msg** calcule une longueur au moment de l'assemblage.
- Dans gdb, **x/NFU adresse** : N éléments, format F (x, d, c, s…), taille U (b, h, w, g). Sans taille, gdb reprend la dernière utilisée.
