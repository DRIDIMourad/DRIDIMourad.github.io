# CM1 : Systèmes de numération et arithmétique binaire

**Plan :** systèmes de numération · conversion entre bases · arithmétique binaire · codage des caractères.

[:material-file-pdf-box: Télécharger la présentation (PDF)](CM1-numeration-arithmetique-binaire.pdf){ .md-button .md-button--primary }

<object data="CM1-numeration-arithmetique-binaire.pdf" type="application/pdf" width="100%" style="aspect-ratio: 16 / 9; min-height: 420px;">
  <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="CM1-numeration-arithmetique-binaire.pdf">Ouvrir la présentation</a>.</p>
</object>

## Animations et simulateurs

Pour manipuler les notions du cours, dans l'ordre des chapitres : l'octet et les poids, les unités de capacité, la conversion vers le décimal, les divisions successives, les paquets de 3 ou 4 bits, l'addition binaire, le complément à 2, le débordement et le codage des caractères. Changez les valeurs, avancez étape par étape, puis entraînez-vous dans l'onglet **★ S'entraîner** : des exercices tirés au hasard, corrigés avec la méthode du cours.

[:material-play-circle: Ouvrir les simulateurs en plein écran](simulateurs/index.html){ .md-button .md-button--primary target="_blank" }

<iframe id="cm1-simu" src="simulateurs/index.html" title="Simulateurs : numération et arithmétique binaire" loading="lazy" style="width: 100%; height: 900px; border: 1px solid var(--md-default-fg-color--lightest); border-radius: 6px;"></iframe>

<script>
(function () {
  var f = document.getElementById("cm1-simu");
  if (!f) return;
  window.addEventListener("message", function (e) {
    if (e.source === f.contentWindow && e.data && e.data.type === "anim-height") f.style.height = (e.data.h + 4) + "px";
  });
})();
</script>
