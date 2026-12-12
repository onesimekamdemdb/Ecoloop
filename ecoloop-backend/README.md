# EcoLoop Backend — Node.js + MySQL

> API REST 100% Node.js — MySQL — IA via Anthropic Claude — by EcoVision v1.0.0

---

## 🗂️ Structure du projet

```
ecoloop-backend/
│
├── src/
│   ├── server.js                    # Serveur Express (point d'entrée)
│   ├── routes/
│   │   └── index.js                 # Toutes les routes (18 endpoints)
│   ├── controllers/
│   │   ├── authController.js        # Inscription, connexion, OTP SMS
│   │   ├── usersController.js       # Profil utilisateur (CRUD)
│   │   ├── requestsController.js    # Demandes recyclage + validation agent
│   │   ├── aiController.js          # IA en Node.js via Anthropic Claude Vision
│   │   └── miscControllers.js       # Récompenses, notifications, carte
│   ├── middleware/
│   │   └── auth.js                  # JWT (access + refresh token)
│   ├── services/
│   │   └── ecopoints.js             # Formule de calcul des EcoPoints
│   └── utils/
│       ├── migrate.js               # Création des tables MySQL
│       └── seed.js                  # Données initiales de démo
│
├── config/
│   └── database.js                  # Pool de connexions MySQL2
│
├── FRONTEND_services_api.ts         # ← Fichier à copier dans le frontend
├── .env.example                     # Template de configuration
└── package.json
```

---

## 🚀 Installation en 6 étapes

### 1. Prérequis
- **Node.js** 18+
- **MySQL** 8.0+ (ou MariaDB 10.6+)

### 2. Cloner et installer
```bash
cd ecoloop-backend
npm install
```

### 3. Configurer l'environnement
```bash
cp .env.example .env
```
Éditez `.env` avec vos valeurs :
```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ecoloop_db
DB_USER=root
DB_PASSWORD=votre_mot_de_passe

JWT_SECRET=une_clé_secrète_très_longue_minimum_32_caractères
JWT_REFRESH_SECRET=une_autre_clé_secrète_pour_le_refresh

ANTHROPIC_API_KEY=sk-ant-votre-clé-ici    ← Pour l'IA en production
```

### 4. Créer la base de données
```sql
-- Dans MySQL :
CREATE DATABASE ecoloop_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Ou via le script :
```bash
npm run migrate     # Crée automatiquement la DB et toutes les tables
```

### 5. Charger les données initiales
```bash
npm run seed        # Récompenses, points de collecte, utilisateur de démo
```

### 6. Démarrer le serveur
```bash
npm run dev         # Développement (rechargement automatique)
npm start           # Production
```

**Serveur accessible sur : http://localhost:3000**

---

## 🤖 Module IA — 100% Node.js

Le module IA utilise **Claude Vision d'Anthropic** directement depuis Node.js.  
Aucun Python, aucun microservice séparé.

### Comment ça fonctionne
1. Le frontend envoie la photo en **base64** vers `POST /api/v1/ai/analyze`
2. Le backend appelle l'API Anthropic avec l'image
3. Claude analyse visuellement la photo et retourne :
   - Le type de déchet (`plastique / metal / verre / autre`)
   - La qualité du tri (`bon / moyen / mauvais`)
   - Le niveau de confiance (0 à 1)
   - Un score de fraude (détecte les images hors sujet)
4. Le backend calcule les points estimés et retourne tout au frontend

### En développement (sans clé API)
La simulation réaliste s'active automatiquement si `ANTHROPIC_API_KEY` n'est pas définie.

### Obtenir une clé Anthropic
→ https://console.anthropic.com

---

## 📡 Endpoints API

| Méthode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| POST | `/api/v1/auth/send-otp` | — | Envoi code OTP SMS |
| POST | `/api/v1/auth/verify-otp` | — | Vérification OTP |
| POST | `/api/v1/auth/register` | — | Inscription |
| POST | `/api/v1/auth/login` | — | Connexion → JWT |
| POST | `/api/v1/auth/refresh` | — | Renouveler le token |
| POST | `/api/v1/auth/logout` | — | Déconnexion |
| GET | `/api/v1/users/me` | JWT | Profil connecté |
| PATCH | `/api/v1/users/me` | JWT | Modifier profil / PIN |
| DELETE | `/api/v1/users/me` | JWT | Supprimer compte (RGPD) |
| GET | `/api/v1/requests` | JWT | Liste des demandes |
| POST | `/api/v1/requests` | JWT | Créer une demande |
| GET | `/api/v1/requests/:id` | JWT | Détail d'une demande |
| PATCH | `/api/v1/requests/:id/validate` | JWT | Valider (agent) |
| PATCH | `/api/v1/requests/:id/reject` | JWT | Rejeter (agent) |
| POST | `/api/v1/ai/analyze` | JWT | Analyse IA (Claude Vision) |
| GET | `/api/v1/rewards` | JWT | Catalogue récompenses |
| POST | `/api/v1/rewards/redeem` | JWT | Échanger des points |
| GET | `/api/v1/notifications` | JWT | Notifications |
| PATCH | `/api/v1/notifications/:id/read` | JWT | Marquer comme lue |
| PATCH | `/api/v1/notifications/read-all` | JWT | Tout marquer lu |
| GET | `/api/v1/map/points` | JWT | Points de collecte |
| GET | `/api/v1/health` | — | Status du serveur |

---

## 🔌 Intégration Frontend

### Étape 1 — AsyncStorage
```bash
cd ecoloop-user
npx expo install @react-native-async-storage/async-storage
```

### Étape 2 — Remplacer services/api.ts
```bash
cp ecoloop-backend/FRONTEND_services_api.ts ecoloop-user/services/api.ts
```

### Étape 3 — Configurer l'URL
Dans `services/api.ts` ligne 14, adaptez selon votre environnement :
```typescript
// Sur émulateur Android :
export const API_BASE_URL = 'http://10.0.2.2:3000/api/v1';

