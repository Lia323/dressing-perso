# Outils IA (sur l'ordinateur seulement)

`calculer-textes.mjs` recalcule les vecteurs des mots (styles, types de pièces, motifs) à partir de `essai-ia/src/vocabulaire.json`.
Il a besoin de la partie « mots » du modèle MobileCLIP, rangée dans `outils-ia/modeles/` (non versionnée) :

    Xenova/mobileclip_s0 : config.json, preprocessor_config.json, tokenizer.json, tokenizer_config.json, onnx/text_model_quantized.onnx

Cette partie n'est jamais envoyée sur le téléphone.
