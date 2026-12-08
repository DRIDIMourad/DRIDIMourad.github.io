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
