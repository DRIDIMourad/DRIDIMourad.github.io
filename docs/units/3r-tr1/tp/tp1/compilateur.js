/* Fenêtre « compiler et exécuter » : envoie le code C à gcc via l'API de Compiler Explorer (godbolt.org). */
(function () {
  var API = "https://godbolt.org/api";
  var compilo = { id: "cg142", nom: "x86-64 gcc 14.2" };

  var exemples = [
    ["Ex. 1.1 : char x = 185", 'char x = 185;\n    printf("%d\\n", x);'],
    ["Ex. 1.2 : unsigned char x = 185", 'unsigned char x = 185;\n    printf("%d\\n", x);'],
    ["Ex. 1.3 : char c = x + y", 'char x = 82;\n    char y = 83;\n    char c = x + y;\n    printf("%d\\n", c);'],
    ["Ex. 1.4 : printf x + y", 'char x = 82;\n    char y = 83;\n    printf("%d\\n", x + y);'],
    ["Ex. 1.5 : i/2 et i>>1", 'for (int i = 0; i < 100; i++) {\n        printf("%d , %d \\n", i / 2, i >> 1);\n    }'],
    ["Ex. 1.6 : i^i", 'for (int i = 0; i < 10; i++) {\n        printf("%d \\n", i ^ i);\n    }'],
    ["Ex. 1.7 : i&~i", 'for (int i = 0; i < 10; i++) {\n        unsigned char x = i & ~i;\n        printf("%d \\n", x);\n    }'],
    ["Ex. 1.8 : i|~i", 'for (int i = 0; i < 10; i++) {\n        unsigned char x = i | ~i;\n        printf("%d \\n", x);\n    }'],
    ["Ex. 1.9 : i&i", 'for (int i = 0; i < 10; i++) {\n        unsigned char x = i & i;\n        printf("%d \\n", x);\n    }']
  ];
  function programme(corps) {
    return "#include <stdio.h>\n\nint main(void) {\n    " + corps + "\n    return 0;\n}\n";
  }

  var $ = function (id) { return document.getElementById(id); };
  var source = $("cc-source"), sortie = $("cc-sortie"), etat = $("cc-etat"),
      bouton = $("cc-lancer"), choix = $("cc-exemple");
  if (!source) return;

  var CLE = "cc-3r-tr1-tp1-source";
  function lireSauvegarde() { try { return localStorage.getItem(CLE); } catch (e) { return null; } }
  function sauver() { try { localStorage.setItem(CLE, source.value); } catch (e) {} }

  exemples.forEach(function (ex, i) {
    var o = document.createElement("option");
    o.value = String(i); o.textContent = ex[0]; choix.appendChild(o);
  });
  source.value = lireSauvegarde() || programme(exemples[0][1]);
  choix.addEventListener("change", function () {
    if (choix.value === "") return;
    source.value = programme(exemples[+choix.value][1]); sauver(); source.focus();
  });
  source.addEventListener("input", sauver);

  // Tabulation dans l'éditeur, Ctrl/Cmd + Entrée pour lancer
  source.addEventListener("keydown", function (e) {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      var d = source.selectionStart, f = source.selectionEnd;
      source.value = source.value.slice(0, d) + "    " + source.value.slice(f);
      source.selectionStart = source.selectionEnd = d + 4; sauver();
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault(); lancer();
    }
  });
  $("cc-effacer").addEventListener("click", function () { sortie.textContent = ""; etat.textContent = ""; });
  bouton.addEventListener("click", lancer);

  // Choisir le gcc x86-64 le plus récent proposé par Compiler Explorer
  fetch(API + "/compilers/c?fields=id,name,semver", { headers: { Accept: "application/json" } })
    .then(function (r) { return r.json(); })
    .then(function (liste) {
      var gcc = liste.filter(function (c) { return /^x86-64 gcc \d+(\.\d+)*$/.test(c.name); });
      gcc.sort(function (a, b) { return versionNum(b.semver) - versionNum(a.semver); });
      if (gcc.length) compilo = { id: gcc[0].id, nom: gcc[0].name };
    })
    .catch(function () {})
    .then(function () { $("cc-compilo").textContent = compilo.nom; });
  function versionNum(v) {
    var p = String(v || "0").split(".").map(Number);
    return (p[0] || 0) * 1e6 + (p[1] || 0) * 1e3 + (p[2] || 0);
  }

  function ajouter(texte, classe) {
    var s = document.createElement("span");
    if (classe) s.className = classe;
    s.textContent = texte; sortie.appendChild(s);
  }
  function lignes(tab) { return (tab || []).map(function (l) { return l.text; }).join("\n"); }
  function colorer(texte) {
    texte.split("\n").forEach(function (l, i, t) {
      var c = /\berror\b|erreur/i.test(l) ? "cc-err" : /\bwarning\b|avertissement/i.test(l) ? "cc-warn" : "";
      ajouter(l + (i < t.length - 1 ? "\n" : ""), c);
    });
  }

  function lancer() {
    if (bouton.disabled) return;
    bouton.disabled = true; etat.textContent = "Compilation et exécution en cours…";
    sortie.textContent = "";
    var debut = performance.now();
    fetch(API + "/compiler/" + encodeURIComponent(compilo.id) + "/compile", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        source: source.value,
        lang: "c",
        options: {
          userArguments: $("cc-options").value,
          executeParameters: { args: [], stdin: $("cc-entree").value },
          compilerOptions: { executorRequest: true },
          filters: { execute: true },
          tools: [], libraries: []
        },
        allowStoreCodeDebug: true
      })
    })
      .then(function (r) {
        if (!r.ok) throw new Error("Le serveur a répondu " + r.status + " " + r.statusText);
        return r.json();
      })
      .then(function (res) {
        var b = res.buildResult || {};
        var compil = [lignes(b.stdout), lignes(b.stderr)].filter(Boolean).join("\n");
        compil = compil.replace(/<source>/g, "main.c");
        if (compil) { ajouter("── Compilation ──\n", "cc-info"); colorer(compil + "\n"); }
        if (b.code !== undefined && b.code !== 0 || !res.didExecute) {
          ajouter("\n✗ La compilation a échoué : le programme n'a pas été exécuté.\n", "cc-err");
          etat.textContent = "Erreur de compilation"; return;
        }
        ajouter((compil ? "\n" : "") + "── Exécution ──\n", "cc-info");
        var out = lignes(res.stdout), err = lignes(res.stderr);
        if (out) ajouter(out + "\n");
        if (err) ajouter(err + "\n", "cc-err");
        if (!out && !err) ajouter("(le programme n'a rien affiché)\n", "cc-info");
        var code = res.code;
        ajouter("\nProgramme terminé, code de retour " + code + ".\n", code === 0 ? "cc-ok" : "cc-err");
        etat.textContent = "Terminé en " + ((performance.now() - debut) / 1000).toFixed(1) + " s";
      })
      .catch(function (e) {
        ajouter("Impossible de joindre le compilateur en ligne (" + e.message + ").\nVérifiez votre connexion Internet et réessayez dans quelques secondes.\n", "cc-err");
        etat.textContent = "Échec";
      })
      .then(function () { bouton.disabled = false; sortie.scrollTop = sortie.scrollHeight; });
  }
})();
