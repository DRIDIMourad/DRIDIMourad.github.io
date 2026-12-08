# TP2 : La mémoire centrale

[:material-file-pdf-box: Télécharger l'énoncé (PDF)](TP2-Memoire-centrale-enonce.pdf){ .md-button .md-button--primary }

??? note "Voir l'énoncé ici"
    <object data="TP2-Memoire-centrale-enonce.pdf" type="application/pdf" width="100%" style="min-height: 800px;">
      <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="TP2-Memoire-centrale-enonce.pdf">Ouvrir l'énoncé</a>.</p>
    </object>

**Objectif :** voir où et comment un programme range ses données en mémoire : construire un exécutable minimal et l'inspecter, observer la mémoire avec SASM et gdb, traduire des déclarations C en assembleur.

**Prérequis :** [CM2 : La mémoire centrale](../../cours/cm2/index.md), en particulier la [partie 2](../../cours/cm2/partie2.md) (du programme à l'exécutable) et la [partie 3](../../cours/cm2/partie3.md) (directives, gdb).

## Mise en route

Sur votre machine Linux :

```bash
sudo apt update
sudo apt install build-essential sasm gcc gdb binutils gcc-multilib
```

Puis ouvrez SASM et réglez les options comme indiqué dans l'énoncé (mode x86, assembleur GAS, options 32 bits). Pour compiler sans SASM :

```bash
gcc -m32 exo2.s -g -o exo2 -no-pie -z noexecstack
```

## Les exercices

| Exercice | Ce qu'on fait | Outils |
| --- | --- | --- |
| 1 | Un exécutable minimal (`_start`), assemblé avec `as` et lié avec `ld` : type de fichier, en-tête ELF, sections, octets du fichier, segfault | `file`, `readelf`, `size`, `hexdump`, `gdb` |
| 2 | La mémoire d'un programme : alignement, little-endian, chaînes | `size`, SASM, `gdb` (`x/NFU`) |
| 3 | Traduire des déclarations C en assembleur, dont un pointeur | `.byte`, `.int`, `.asciz`, `.long` |
| 4 | Retrouver un mot de passe caché dans un exécutable | `strings`, `objdump`, `gdb`, Ghidra |

## Atelier TP2

Pour vous entraîner pendant et après le TP : écrivez votre programme et voyez ses données octet par octet (sections, adresses, trous d'alignement), lancez des commandes gdb sur **votre** programme, vérifiez votre exercice 3, puis testez-vous avec le quiz.

[:material-play-circle: Ouvrir l'Atelier en plein écran](atelier/index.html){ .md-button .md-button--primary target="_blank" }

<iframe id="tp2-atelier" src="atelier/index.html" title="Atelier TP2 : mémoire, gdb et vérification" loading="lazy" style="width: 100%; height: 900px; border: 1px solid var(--md-default-fg-color--lightest); border-radius: 6px;"></iframe>

<script>
(function () {
  var f = document.getElementById("tp2-atelier");
  if (!f) return;
  window.addEventListener("message", function (e) {
    if (e.source === f.contentWindow && e.data && e.data.type === "anim-height") f.style.height = (e.data.h + 4) + "px";
  });
})();
</script>

!!! info "Un simulateur, pas une vraie machine"
    L'Atelier simule l'assembleur et gdb sur un sous-ensemble d'instructions ; les adresses supposent un `main` sans appel à la libc. En cas de doute, la vraie machine a toujours raison.

<p style="margin-top: 3rem; font-size: 0.6rem; text-align: right; opacity: 0.45;"><a href="correction-tp2.pdf">correction (pdf)</a> · <a href="correction-tp2.pptx">pptx</a></p>
