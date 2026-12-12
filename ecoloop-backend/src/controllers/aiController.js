const Groq = require("groq-sdk");

/**
 * Configuration de Groq
 * Assure-toi d'avoir GROQ_API_KEY dans ton fichier .env
 */
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * Contrôleur pour analyser les images de déchets
 */
exports.analyzeImage = async (req, res) => {
  try {
    const { imageBase64, mediaType } = req.body;

    // 1. Vérification des données d'entrée
    if (!imageBase64) {
      console.error("❌ Erreur: Aucune image reçue dans le body");
      return res.status(400).json({ 
        success: false, 
        error: "Image manquante" 
      });
    }

    console.log("--- 🚀 Analyse EcoLoop via Groq (Cameroun) ---");

    // 2. Appel à l'API Groq avec le modèle Vision
    const completion = await groq.chat.completions.create({
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Tu es l'expert en recyclage de l'application EcoLoop. 
              Analyse cette image et réponds UNIQUEMENT avec un objet JSON valide.
              
              Format attendu :
              {
                "waste_type": "plastique" | "metal" | "verre" | "autre",
                "quality": "mauvais" | "moyen" | "bon",
                "is_recyclable": boolean,
                "explanation": "une phrase courte en français identifiant l'objet",
                "confidence": nombre entre 0 et 1,
                "estimated_points": { "min": 10, "max": 50 }
              }`
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mediaType || 'image/jpeg'};base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
      response_format: { type: "json_object" }, // Force Groq à répondre en JSON pur
      temperature: 0.1, // Basse température pour plus de précision
    });

    // 3. Extraction du contenu
    const rawContent = completion.choices[0].message.content;
    const aiResult = JSON.parse(rawContent);

    console.log("✅ Analyse réussie :", aiResult.waste_type, `(${aiResult.explanation})`);

    // 4. Réponse structurée pour le frontend (recycler.tsx)
    return res.json({
      success: true,
      waste_type: aiResult.waste_type,
      quality: aiResult.quality,
      is_recyclable: aiResult.is_recyclable,
      explanation: aiResult.explanation,
      confidence: aiResult.confidence || 0.9,
      estimated_points: aiResult.estimated_points || { min: 10, max: 30 },
      is_duplicate: false,
      fraud_score: 0.05,
      processing_time_ms: 1100
    });

  } catch (error) {
    console.error("❌ Erreur détaillée Groq:", error.message);

    // Gestion spécifique des erreurs de clé API ou quota
    const errCode = error?.error?.error?.code || error?.code || '';
    const isApiKeyError = /api key/i.test(error.message) || errCode === 'expired_api_key' || errCode === 'invalid_api_key';

    if (isApiKeyError) {
      return res.status(401).json({
        success: false,
        error: "Clé API Groq invalide ou expirée. Merci de générer une nouvelle clé sur console.groq.com et de mettre à jour le fichier .env du serveur."
      });
    }

    return res.status(500).json({
      success: false,
      error: "Erreur technique lors de l'analyse avec Groq.",
      details: error.message
    });
  }
};