// Sur téléphone physique (même réseau Wi-Fi) :
export const API_BASE_URL = 'http://192.168.X.X:3000/api/v1';

// Production :
export const API_BASE_URL = 'https://api.ecoloop.ecovision.cm/api/v1';
```

### Envoi de l'image pour l'analyse IA
Dans le frontend, convertir la photo en base64 avant l'envoi :
```typescript
import * as FileSystem from 'expo-file-system';

const base64 = await FileSystem.readAsStringAsync(photoUri, {
  encoding: FileSystem.EncodingType.Base64,
});
// Puis appeler :
const result = await analyzeImage(base64, 'image/jpeg');
```

---

## 👤 Compte de démo

| Champ | Valeur |
|-------|--------|
| Téléphone | +237612345678 |
| PIN | 1234 |
| Niveau | 3 — Eco Engagé |
| Points | 1 240 EcoPoints |
| Streak | 7 jours |

---

## 🔒 Sécurité implémentée

- **JWT** : access token 1h + refresh token 30j avec invalidation
- **PIN** : hashé avec bcrypt (12 rounds)
- **Rate limiting** : 100 req/min global · 10 tentatives login/15min · 3 OTP/10min
- **Anti-fraude IA** : score de fraude retourné par Claude Vision
- **Anti-abus** : max 10 demandes/jour par utilisateur
- **Délai échange** : 48h entre deux échanges >= 1000 pts
- **CORS** : origines autorisées configurables
- **Helmet** : headers HTTP sécurisés
- **RGPD** : anonymisation au lieu de suppression physique

---

## 🛣️ Prochaines étapes (production)

1. **SMS réel** — Brancher Africa's Talking dans `authController.js` (code en commentaire)
2. **Stockage images** — Sauvegarder les photos sur Cloudflare R2 ou AWS S3
3. **Push notifications** — Intégrer Firebase FCM
4. **Rôle agent** — Ajouter un middleware `isAgent` pour les routes validate/reject
5. **Tests** — Jest + Supertest (coverage > 80%)
6. **Docker** — Dockerfile + docker-compose (Node + MySQL)

---

*EcoLoop Backend v1.0.0 · Node.js + MySQL + Anthropic Claude · by EcoVision · Avril 2026 · Confidentiel*
