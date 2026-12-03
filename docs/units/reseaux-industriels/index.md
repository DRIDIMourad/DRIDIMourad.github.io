# Application des réseaux industriels

Comment deux machines d'un atelier échangent-elles des données ? Dans cette unité, vous partez des bits sur un câble (modèle OSI, liaisons série, codages), vous montez jusqu'à Ethernet, TCP/IP et la programmation des sockets, puis vous arrivez aux réseaux de l'usine (Modbus, CAN, Profibus). Le TP final met tout en pratique : une messagerie client/serveur en C, en UDP puis en TCP multi-clients.

**Ordre conseillé :** CM1 → CM2 → CM3 → TP.

<div class="grid cards" markdown>

-   **[CM1 : Modèle OSI et transmission](cours/cm1/index.md)**

    Le modèle OSI et l'encapsulation, la transmission numérique, les liaisons série (boucle 20 mA, RS232, RS485), les codages en ligne.

-   **[CM2 : Ethernet, TCP/IP et sockets](cours/cm2/index.md)**

    Topologies et accès au support, IP et l'adressage, TCP et UDP, le modèle client/serveur, la programmation des sockets.

-   **[CM3 : Bus de terrain](cours/cm3/index.md)**

    Pourquoi un bus de terrain, les modèles d'échange, l'accès au support, 4-20 mA, HART, Modbus, CAN, Profibus, choisir un réseau.

-   **[TP : Messagerie client/serveur en UDP puis en TCP multi-clients](tp/tp1/index.md)**

    Programmation des sockets en C (Winsock), observation des connexions avec netstat, comparaison UDP / TCP.

</div>

## Animation : deux PC qui communiquent

Avant le premier cours, ou pour réviser : suivez pas à pas un message qui voyage d'un PC à l'autre, couche par couche, à travers l'équipement du milieu (6 cas, dont le bus CAN, avec exemples).

[:material-play-circle: Ouvrir l'animation en plein écran](animation-deux-pc/index.html){ .md-button .md-button--primary target="_blank" }

<iframe id="anim-deux-pc" src="animation-deux-pc/index.html" title="Deux PC qui communiquent" loading="lazy" style="width: 100%; height: 1700px; border: 1px solid var(--md-default-fg-color--lightest); border-radius: 4px;"></iframe>

<script>
(function () {
  var f = document.getElementById("anim-deux-pc");
  if (!f) return;
  function ajuste() {
    try { f.style.height = f.contentWindow.document.documentElement.scrollHeight + "px"; } catch (e) {}
  }
  f.addEventListener("load", function () {
    ajuste();
    try { new ResizeObserver(ajuste).observe(f.contentWindow.document.body); } catch (e) {}
  });
  window.addEventListener("message", function (e) {
    if (e.source === f.contentWindow && e.data && e.data.type === "anim-height") f.style.height = e.data.h + "px";
  });
})();
</script>
