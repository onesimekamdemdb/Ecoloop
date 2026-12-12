# EcoLoop Agent — Application Mobile React Native

> Interface terrain pour les agents validateurs EcoVision — v1.1.0

---

## 🚀 Installation et lancement

### Prérequis
- **Node.js** 18+ — [nodejs.org](https://nodejs.org)
- **Expo CLI** : `npm install -g expo-cli`
- **Expo Go** sur votre téléphone : [iOS](https://apps.apple.com/app/expo-go/id982107779) · [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)

### Installation
```bash
cd ecoloop-agent
npm install
```

### Lancer l'application
```bash
npx expo start
# Scanner le QR code avec Expo Go (Android) ou l'app Appareil Photo (iOS)
```

> **Identifiants de démo** : n'importe quel numéro + n'importe quel PIN (sauf `0000` = échec)

---

## 🗂️ Architecture du projet

```
ecoloop-agent/
│
├── app/
│   ├── _layout.tsx               # Root layout — auth gate agent
│   └── (tabs)/
│       ├── _layout.tsx           # Tab bar bleue avec icônes animées
│       ├── index.tsx             # Dashboard (progression tournée, file, stats)
│       ├── scan.tsx              # Flux complet validation : QR → Poids → Qualité
│       ├── queue.tsx             # File d'attente des demandes assignées
│       ├── history.tsx           # Historique des validations agent
│       └── profile.tsx           # Profil agent, disponibilité, paramètres
│
├── screens/
│   └── AgentLoginScreen.tsx      # Connexion agent (téléphone + PIN)
│
├── components/ui/
│   ├── Icon.tsx                  # Système d'icônes vectorielles (identique User)
│   ├── Toast.tsx                 # Notifications toast (thème bleu agent)
│   └── Loader.tsx                # Spinner et skeleton
│
├── context/
│   └── AgentContext.tsx          # État global agent (auth, file, historique)
│
├── services/
│   ├── api.ts                    # ← POINT D'INTÉGRATION BACK-END
│   └── mockData.ts               # Données simulées agent
│
└── constants/
    ├── theme.ts                  # Thème bleu agent (#1A4A8A)
    └── types.ts                  # Types partagés (identiques à ecoloop-user)
```

---

## 🔑 Différences avec l'app User

| Aspect             | App User (vert)          | App Agent (bleu)               |
|--------------------|--------------------------|--------------------------------|
| Couleur principale | `#1B6B3A` (vert)         | `#1A4A8A` (bleu)               |
| Authentification   | Téléphone + PIN + OTP    | Téléphone + PIN                |
| Rôle JWT           | `role: 'user'`           | `role: 'agent'`                |
| Fonctions clés     | Recycler, Récompenses    | Scanner QR, Peser, Valider     |
| Données propres    | EcoPoints, streak        | File d'attente, validations    |

---

## 🔌 Intégration avec le back-end

### Fichier à modifier : `services/api.ts`

**1. Connexion agent**
```typescript
// POST /auth/login avec role: 'agent' dans le corps
export async function loginAgent(params: { phone: string; pin: string }) {
  const data = await http('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ ...params, role: 'agent' }),
  });
  await AsyncStorage.setItem('agent_token', data.token);
  return { success: true, agent: data.agent, token: data.token };
}
```

**2. Validation d'une demande (endpoint critique)**
```typescript
// PATCH /requests/:id/validate
export async function validateRequest(params: ValidationPayload) {
  return await http(`/requests/${params.requestId}/validate`, {
    method: 'PATCH',
    body: JSON.stringify(params),
  });
}
```

### Endpoints requis par l'app Agent

| Méthode | Endpoint                   | Description                               | Auth       |
|---------|----------------------------|-------------------------------------------|------------|
| POST    | /auth/login                | Connexion agent, retourne JWT              | Public     |
| GET     | /agent/me                  | Profil de l'agent connecté                 | JWT+Agent  |
| GET     | /agent/queue               | File d'attente (demandes assignées)        | JWT+Agent  |
| GET     | /agent/history             | Historique des validations                 | JWT+Agent  |
| GET     | /agent/stats               | Statistiques de performance                | JWT+Agent  |
| **PATCH**| **/requests/:id/validate** | **Valider une demande (poids + qualité)**  | JWT+Agent  |
| POST    | /requests/:id/reject       | Rejeter une demande avec motif             | JWT+Agent  |

### Payload de validation (le plus important)

```typescript
// Corps de PATCH /requests/:id/validate
interface ValidationPayload {
  requestId:   string;       // ID de la demande
  agentId:     string;       // ID de l'agent
  quality:     'mauvais' | 'moyen' | 'bon';  // Évaluation de l'agent
  weightKg:    number;       // Poids réel pesé par l'agent (remplace l'estimé)
  qrCodeMatch: boolean;      // Confirmation que le QR code correspond
  agentNote?:  string;       // Note optionnelle
}

// Réponse attendue
interface ValidationResult {
  success:       boolean;
  pointsAwarded: number;    // EcoPoints calculés et crédités
  newBalance:    number;    // Nouveau solde de l'utilisateur
  newStreak:     number;    // Nouveau streak utilisateur
  error?:        string;
}
```

---

## 🧮 Logique de validation back-end

Lors de la réception de `PATCH /requests/:id/validate`, le serveur doit :

```
1. Vérifier que le QR code correspond à la demande
2. Vérifier que l'agent est bien assigné à cette demande
3. Calculer les EcoPoints avec la formule :
   EcoPoints = round(10 × Effort × Régularité × Qualité × Bonus) + BonusPoids
4. Créditer les EcoPoints sur le compte utilisateur
5. Mettre à jour le streak utilisateur
6. Changer le statut de la demande à "validee"
7. Enregistrer le poids réel (weightKg)
8. Envoyer une notification push à l'utilisateur
9. Retourner { success, pointsAwarded, newBalance, newStreak }
```

La fonction `calculatePoints()` dans `services/api.ts` est la référence exacte à implémenter côté serveur.

---

## 🖥️ Guide back-end complet (Node.js / Express)

### Structure recommandée

```
ecoloop-backend/
├── src/
│   ├── routes/
│   │   ├── auth.js           # POST /auth/login, /register, /otp
│   │   ├── users.js          # GET/PATCH /users/me
│   │   ├── requests.js       # GET/POST /requests, PATCH /requests/:id/validate
│   │   ├── rewards.js        # GET /rewards, POST /rewards/redeem
│   │   ├── agent.js          # GET /agent/me, /queue, /history
│   │   └── ai.js             # POST /ai/analyze
│   ├── middleware/
│   │   ├── auth.js           # Vérification JWT
│   │   └── role.js           # Vérification du rôle (user/agent/admin)
│   ├── models/
│   │   ├── User.js
│   │   ├── Request.js
│   │   └── Agent.js
│   ├── services/
│   │   ├── gamification.js   # calculatePoints(), calcLevel()
│   │   ├── notifications.js  # FCM push notifications
│   │   └── ai.js             # Proxy Google Vision / AWS Rekognition
│   └── app.js
├── package.json
└── .env                      # DATABASE_URL, JWT_SECRET, FCM_KEY...
```

### Démarrage rapide

```bash
npm init -y
npm install express jsonwebtoken bcrypt pg cors helmet dotenv
```

### Exemple de route de validation

```javascript
// routes/requests.js
router.patch('/:id/validate', authMiddleware, roleMiddleware('agent'), async (req, res) => {
  const { quality, weightKg, qrCodeMatch, agentNote } = req.body;
  const { id } = req.params;

  // 1. Vérifier le QR code
  const request = await db.query('SELECT * FROM requests WHERE id = $1', [id]);
  if (!request || !qrCodeMatch) return res.json({ success: false, error: 'QR invalide.' });

  // 2. Récupérer le profil utilisateur
  const user = await db.query('SELECT * FROM users WHERE id = $1', [request.user_id]);

  // 3. Calculer les points
  const points = calculatePoints({
    mode: request.mode, quality, weightKg,
    actionsLast30Days: user.monthly_recyclings,
    streak: user.streak,
  });

  // 4. Mettre à jour la demande
  await db.query(`
    UPDATE requests SET status='validee', weight_kg=$1, quality=$2,
    points_awarded=$3, agent_id=$4, validated_at=NOW()
    WHERE id=$5
  `, [weightKg, quality, points, req.agent.id, id]);

  // 5. Créditer les points + streak
  await db.query(`
    UPDATE users SET total_points=total_points+$1, streak=streak+1 WHERE id=$2
  `, [points, request.user_id]);

  // 6. Envoyer notification push
  await sendPushNotification(user.fcm_token, {
    title: `${points} EcoPoints crédités !`,
    body: `Demande #${id} validée avec succès.`
  });

  res.json({ success: true, pointsAwarded: points, newBalance: user.total_points + points, newStreak: user.streak + 1 });
});
```

### Base de données (PostgreSQL)

```sql
-- Tables principales
CREATE TABLE users (
  id VARCHAR PRIMARY KEY,
  phone VARCHAR UNIQUE NOT NULL,
  pin_hash VARCHAR NOT NULL,
  first_name VARCHAR, last_name VARCHAR,
  city VARCHAR, level INT DEFAULT 1,
  total_points INT DEFAULT 0,
  streak INT DEFAULT 0,
  referral_code VARCHAR UNIQUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE agents (
  id VARCHAR PRIMARY KEY,
  phone VARCHAR UNIQUE NOT NULL,
  pin_hash VARCHAR NOT NULL,
  first_name VARCHAR, last_name VARCHAR,
  badge VARCHAR UNIQUE, zone VARCHAR,
  rating DECIMAL(3,1) DEFAULT 5.0,
  is_available BOOLEAN DEFAULT TRUE
);

CREATE TABLE requests (
  id VARCHAR PRIMARY KEY,
  user_id VARCHAR REFERENCES users(id),
  agent_id VARCHAR REFERENCES agents(id),
  waste_type VARCHAR, quality VARCHAR,
  status VARCHAR DEFAULT 'en_attente',
  mode VARCHAR, estimated_kg DECIMAL,
  weight_kg DECIMAL DEFAULT 0,
  points_awarded INT,
  image_url VARCHAR, qr_code VARCHAR,
  location VARCHAR, agent_note VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  validated_at TIMESTAMP
);
```

---

*EcoLoop Agent v1.1.0 · by EcoVision · Avril 2026 · Confidentiel*
