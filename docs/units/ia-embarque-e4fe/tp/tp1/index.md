# TP1 : Architectures NPU, de MobileNet à votre propre modèle (FRDM-MCXN947)

[:material-microsoft-powerpoint: Télécharger les diapositives (PowerPoint)](TP1-E4FE-architectures-NPU.pptx){ .md-button .md-button--primary } [:material-file-pdf-box: Version PDF](TP1-E4FE-architectures-NPU.pdf){ .md-button }

??? note "Voir les diapositives ici"
    <object data="TP1-E4FE-architectures-NPU.pdf" type="application/pdf" width="100%" style="aspect-ratio: 16 / 9; min-height: 420px;">
      <p>Votre navigateur ne peut pas afficher le PDF ici. <a href="TP1-E4FE-architectures-NPU.pdf">Ouvrir les diapositives</a>.</p>
    </object>


## Objectifs, matériel et déroulé

Dans ce TP, vous faites tourner des réseaux de neurones sur le **NPU eIQ Neutron** du microcontrôleur MCX N947, puis vous mesurez ce que ce NPU apporte.

1. D'abord avec un modèle fourni par NXP (**MobileNet**) : vous l'exécutez sur la carte, puis vous lui faites classer **plusieurs images à la suite, dans une boucle**.
2. Ensuite avec **votre propre modèle** : un classifieur de fleurs entraîné dans eIQ Toolkit, converti pour le NPU et exécuté sur la carte, toujours en boucle sur plusieurs photos de fleurs.
3. Enfin, vous testez plusieurs **task mappings**, c'est-à-dire plusieurs répartitions des couches du réseau entre le NPU et le CPU, et vous comparez les temps d'inférence.

**Ce que vous saurez faire à la fin :** compiler et flasher un projet d'IA embarquée, lire dans Netron ce qui tourne sur le NPU, entraîner et quantifier un modèle, le convertir pour le NPU et choisir quelles couches le NPU exécute.

**Matériel**

- Carte NXP **FRDM-MCXN947** : MCX N947, deux Cortex-M33 à 150 MHz et un NPU eIQ Neutron N1-16.
- Câble USB-C branché sur le connecteur **MCU-Link (J17)** de la carte (débogueur et port série).

**Logiciel (à installer AVANT la séance)**

