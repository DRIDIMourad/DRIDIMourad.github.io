# Introduction à l'IA embarquée

Avant de faire tourner un réseau de neurones sur une carte, il faut savoir ce qu'il calcule. Ce cours interactif pose les bases : IA, machine learning, réseaux profonds, CNN et LLM, les façons d'apprendre (supervisé, non supervisé, par renforcement), puis tout ce qui compte pour l'embarqué : quantification, TOPS, roofline, CPU / GPU / NPU et chaîne de déploiement.

**Au programme (17 sections, animées et interactives) :**

- IA ⊃ ML ⊃ deep learning ⊃ CNN, Transformers, LLM, VLM/VLA ;
- le neurone, la propagation avant et la rétropropagation ;
- les couches d'un CNN (convolution, activations, pooling, batch norm, dropout, dense, softmax, MobileNet, ResNet, LeNet-5) ;
- le LLM pas à pas : tokens, embeddings, attention, bloc Transformer, prefill / decode et KV-cache, température et top-k/top-p ;
- l'entraînement : époques, batch, learning rate, pertes, sur-apprentissage ;
- apprentissage supervisé, non supervisé, auto-supervisé et par renforcement (Q-learning, sim-to-real) ;
- matériel et déploiement : quantification INT8/INT4, MAC, FLOPs, TOPS, roofline, CPU/GPU/NPU/TPU, PyTorch → ONNX → TensorRT / LiteRT / eIQ ;
- un glossaire de 119 termes et un quiz de 15 questions.

**Pour aller plus loin :** l'unité [IA Embarqué avec les architectures NPU](../ia-embarquee/index.md) met ces notions en pratique sur la carte FRDM-MCXN947.

[:material-play-circle: Ouvrir le cours en plein écran](cours/index.html){ .md-button .md-button--primary target="_blank" }

<iframe id="cours-intro-ia" src="cours/index.html" title="Cours : introduction à l'IA embarquée" loading="lazy" style="width: 100%; height: 1800px; border: 1px solid var(--md-default-fg-color--lightest); border-radius: 4px;"></iframe>