- **MCUXpresso IDE** et le **SDK FRDM-MCXN947** avec le composant **eIQ** coché. Ce TP a été préparé avec le SDK **2.14.0**.
- **eIQ Toolkit 1.17** (eIQ Portal, Model Tool et convertisseur Neutron).
- **Python 3** avec `pip install opencv-python numpy`, et un terminal Bash (Git Bash sous Windows).
- **Netron** ([netron.app](https://netron.app)), pour visualiser les modèles.
- Environ 300 Mo libres sur le disque pour les photos de fleurs.

**Les fichiers du TP** (aussi donnés en entier dans les parties) : [img2c\_multi.py](fichiers/img2c_multi.py) · [main\_partie2.cpp](fichiers/main_partie2.cpp) · [prepare\_dataset.py](fichiers/prepare_dataset.py) · [swap\_model.py](fichiers/swap_model.py) · [main\_partie7.cpp](fichiers/main_partie7.cpp)

**Déroulé**

| Partie | Contenu |
| --- | --- |
| 1 | Importer, compiler et lancer l'exemple MobileNet |
| 2 | Classer plusieurs images en boucle |
| 3 | Lire le modèle dans Netron : qu'est-ce qui tourne sur le NPU ? |
| 4 | Préparer le jeu de données de fleurs |
| 5 | Entraîner et valider le modèle dans eIQ Portal |
| 6 | Exporter en int8 et convertir pour le NPU |
| 7 | Exécuter le modèle de fleurs sur la carte, en boucle sur les fleurs |
| 8 | Task mapping : comparer plusieurs répartitions NPU / CPU |

**Le compte rendu** contient les tableaux à remplir (parties 2, 7 et 8) et les réponses aux questions.

## Partie 1 — Lancer l'exemple MobileNet sur la carte

On part de l'exemple `tflm_label_image` du SDK. Il contient un réseau **MobileNet V1** déjà entraîné sur ImageNet (1000 classes d'objets) et déjà converti pour le NPU. Il classe une image de chronomètre.

**1.1 Installer le SDK (si ce n'est pas fait)**

1. Sur le [MCUXpresso SDK Builder](https://mcuxpresso.nxp.com), choisir la carte **FRDM-MCXN947**, la toolchain **MCUXpresso IDE**, cocher le middleware **eIQ**, puis télécharger le ZIP.
2. Dans MCUXpresso IDE, onglet **Installed SDKs** (en bas) : **glisser-déposer le ZIP**, accepter la licence.
3. Noter la colonne **SDK Version** de la ligne **SDK\_2.x\_FRDM-MCXN947** (ici **2.14.0**). Vous en aurez besoin en partie 6.

![Installed SDKs dans MCUXpresso IDE](../../../ia-embarquee/tp/tp2/img/01_installed_sdks.png)

*Figure 1 — La version du SDK de la carte (ligne FRDM-MCXN947) : 2.14.0. La ligne MCXN947 est le SDK de la puce seule, à ne pas utiliser ici.*

**1.2 Importer l'exemple**

1. **File → New → Import SDK example(s)…**, choisir la carte **frdmmcxn947**, **Next**.
2. **Project name prefix** : `TP1-E4FE`. **Project Type** : **C++ Project**. **SDK Debug Console** : **UART**.
3. Déplier **eiq\_examples**, cocher **tflm\_label\_image**, **Finish**.

![Assistant d'import SDK](../../../ia-embarquee/tp/tp1/img/02_import_wizard.png)

*Figure 2 — L'assistant d'import : préfixe, C++, UART, tflm\_label\_image.*

**1.3 Les fichiers importants du projet**

| Fichier | Rôle |
| --- | --- |
| `source/main.cpp` | La boucle principale : charger le modèle, copier l'image, lancer l'inférence, afficher le résultat |
| `source/model/model_data.h` | Le modèle `.tflite` sous forme de tableau C, sa mémoire de travail `kTensorArenaSize` et son nom `MODEL_NAME` |
| `source/model/model_mobilenet_ops_npu.cpp` | L'**ops resolver** : la liste des opérateurs que le firmware sait exécuter |
| `source/image/image_data.h` | L'image de test (chronomètre) : 128 × 128 pixels RGB, soit 49 152 octets |
| `source/labels.h` | Les noms des classes |
| `source/demo_config.h` | Le seuil d'affichage `DETECTION_TRESHOLD` (23 %) |
| `doc/` | Le modèle `mobilenet_v1_0.25_128_quant_int8_npu.tflite`, à ouvrir dans Netron en partie 3 |

**1.4 Compiler, flasher, lancer**

1. Sélectionner le projet, puis **Build** (icône marteau). La console doit finir par `0 errors`.
2. Brancher la carte sur **MCU-Link (J17)**. Clic droit sur le projet → **Debug As → MCUXpresso IDE LinkServer (inc. CMSIS-DAP) probes**, choisir la sonde **MCU-LINK FRDM-MCXN947**, **OK**.
3. Le programme s'arrête au début de `main()`. Cliquer **Resume** (F8).
4. Onglet **Terminal** → **Serial Terminal**, port de la carte (`COMx` sous Windows), **115200** bauds, 8 bits, pas de parité, 1 bit de stop. Appuyer sur **RESET** si rien ne s'affiche.

![Sortie de compilation](../../../ia-embarquee/tp/tp1/img/04_build.png)

*Figure 3 — Fin de compilation et occupation de la mémoire. PROGRAM\_FLASH1 contient le modèle seul.*

Sortie obtenue sur la carte :

```
Label image example using a TensorFlow Lite Micro model.
Detection threshold: 23%
Model: mobilenet_v1_0.25_128_quant_int8_npu

Static data processing:
----------------------------------------
     Inference time: 12 ms
     Detected: stopwatch (86%)
----------------------------------------

Camera data processing:
Camera input is currently not supported on this device
```

L'exemple classe **une seule** image, puis s'arrête : la carte n'a pas de caméra. La partie 2 corrige cela.

**À noter :** la classe, le score, le temps d'inférence, et dans la console de compilation la taille de **PROGRAM\_FLASH1** (le modèle) et de **SRAM**.

## Partie 2 — Classer plusieurs images en boucle

Au lieu d'une seule image, on met **plusieurs images dans le firmware** et on écrit une boucle `for` qui les classe l'une après l'autre. À la fin, la carte affiche le **temps d'inférence moyen**.

**2.1 Choisir les images**

1. Créer un dossier `tools/` dans le projet (clic droit sur le projet → **New → Folder**).
2. Y mettre **4 à 6 photos** d'objets qui font partie des classes ImageNet (voir `labels.h`) : `banana`, `coffee mug`, `pizza`, `laptop`, `computer keyboard`, `water bottle`… L'objet doit remplir l'essentiel de la photo.
3. Ajouter une photo d'un objet qui **n'est pas** dans ImageNet (par exemple votre carte FRDM, un visage, un dessin).
4. Nommer chaque fichier d'après l'objet : `banane.jpg`, `mug.jpg`, `pizza.jpg`… Le nom sera affiché sur le terminal.

**2.2 Convertir toutes les images en un seul fichier C**

Le firmware ne sait pas lire un JPEG et ne redimensionne pas les images : il copie les octets tels quels dans l'entrée du réseau. Chaque image doit donc être convertie en un tableau de **128 × 128 × 3 = 49 152 octets RGB**. Le script `img2c_multi.py` convertit plusieurs images d'un coup et les range dans un seul fichier `images_data.h`.

Enregistrer ce script dans `tools/` :

```python
# img2c_multi.py : convertit plusieurs images en un seul images_data.h
# Usage : python img2c_multi.py banane.jpg mug.jpg pizza.jpg   (ou : python img2c_multi.py photos/*.jpg)
import os, sys
import cv2

if len(sys.argv) < 2:
    sys.exit("Usage : python img2c_multi.py image1.jpg image2.jpg ...")

noms = []
with open("images_data.h", "w") as f:
    for i, src in enumerate(sys.argv[1:]):
        img = cv2.imread(src)                      # lit en BGR
        if img is None:
            sys.exit("Impossible de lire " + src)
        h, w = img.shape[:2]
        c = min(h, w)                              # recadrage carre centre
        img = img[(h - c) // 2:(h - c) // 2 + c, (w - c) // 2:(w - c) // 2 + c]
        img = cv2.resize(img, (128, 128), interpolation=cv2.INTER_AREA)
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)  # le modele attend du RGB
        f.write("static const uint8_t image_%d[] = {\n" % i)
        img.tofile(f, ", ", "0x%02X")
        f.write("\n};\n\n")
        noms.append(os.path.splitext(os.path.basename(src))[0])
        print("image_%d : %-15s %s = %d octets" % (i, noms[-1], img.shape, img.size))
    n = len(noms)
    f.write("#define NB_IMAGES %d\n" % n)
    f.write("static const uint8_t* const images[NB_IMAGES] = {%s};\n"
            % ", ".join("image_%d" % i for i in range(n)))
    f.write("static const char* const noms_images[NB_IMAGES] = {%s};\n"
            % ", ".join('"%s"' % s for s in noms))
print("images_data.h ecrit :", n, "images")
```

Le fichier produit contient :

- un tableau par image : `image_0`, `image_1`… ;
- `images[]` : la liste de ces tableaux, pour pouvoir écrire `images[i]` dans une boucle ;
- `noms_images[]` : les noms des fichiers, sans l'extension ;
- `NB_IMAGES` : le nombre d'images.

Lancer la conversion :

1. Clic droit sur `tools/` → **Show in Local Terminal → Git Bash** (ou **Terminal**).
2. Une seule fois : `python -m pip install --upgrade opencv-python numpy`
3. Convertir **toutes** les photos du dossier : `python img2c_multi.py *.jpg`
4. Le script affiche une ligne par image, chacune de `(128, 128, 3) = 49152 octets`, puis `images_data.h ecrit : N images`.
5. Copier `images_data.h` dans `source/image/`, puis clic droit sur le projet → **Refresh** (F5).

On peut ajouter l'image du chronomètre fournie par NXP comme image témoin : `python img2c_multi.py ../doc/stopwatch.bmp *.jpg`. Son score peut être un peu différent de 86 %, car le script la recadre en carré.

**2.3 Écrire la boucle dans `main.cpp`**

Ouvrir `source/main.cpp`. Le `while (1)` d'origine appelle `IMAGE_GetImage()`, qui ne fournit qu'une image. On le remplace par une boucle `for` sur les images de `images_data.h`.

Remplacer **tout le contenu** de `source/main.cpp` par :

```cpp
/* main.cpp (TP1 E4FE, partie 2) : classe toutes les images de images_data.h */
#include "board_init.h"
#include "demo_config.h"
#include "demo_info.h"
#include "fsl_debug_console.h"
#include "image.h"
#include "image_utils.h"
#include "model.h"
#include "output_postproc.h"
#include "timer.h"
#include "images_data.h"   /* NB_IMAGES, images[], noms_images[] (img2c_multi.py) */

int main(void)
{
    BOARD_Init();
    TIMER_Init();

    DEMO_PrintInfo();

    if (MODEL_Init() != kStatus_Success)
    {
        PRINTF("Failed initializing model" EOL);
        for (;;) {}
    }

    tensor_dims_t inputDims;
    tensor_type_t inputType;
    uint8_t* inputData = MODEL_GetInputTensorData(&inputDims, &inputType);

    tensor_dims_t outputDims;
    tensor_type_t outputType;
    uint8_t* outputData = MODEL_GetOutputTensorData(&outputDims, &outputType);

    int tempsTotal = 0;   /* somme des temps d'inference, en microsecondes */

    /* La boucle : une inference par image */
    for (int i = 0; i < NB_IMAGES; i++)
    {
        PRINTF(EOL "Image %d/%d : %s" EOL, i + 1, NB_IMAGES, noms_images[i]);

        /* 1. copier l'image i dans le tenseur d'entree (pixels 0..255 -> int8) */
        IMAGE_Decode(images[i], inputData, inputDims.data[2], inputDims.data[1], inputDims.data[3]);
        MODEL_ConvertInput(inputData, &inputDims, inputType);

        /* 2. lancer l'inference et la chronometrer */
        int debut = TIMER_GetTimeInUS();
        MODEL_RunInference();
        int duree = TIMER_GetTimeInUS() - debut;
        tempsTotal += duree;

        /* 3. afficher la classe trouvee, son score et le temps */
        MODEL_ProcessOutput(outputData, &outputDims, outputType, duree);
    }

    PRINTF(EOL "========================================" EOL);
    PRINTF("%d images classees, temps moyen : %d us" EOL, NB_IMAGES, tempsTotal / NB_IMAGES);
    PRINTF("========================================" EOL);

    for (;;) {}   /* fin : appuyer sur RESET pour relancer */
}
```

**Ce qui a changé par rapport à l'original**

- `#include "images_data.h"` donne accès aux images et à leurs noms.
- La boucle `for` parcourt les `NB_IMAGES` images. Pour chacune, on appelle directement `IMAGE_Decode` avec `images[i]` (cette fonction copie les 49 152 octets dans l'entrée du modèle), puis `MODEL_ConvertInput`, qui transforme les pixels 0 à 255 en entiers int8 comme le modèle l'attend.
- On additionne les temps d'inférence pour afficher la **moyenne** en microsecondes, plus précise que les millisecondes entières affichées pour chaque image.
- Le fichier `image_load.c` et l'ancien `image_data.h` ne servent plus, mais on peut les laisser : ils compilent toujours.

**2.4 Essai**

1. **Build**. Dans le résumé mémoire, la Flash augmente d'environ 48 Ko par image.
2. **Debug** → **Resume**. Le terminal affiche un bloc par image, puis le résumé :

```
Image 1/5 : banane
----------------------------------------
     Inference time: 12 ms
     Detected: banana (...%)
----------------------------------------

Image 2/5 : mug
...
========================================
5 images classees, temps moyen : ... us
========================================
```

3. Appuyer sur **RESET** relance toute la série.

**2.5 Résultats à remplir**

| Image | Objet réel | Classe détectée | Score (%) | Temps (ms) |
| --- | --- | --- | --- | --- |
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 (hors ImageNet) | | | | |
| **Temps moyen (µs)** | | | | |

Si une ligne affiche `Detected: No label detected (0%)`, aucune classe ne dépasse le seuil de 23 %. Mettre `DETECTION_TRESHOLD` à 5 dans `source/demo_config.h` pour voir quand même la classe la plus probable.

**Questions**

1. Le temps d'inférence change-t-il d'une image à l'autre ? Pourquoi ?
2. Que répond le réseau pour l'objet hors ImageNet ? Pourquoi un classifieur répond-il toujours quelque chose ?
3. Chaque image occupe 48 Ko de Flash. Combien d'images pourrait-on ajouter dans 1 Mo, en gardant le code ?

**Variante (facultative) : tourner en continu.** Mettre la boucle `for` dans un `while (1)` et ajouter une pause d'une seconde après chaque image : `SDK_DelayAtLeastUs(1000000, SystemCoreClock);`. Les images défilent alors sans fin, comme le ferait une caméra.

## Partie 3 — Lire le modèle dans Netron : qu'est-ce qui tourne sur le NPU ?

Le CPU exécute le moteur TensorFlow Lite Micro. Quand ce moteur rencontre un opérateur **`NeutronGraph`**, il confie ce morceau du réseau au NPU. Le reste est calculé par le Cortex-M33. On compare deux fichiers dans Netron.

1. Ouvrir [netron.app](https://netron.app) et y glisser le modèle NPU du projet : `doc/mobilenet_v1_0.25_128_quant_int8_npu.tflite`.
2. Dans un autre onglet, ouvrir le modèle **non converti** : [mobilenet\_v1\_0.25\_128\_quant\_int8.tflite](https://github.com/nxp-mcuxpresso/mcuxsdk-examples/blob/main/_boards/evkbmimxrt1170/eiq_examples/tflm_label_image/pcq/mobilenet_v1_0.25_128_quant_int8.tflite) (sur GitHub, bouton *Download raw file*). Le garder aussi dans `tools/`.
3. Cliquer sur l'entrée `input` : forme `1×128×128×3`, type `int8`.

![Netron : modèle NPU](../../../ia-embarquee/tp/tp1/img/14_netron_npu.png)

*Figure 4 — Le modèle NPU : un seul NeutronGraph (NPU), puis quelques opérations sur le CPU.*

![Netron : modèle d'origine](../../../ia-embarquee/tp/tp1/img/15_netron_cpu.png)

*Figure 5 — Le modèle non converti : uniquement des couches standard, toutes exécutées par le CPU.*

|  | Modèle non converti | Modèle converti pour le NPU |
| --- | --- | --- |
| Nombre d'opérateurs | 32 | 5 |
| Détail | 15 × Conv2D, 13 × DepthwiseConv2D, AveragePool2D, Reshape, Softmax, Dequantize | NeutronGraph, Slice, Reshape, Softmax, Dequantize |
| Sur le NPU | rien | NeutronGraph : toutes les convolutions et le pooling |
| Sur le CPU | tout | Slice, Reshape, Softmax, Dequantize |

**Comment reconnaître ce qui tourne sur le NPU**

- Un nœud **`NeutronGraph`** s'exécute sur le NPU. Il contient deux tenseurs constants : le **microcode** (le programme du NPU, environ 3 Ko) et les **poids** réorganisés pour le NPU (environ 484 Ko).
- Tout opérateur TFLite standard encore visible (`Slice`, `Reshape`, `Softmax`…) s'exécute sur le CPU.
- Un opérateur non supporté par le NPU **au milieu** du réseau coupe le graphe en plusieurs `NeutronGraph`. Chaque aller-retour NPU → CPU → NPU coûte du temps.

**Questions**

1. Ouvrir `source/model/model_mobilenet_ops_npu.cpp`. Combien d'opérateurs l'ops resolver enregistre-t-il ? Pourquoi si peu pour un réseau de 28 convolutions ?
2. Pourquoi `Softmax` peut-il rester sur le CPU sans gêner les performances ? (Comparez sa taille, 1001 valeurs, à celle d'une convolution.)

## Partie 4 — Préparer le jeu de données de fleurs

On passe à **votre propre modèle** : un classifieur de 5 fleurs (marguerite, pissenlit, rose, tournesol, tulipe). On part du jeu **flower\_photos** de TensorFlow (3 670 photos). Pour que l'entraînement soit rapide sur un PC sans carte graphique, on garde 300 photos par classe, recadrées en carré et réduites à 128 × 128 pixels.

**4.1 Le format attendu par eIQ Portal**

L'importeur **Structured folders** d'eIQ Portal attend un dossier `train` et un dossier `test`, et dans chacun **un dossier par classe**. Le nom du dossier devient le nom de la classe.

```
dataset_fleurs/          <- le dossier à sélectionner dans eIQ Portal
├── train/               (240 images par fleur)
│   ├── marguerite/
│   ├── pissenlit/
│   ├── rose/
│   ├── tournesol/
│   └── tulipe/
└── test/                (60 images par fleur)
    └── (les 5 mêmes dossiers)
```

**4.2 Lancer le script de préparation**

1. Créer un dossier de travail, par exemple `C:\TP1-E4FE\`.
2. Y enregistrer le script [prepare\_dataset.py](fichiers/prepare_dataset.py) ci-dessous.
3. Ouvrir un terminal dans ce dossier et lancer `python prepare_dataset.py`. Il télécharge environ 220 Mo, puis affiche une ligne par fleur : `marguerite : 240 train, 60 test`, etc.

```python
# prepare_dataset.py : telecharge flower_photos et cree dataset_fleurs/ pour eIQ Portal
# Usage : python prepare_dataset.py [nombre_images_par_classe]
import os, sys, random, shutil, tarfile, urllib.request
import cv2

URL = "https://storage.googleapis.com/download.tensorflow.org/example_images/flower_photos.tgz"
N_PAR_CLASSE = int(sys.argv[1]) if len(sys.argv) > 1 else 300
PART_TEST = 0.2          # 20 % des images dans test/
N_CARTE = 3              # photos gardees a part pour tester sur la carte
TAILLE = 128             # taille d'entree du modele
NOMS = {"daisy": "marguerite", "dandelion": "pissenlit", "roses": "rose",
        "sunflowers": "tournesol", "tulips": "tulipe"}

def carre_128(chemin):
    img = cv2.imread(chemin)
    if img is None:
        return None
    h, w = img.shape[:2]
    c = min(h, w)                          # recadrage carre centre
    img = img[(h - c) // 2:(h - c) // 2 + c, (w - c) // 2:(w - c) // 2 + c]
    return cv2.resize(img, (TAILLE, TAILLE), interpolation=cv2.INTER_AREA)

# 1. Telechargement (environ 220 Mo, une seule fois)
if not os.path.isdir("flower_photos"):
    if not os.path.isfile("flower_photos.tgz"):
        print("Telechargement de flower_photos.tgz ...")
        urllib.request.urlretrieve(URL, "flower_photos.tgz")
    print("Decompression ...")
    with tarfile.open("flower_photos.tgz") as t:
        if hasattr(tarfile, "data_filter"):   # Python recent : extraction securisee
            t.extractall(".", filter="data")
        else:
            t.extractall(".")

# 2. dataset_fleurs/train/<classe> et dataset_fleurs/test/<classe>
#    + quelques photos pour la carte
for d in ("dataset_fleurs", "photos_carte"):   # repart de zero
    shutil.rmtree(d, ignore_errors=True)
os.makedirs("photos_carte")
random.seed(0)           # meme tirage pour tout le monde
for en, fr in NOMS.items():
    fichiers = sorted(os.listdir(os.path.join("flower_photos", en)))
    random.shuffle(fichiers)
    n_test = int(N_PAR_CLASSE * PART_TEST)
    for i, nom in enumerate(fichiers[:N_PAR_CLASSE]):
        groupe = "test" if i < n_test else "train"
        dossier = os.path.join("dataset_fleurs", groupe, fr)
        os.makedirs(dossier, exist_ok=True)
        img = carre_128(os.path.join("flower_photos", en, nom))
        if img is not None:
            cv2.imwrite(os.path.join(dossier, "%s_%03d.jpg" % (fr, i)), img)
    # photos jamais vues par eIQ Portal, pour le test sur la carte
    for j, nom in enumerate(fichiers[N_PAR_CLASSE:N_PAR_CLASSE + N_CARTE]):
        img = carre_128(os.path.join("flower_photos", en, nom))
        if img is not None:
            cv2.imwrite(os.path.join("photos_carte", "%s_%d.jpg" % (fr, j + 1)), img)
    print("%-11s : %d train, %d test" % (fr, N_PAR_CLASSE - n_test, n_test))
print("Termine : importer le dossier dataset_fleurs dans eIQ Portal")
```

Le script crée aussi le dossier `photos_carte\` : 15 photos (`marguerite_1.jpg` … `tulipe_3.jpg`) que le modèle ne verra **jamais** pendant l'entraînement. Elles serviront au test sur la carte en partie 7. Leur nom commence par la bonne réponse : le firmware s'en servira pour compter les bonnes réponses.

Si le téléchargement échoue, utiliser l'archive de secours donnée en annexe.

## Partie 5 — Entraîner et valider le modèle dans eIQ Portal

**5.1 Créer le projet et importer les images**

1. Lancer **eIQ Portal** → **CREATE PROJECT** → **IMPORT DATASET** → **Structured folders**.
2. Sélectionner `C:\TP1-E4FE\dataset_fleurs`, le dossier qui contient **`train` et `test`**. **IMPORT**, nommer le projet `fleurs`, **Save**.
3. Dans le **Data Set Curator**, vérifier : **5 labels** (les 5 fleurs), 240 images en *Train* et 60 en *Test* pour chacune, **Unlabeled Images : 0**.

![Data Set Curator : bon import](../../../ia-embarquee/tp/tp2/img/03b_curator_bon_import.png)

*Figure 6 — Bon import : 5 labels, 240 images d'entraînement et 60 de test par fleur.*

Si les labels sont `test` et `train`, vous avez sélectionné le dossier du dessus. S'il y a 1 500 images sans label, il manque les dossiers `train` et `test`. Dans les deux cas, recréer le projet avec le bon dossier.

**5.2 Choisir le modèle de base**

Cliquer **SELECT MODEL**, puis répondre : **Classification**, priorité **Performance**, cible **MCU**. eIQ Portal propose une **MobileNet V2** avec **Alpha = 0.35** : 35 % des filtres du MobileNet V2 complet, assez petit pour la Flash et la SRAM du MCX N947.

**5.3 Entraîner**

Le modèle part d'un réseau déjà entraîné sur ImageNet et on le réentraîne seulement pour nos 5 fleurs : c'est le **transfer learning**. Il faut donc peu d'images et peu de temps.

Dans le **Trainer**, régler seulement :

| Paramètre | Valeur |
| --- | --- |
| **Weight Initialization** | `imagenet` (par défaut) |
| **Input Size** | `128,128,3` |
| **Learning Rate** | `0.0001` (par défaut) |
| **Batch Size** | `10` (par défaut) |
| **Epochs To Train** | `10` |

![Réglages du Trainer](../../../ia-embarquee/tp/tp2/img/03c_trainer_reglages.png)

*Figure 7 — Les réglages du Trainer.*

Cliquer **START TRAINING**. Lors de notre essai, 10 époques ont pris environ 2 minutes sur un PC portable sans carte graphique. Une **époque** est un passage complet sur toutes les images d'entraînement.

Pendant l'entraînement, la courbe **Train Accuracy** (images d'entraînement) et les points **Evaluation Accuracy** (images de test, jamais apprises) montent. C'est la précision d'évaluation qui compte : lors de notre essai, elle atteint environ **0,9**.

![Courbe de précision](../../../ia-embarquee/tp/tp2/img/04_trainer_precision_v2.png)

*Figure 8 — Précision sur 10 époques : entraînement (ligne) et évaluation (points).*

**5.4 Valider**

1. Cliquer **VALIDATE**, laisser `float32` en entrée et en sortie, puis cliquer le bouton jaune **VALIDATE**.
2. Lire la **matrice de confusion** : une ligne par fleur réelle, une colonne par fleur prédite. La diagonale compte les bonnes réponses, le reste les erreurs.

![Matrice de confusion](../../../ia-embarquee/tp/tp2/img/06_confusion.png)

*Figure 9 — Matrice de confusion : la diagonale (bonnes réponses) domine.*

**À noter :** la précision d'évaluation finale et les deux fleurs le plus souvent confondues. **Notez aussi l'ordre des fleurs** dans la matrice : il servira en partie 7.

## Partie 6 — Exporter en int8 et convertir pour le NPU

Le NPU Neutron ne calcule qu'avec des **entiers sur 8 bits (int8)**. Il faut donc d'abord **quantifier** le modèle : remplacer ses nombres à virgule (float32, 4 octets) par des int8 (1 octet). Ensuite, le **convertisseur Neutron** regroupe les couches que le NPU sait calculer dans des `NeutronGraph`.

**6.1 Exporter le modèle quantifié int8**

1. Cliquer **DEPLOY** (en bas à droite de la page de validation).
2. **Export File Type** : **TensorFlow Lite**. **Input Data Type** : **int8**. **Output Data Type** : **int8**. **Export Quantized Model** : activé, **Per Channel**.
3. Vérifier que la ligne **Labels** du résumé liste les 5 fleurs.
4. **EXPORT MODEL**, enregistrer sous `C:\TP1-E4FE\fleurs_int8.tflite`.

![Export du modèle](../../../ia-embarquee/tp/tp2/img/08_export_v2.png)

*Figure 10 — Export en TensorFlow Lite, int8 en entrée et en sortie, quantification Per Channel.*

**6.2 Régler la version du convertisseur : la même que le SDK**

Le `.tflite` converti contient le **microcode** du NPU. Le pilote Neutron compilé dans le firmware doit le comprendre : le convertisseur et le SDK doivent avoir **exactement la même version**. Sinon, la compilation passe, mais la carte redémarre en boucle au chargement du modèle.

1. Page d'accueil d'eIQ Portal → **SETTINGS** (en haut à droite).
2. Liste **Neutron converter** : choisir la version notée en 1.1, ici **MCUXpresso SDK 2.14.0**. **APPLY** si le bouton est actif, puis **OK**.

![Settings d'eIQ Portal, Neutron converter](../../../ia-embarquee/tp/tp2/img/02_eiq_settings_neutron.png)

*Figure 11 — Le convertisseur Neutron réglé sur la version du SDK de la carte.*

**6.3 Convertir**

1. Page d'accueil → **MODEL TOOL** → **File → Open** : `fleurs_int8.tflite`.
2. **File → Convert → TensorFlow Lite for Neutron (.tflite)**.
3. Contrôler la ligne du haut de la fenêtre : le chemin du convertisseur doit contenir **2.14.0**. Sinon, refaire 6.2.
4. **Neutron target** : **mcxn94x**. **Custom options** : vide.
5. **Convert**, enregistrer sous `C:\TP1-E4FE\fleurs_npu.tflite`.

**6.4 Vérifier dans Netron**

Ouvrir les deux fichiers dans Netron et remplir :

| Fichier | Taille (Ko) | Nombre d'opérateurs | Opérateurs visibles |
| --- | --- | --- | --- |
| `fleurs_int8.tflite` | | | |
| `fleurs_npu.tflite` | | | |

Avec notre modèle, on obtient : `fleurs_int8.tflite` = 65 opérateurs (35 `Conv2D`, 17 `DepthwiseConv2D`, 10 `Add`, `Mean`, `FullyConnected`, `Softmax`) ; `fleurs_npu.tflite` = 4 opérateurs (`NeutronGraph`, `Slice`, `Reshape`, `Softmax`). Les vôtres peuvent être un peu différents : **notez la liste exacte des opérateurs restés hors du `NeutronGraph`**.

## Partie 7 — Exécuter le modèle de fleurs sur la carte, en boucle sur les fleurs

On garde le projet des parties 1 et 2. On y change quatre choses : le modèle, l'ops resolver, la liste des classes et les images. La boucle de `main.cpp` compte en plus les **bonnes réponses**.

**7.1 Sauvegarder le projet MobileNet**

Copier `source/model/model_data.h` dans `tools/` sous deux noms : `model_data_dorigin.h` (point de départ du script ci-dessous) et `model_data_mobilenet.h` (sauvegarde). Copier aussi `fleurs_int8.tflite` et `fleurs_npu.tflite` dans `tools/`.

**7.2 Remplacer le modèle**

Le script `swap_model.py` garde l'en-tête du `model_data.h` d'origine (placement en Flash, taille de la mémoire de travail) et remplace seulement les octets du modèle. L'enregistrer dans `tools/` :

```python
# swap_model.py : remplace les octets du modele dans le model_data.h d'origine
# Usage : python swap_model.py model_data_dorigin.h mobilenet.tflite
import sys, re

orig_h, tflite = sys.argv[1], sys.argv[2]
txt = open(orig_h, encoding="utf-8", errors="ignore").read()
data = open(tflite, "rb").read()

# repere le tableau model_data[] ... = { ... };
m = re.search(r"(model_data\s*\[\s*\][^=]*=\s*\{)(.*?)(\}\s*;)", txt, re.S)
if not m:
    sys.exit("Tableau model_data introuvable dans " + orig_h)

lines = ["    " + ", ".join("0x%02X" % b for b in data[i:i+16]) + ","
         for i in range(0, len(data), 16)]
new = txt[:m.start(2)] + "\n" + "\n".join(lines) + "\n" + txt[m.end(2):]

# met a jour une eventuelle longueur codee en dur
new = re.sub(r"(model_data_len\s*=\s*)\d+", r"\g<1>%d" % len(data), new)

open("model_data.h", "w", encoding="utf-8").write(new)
print("model_data.h ecrit :", len(data), "octets (en-tete d'origine conserve)")
```

1. Dans le terminal ouvert sur `tools/` : `python swap_model.py model_data_dorigin.h fleurs_npu.tflite`
2. Ouvrir le `model_data.h` créé et modifier deux lignes :
    - `#define MODEL_NAME "fleurs_npu"` : le nom affiché sur le terminal ;
    - `constexpr int kTensorArenaSize = 300 * 1024;` : le MobileNet V2 a besoin d'environ 288 Ko de **mémoire de travail** (*tensor arena*, en SRAM), contre 256 Ko prévus pour l'exemple.
3. Copier ce `model_data.h` à la place de `source/model/model_data.h`.

**7.3 Mettre à jour l'ops resolver**

Le firmware doit connaître **chaque opérateur** du modèle. Pour ne pas retoucher ce fichier en partie 8, on enregistre d'un coup tous les opérateurs possibles du modèle de fleurs, qu'ils tournent sur le CPU ou dans le NPU. Dans `source/model/model_mobilenet_ops_npu.cpp`, garder les `#include` et remplacer la fonction par :

```cpp
tflite::MicroOpResolver &MODEL_GetOpsResolver()
{
    static tflite::MicroMutableOpResolver<11> s_microOpResolver;

    /* operateurs executes par le CPU */
    s_microOpResolver.AddConv2D();
    s_microOpResolver.AddDepthwiseConv2D();
    s_microOpResolver.AddAdd();
    s_microOpResolver.AddMean();
    s_microOpResolver.AddFullyConnected();
    s_microOpResolver.AddSoftmax();
    s_microOpResolver.AddSlice();
    s_microOpResolver.AddReshape();
    s_microOpResolver.AddQuantize();
    s_microOpResolver.AddDequantize();
    /* le morceau de reseau execute par le NPU */
    s_microOpResolver.AddCustom(tflite::GetString_NEUTRON_GRAPH(),
                                tflite::Register_NEUTRON_GRAPH());

    return s_microOpResolver;
}
```

Le nombre entre `< >` doit être au moins égal au nombre de lignes `Add...` (ici 11). Un opérateur en trop prend seulement un peu de Flash. Un opérateur manquant empêche le modèle de démarrer : le terminal affiche alors `Didn't find op for builtin opcode ...`.

**7.4 Remplacer les classes**

Dans `source/labels.h`, remplacer **le contenu du tableau** (les 1001 noms ImageNet) par les 5 fleurs, en gardant la ligne de déclaration :

```c
    "marguerite",
    "pissenlit",
    "rose",
    "tournesol",
    "tulipe"
```

**L'ordre est essentiel :** la sortie n° 0 du modèle correspond au premier nom, etc. Il doit être le même que dans la matrice de confusion d'eIQ Portal (partie 5.4), en général l'ordre alphabétique.

**7.5 Mettre les fleurs dans le firmware**

1. Copier le dossier `C:\TP1-E4FE\photos_carte\` dans `tools/`.
2. Dans le terminal ouvert sur `tools/`, convertir 2 photos par fleur (10 images, environ 480 Ko) :

```
python img2c_multi.py photos_carte/*_1.jpg photos_carte/*_2.jpg
```

3. Copier le nouveau `images_data.h` dans `source/image/` (il remplace celui de la partie 2), puis **Refresh** (F5).

On peut ajouter vos propres photos de fleurs, à condition que leur nom commence par la fleur : `rose_telephone.jpg`. Au-delà d'une quinzaine d'images, la Flash risque de déborder.

**7.6 Compter les bonnes réponses dans la boucle**

Le nom de chaque image commence par la bonne réponse (`rose_2` est une rose). Après chaque inférence, on cherche la classe au score maximal avec `MODEL_GetTopN` et on la compare au début du nom.

Remplacer **tout le contenu** de `source/main.cpp` par :

```cpp
/* main.cpp (TP1 E4FE, partie 7) : boucle sur les fleurs + nombre de bonnes reponses */
#include <string.h>
#include "board_init.h"
#include "demo_config.h"
#include "demo_info.h"
#include "fsl_debug_console.h"
#include "image.h"
#include "image_utils.h"
#include "model.h"
#include "output_postproc.h"
#include "get_top_n.h"     /* MODEL_GetTopN, result_t */
#include "labels.h"        /* labels[] : les 5 fleurs */
#include "timer.h"
#include "images_data.h"   /* NB_IMAGES, images[], noms_images[] (img2c_multi.py) */

int main(void)
{
    BOARD_Init();
    TIMER_Init();

    DEMO_PrintInfo();

    if (MODEL_Init() != kStatus_Success)
    {
        PRINTF("Failed initializing model" EOL);
        for (;;) {}
    }

    tensor_dims_t inputDims;
    tensor_type_t inputType;
    uint8_t* inputData = MODEL_GetInputTensorData(&inputDims, &inputType);

    tensor_dims_t outputDims;
    tensor_type_t outputType;
    uint8_t* outputData = MODEL_GetOutputTensorData(&outputDims, &outputType);

    int tempsTotal = 0;   /* somme des temps d'inference, en microsecondes */
    int bonnes = 0;       /* nombre d'images bien classees */

    for (int i = 0; i < NB_IMAGES; i++)
    {
        PRINTF(EOL "Image %d/%d : %s" EOL, i + 1, NB_IMAGES, noms_images[i]);

        IMAGE_Decode(images[i], inputData, inputDims.data[2], inputDims.data[1], inputDims.data[3]);
        MODEL_ConvertInput(inputData, &inputDims, inputType);

        int debut = TIMER_GetTimeInUS();
        MODEL_RunInference();
        int duree = TIMER_GetTimeInUS() - debut;
        tempsTotal += duree;

        MODEL_ProcessOutput(outputData, &outputDims, outputType, duree);

        /* La bonne reponse est dans le nom du fichier : "rose_2" -> "rose" */
        result_t meilleur;
        MODEL_GetTopN(outputData, outputDims.data[outputDims.size - 1], outputType,
                      1, 0.0f, &meilleur);
        const char* classe = labels[meilleur.index];
        if (strncmp(noms_images[i], classe, strlen(classe)) == 0)
        {
            bonnes++;
            PRINTF("     -> correct" EOL);
        }
        else
        {
            PRINTF("     -> ERREUR (trouve : %s)" EOL, classe);
        }
    }

    PRINTF(EOL "========================================" EOL);
    PRINTF("Modele : %s" EOL, MODEL_GetModelName());
    PRINTF("Bonnes reponses : %d / %d" EOL, bonnes, NB_IMAGES);
    PRINTF("Temps moyen d'inference : %d us" EOL, tempsTotal / NB_IMAGES);
    PRINTF("========================================" EOL);

    for (;;) {}   /* fin : appuyer sur RESET pour relancer */
}
```

**Ce qui est nouveau par rapport à la partie 2**

- `MODEL_GetTopN(..., 1, 0.0f, &meilleur)` cherche **la** meilleure classe (1 résultat, seuil 0) : `meilleur.index` est son numéro, `labels[meilleur.index]` son nom.
- `strncmp(nom, classe, strlen(classe)) == 0` est vrai si le nom de l'image **commence** par le nom de la classe.
- Le résumé final donne le nom du modèle, le **nombre de bonnes réponses** et le **temps moyen**. C'est ce résumé qu'on comparera en partie 8.

**7.7 Essai**

1. **Clean**, **Build**. Noter la taille de **PROGRAM\_FLASH1** (le modèle) et de **SRAM**, et les comparer à la partie 1.
2. **Debug** → **Resume**. Le terminal affiche `Model: fleurs_npu`, un bloc par fleur, puis le résumé. Lors de notre essai, une photo de tournesol a été reconnue à **80 % en 16 ms** sur le NPU.

![Résultat sur la carte](../../../ia-embarquee/tp/tp2/img/09_resultat_carte.png)

*Figure 12 — Le modèle de fleurs tourne sur le NPU de la carte (essai avec une seule image : tournesol 80 % en 16 ms).*

| Image | Fleur réelle | Fleur détectée | Score (%) | Correct ? |
| --- | --- | --- | --- | --- |
| 1 | marguerite | | | |
| 2 | pissenlit | | | |
| … | | | | |
| 10 | tulipe | | | |
| **Résumé** | | **Bonnes réponses :** | **Temps moyen (µs) :** | |

**Questions**

1. Le taux de bonnes réponses sur la carte est-il cohérent avec la précision d'évaluation d'eIQ Portal (partie 5) ?
2. Les erreurs de la carte sont-elles celles de la matrice de confusion ?
3. Comparez le temps moyen à celui du MobileNet V1 de la partie 2. Le modèle de fleurs n'a que 5 classes : pourquoi est-il pourtant plus lent ? (Comparez les deux modèles dans Netron : nombre de couches, nombre de filtres.)

## Partie 8 — Task mapping : comparer plusieurs répartitions NPU / CPU

Par défaut, le convertisseur envoie sur le NPU **toutes** les couches qu'il sait calculer. Avec les **Custom options** de la fenêtre de conversion, c'est vous qui choisissez quelles couches restent sur le CPU : c'est le **task mapping**. On convertit le même modèle `fleurs_int8.tflite` de plusieurs façons, puis on compare, grâce à la boucle, le temps moyen et le nombre de bonnes réponses.

**8.1 Les options du convertisseur**

D'après la [documentation du Neutron Converter](https://eiq.nxp.com/learning-hub/tools/neutronSdk/softwareTools/NeutronConverter.html), on les écrit sous la forme `option valeur` (plusieurs options séparées par `;`) :

| Option | Effet | Exemple de valeur |
| --- | --- | --- |
| `exclude-operator-types` | Les couches de ces **types** restent sur le CPU | `DEPTHWISE_CONV_2D` |
| `include-operator-types` | Seules les couches de ces types vont sur le NPU | `CONV_2D` |
| `exclude-operators` | Ces couches **précises** restent sur le CPU | `0` ou `30,31` |
| `include-operators` | Seules ces couches précises vont sur le NPU | `0,1,2` |

Le **numéro d'une couche** est sa position dans le modèle, à partir de 0. Dans Netron, il apparaît dans les propriétés de la couche (attribut *location*). Dans `fleurs_int8.tflite` : la couche 0 est la première `Conv2D` (elle reçoit l'image 128 × 128 et produit 64 × 64 × 16 valeurs), la couche 31 est une `Add` au milieu du réseau (8 × 8 × 24), et la couche 61 est la dernière `Conv2D` (4 × 4 × 1280), juste avant `Mean` et `FullyConnected`. Le convertisseur peut renuméroter après une première optimisation : vérifiez toujours le résultat dans Netron.

**8.2 Les configurations à tester**

| Config | Custom options | Ce qui change |
| --- | --- | --- |
| A | *(vide)* | Référence : tout ce qui est possible va sur le NPU (le modèle de la partie 7) |
| B | `exclude-operator-types DEPTHWISE_CONV_2D` | Les 17 `DepthwiseConv2D` restent sur le CPU |
| C | `exclude-operator-types ADD` | Les 10 additions (les raccourcis du MobileNet V2) restent sur le CPU |
| D | `exclude-operators 0` | Seule la première couche (la plus grande image) reste sur le CPU |
| E | `exclude-operators 61` | Seule la dernière `Conv2D` (la plus petite image, mais 1280 filtres) reste sur le CPU |
| F | `exclude-operators 31` | Une couche au milieu reste sur le CPU : le réseau est coupé en deux |
| G | *(pas de conversion)* | Tout sur le CPU : on intègre directement `fleurs_int8.tflite` |

![Conversion avec une Custom option](../../../ia-embarquee/tp/tp1/img/21_config_E.png)

*Figure 13 — Exemple de fenêtre de conversion avec une Custom option (ici `exclude-operators 14` sur le MobileNet V1). On contrôle aussi la version 2.14.0 en haut.*

**8.3 Procédure pour chaque configuration**

1. Model Tool → ouvrir `fleurs_int8.tflite` → **File → Convert → TensorFlow Lite for Neutron**.
2. Cible **mcxn94x**, saisir la **Custom option** de la configuration, **Convert**. Enregistrer sous `tools/config_B.tflite` (une lettre par configuration).
3. Ouvrir le fichier dans Netron : compter les `NeutronGraph` et noter les couches restées en dehors.
4. Dans `tools/` : `python swap_model.py model_data_dorigin.h config_B.tflite`. Dans le `model_data.h` créé, mettre `#define MODEL_NAME "config_B"` et `kTensorArenaSize = 300 * 1024`, puis le copier dans `source/model/`.
5. **Refresh**, **Clean**, **Build**, **Debug** → **Resume**. Lire le résumé de la boucle : bonnes réponses et temps moyen.

Pour la configuration **G**, sauter les étapes 1 à 3 et passer directement `fleurs_int8.tflite` à `swap_model.py`.

![Netron : réseau coupé en deux](../../../ia-embarquee/tp/tp1/img/22_netron_E.png)

*Figure 14 — Exemple dans Netron (MobileNet V1, une couche exclue) : la couche restée sur le CPU coupe le réseau en deux `NeutronGraph`.*

**Si le terminal affiche `Failed to resize buffer. Requested: ...`** : la configuration a besoin de plus de mémoire de travail. Mettre `kTensorArenaSize` un peu au-dessus de la valeur *Requested*. Si la compilation échoue ensuite avec un débordement de la SRAM (`region ... overflowed`), la configuration ne tient pas dans la carte : notez-le dans le tableau, c'est aussi un résultat.

**8.4 Tableau de résultats**

Gardez les **mêmes 10 images** et la **même configuration de compilation** (Debug) pour toutes les mesures.

| Config | Nombre de `NeutronGraph` | Couches sur le CPU | Temps moyen (µs) | Bonnes réponses / 10 | Arena demandée (octets) |
| --- | --- | --- | --- | --- | --- |
| A | | | | | |
| B | | | | | |
| C | | | | | |
| D | | | | | |
| E | | | | | |
| F | | | | | |
| G | 0 | toutes (65) | | | |

**8.5 Questions d'analyse**

1. Classez les configurations de la plus rapide à la plus lente. Combien de fois le NPU (A) est-il plus rapide que le CPU seul (G) ?
2. Comparez B et C. Les `DepthwiseConv2D` et les `Add` sont peu coûteuses en calcul. Pourquoi les laisser sur le CPU ralentit-il quand même beaucoup ? (Comptez les `NeutronGraph` dans Netron.)
3. Comparez D et E : une seule couche reste sur le CPU dans les deux cas. Laquelle coûte le plus cher ? Calculez pour chacune le nombre de multiplications : (taille de la sortie) × (taille d'un filtre).
4. Dans F, combien de `NeutronGraph` voyez-vous ? Que coûte un aller-retour NPU → CPU → NPU ?
5. Le nombre de bonnes réponses change-t-il d'une configuration à l'autre ? Qu'est-ce que cela montre sur les calculs en int8 du NPU et du CPU ?
6. Un nouveau modèle contient un opérateur que le NPU ne sait pas calculer. À quel endroit du réseau est-il le moins pénalisant ? Pourquoi ?

**Si une option est refusée** à la conversion, votre version du convertisseur l'écrit peut-être autrement. L'exécutable `neutron-converter` d'eIQ Toolkit lancé avec `--help` liste les options exactes, et `--show-operator-types` liste les noms des types.

## Dépannage, synthèse et sources

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Aucune sonde dans *Probes discovered* | Câble sur le mauvais port USB ou câble « charge seule » | Brancher sur MCU-Link (J17) avec un câble de données |
| Terminal vide ou caractères illisibles | Mauvais port ou mauvais débit | Port de la carte, 115200 8N1, puis RESET |
| `'images_data.h' file not found` | Fichier pas copié dans `source/image/` ou pas rafraîchi | Copier le fichier, puis **Refresh** (F5) |
| `region PROGRAM_FLASH... overflowed` à la compilation | Trop d'images dans `images_data.h` | Convertir moins d'images |
| La carte redémarre en boucle, sans aucun bloc `Image 1/...` | Modèle converti avec une autre version que le SDK | Refaire 6.2 : même version dans **Installed SDKs** et dans **SETTINGS → Neutron converter**, puis reconvertir |
| `Didn't find op for builtin opcode ...` ou `Failed initializing model` | Opérateur absent de l'ops resolver | Ajouter la ligne `Add...` correspondante (7.3) et augmenter le nombre entre `< >` |
| `Failed to resize buffer ... missing` puis `AllocateTensors() failed` | `kTensorArenaSize` trop petit | Le mettre au-dessus de la valeur *Requested* |
| `Model:` affiche encore `mobilenet_v1_...` | `MODEL_NAME` pas changé | Modifier `MODEL_NAME` dans `model_data.h` (7.2) |
| Toujours la même fleur, quelle que soit l'image | Export en float32, ou image mal convertie | Vérifier l'entrée `int8` dans Netron, refaire `img2c_multi.py` |
| Les réponses sont « décalées » (rose affichée pour une tulipe…) | Ordre de `labels.h` différent de celui d'eIQ Portal | Réordonner `labels.h` comme la matrice de confusion |
| Labels `test` et `train` dans eIQ Portal | Dossier sélectionné un niveau trop haut | Sélectionner `dataset_fleurs` |

**Questions de synthèse**

1. Citez dans l'ordre les fichiers produits entre les photos de fleurs et le firmware, et l'outil qui produit chacun.
2. Pourquoi le modèle doit-il être quantifié en int8 avant la conversion pour le NPU ?
3. Pourquoi la version du convertisseur doit-elle être exactement celle du SDK ?
4. En regardant un `.tflite` dans Netron, comment savoir ce qui tourne sur le NPU et ce qui tourne sur le CPU ?
5. D'après vos mesures de la partie 8, quelle est la règle d'or d'un bon task mapping ?

**Mesuré lors de nos essais** (MCUXpresso IDE 11.9.0, SDK 2.14.0, FRDM-MCXN947, configuration Debug) : MobileNet V1 sur le NPU, stopwatch 86 % et pizza 96 % en 12 ms ; le même modèle tout sur le CPU, 336 ms ; modèle de fleurs sur le NPU, tournesol 80 % en 16 ms. Les mesures de la boucle et des configurations B à G sont à faire en séance.

**Sources :** [README tflm\_label\_image](https://docs.mcuxpresso.nxp.com/mcuxsdk/latest/html/examples/eiq_examples/tflm_label_image/readme.html) · [exemples du SDK 2.14.0 (MCXNx4x)](https://github.com/nxp-mcuxpresso/mcux-sdk-examples/tree/MCUX_2.14.0_MCXNx4x/frdmmcxn947/eiq_examples/tflm_label_image) · [Neutron Converter](https://eiq.nxp.com/learning-hub/tools/neutronSdk/softwareTools/NeutronConverter.html) · [Compatibilité Neutron SDK / MCUXpresso SDK](https://eiq.nxp.com/learning-hub/tools/neutronSdk/userGuide/mcuxCompatMatrix.html) · [NXP : entraîner et déployer un modèle sur le NPU du MCXN947](https://community.nxp.com/t5/MCX-Microcontrollers-Knowledge/MCXN947-How-to-Train-and-Deploy-Customer-ML-model-to-NPU/ta-p/1899497) · [jeu de données tf\_flowers](https://www.tensorflow.org/datasets/catalog/tf_flowers) · [Netron](https://netron.app)

## Annexe — Télécharger le jeu de données directement

Si le script `prepare_dataset.py` ne parvient pas à télécharger les photos (réseau bloqué, lien modifié…), téléchargez l'archive du jeu de données déjà préparé : [jeu de données de fleurs (Google Drive)](https://drive.google.com/file/d/1D92jzyF_6p-9NueVvDiXOH_YP4VX9E0h/view?usp=sharing). Décompressez-la avec 7-Zip ou WinRAR, puis importez le dossier `dataset_fleurs` dans eIQ Portal (partie 5). Le dossier `photos_carte` sert au test sur la carte (partie 7).
