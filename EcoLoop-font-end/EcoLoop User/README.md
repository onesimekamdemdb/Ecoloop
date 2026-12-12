# EcoLoop User — Application Mobile React Native

> Application de recyclage avec gamification et IA — by EcoVision v1.5.1

---

## 🚀 Installation et lancement

### Prérequis
- **Node.js** 18+ — [nodejs.org](https://nodejs.org)
- **Expo CLI** : `npm install -g expo-cli`
- **Expo Go** sur votre téléphone : [iOS](https://apps.apple.com/app/expo-go/id982107779) · [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)

### Installation
```bash
cd ecoloop-user
npm install
```

### Lancer l'application
```bash
# Démarrer le serveur de développement
npx expo start

# Scanner le QR code avec :
# → Expo Go sur Android
# → L'app Appareil Photo sur iOS
```

### Builds natifs (optionnel)
```bash
npx expo run:android   # Build Android natif
npx expo run:ios       # Build iOS natif (Mac requis)
```

---

## 🗂️ Architecture du projet

```
ecoloop-user/
│
├── app/                          # Écrans (Expo Router — file-based routing)
│   ├── _layout.tsx               # Root layout — gestion du flux auth
│   └── (tabs)/
│       ├── _layout.tsx           # Tab bar avec icônes animées
│       ├── index.tsx             # Dashboard principal
│       ├── recycler.tsx          # Flux recyclage : photo → IA → QR code
│       ├── requests.tsx          # Liste et suivi des demandes
│       ├── rewards.tsx           # Catalogue de récompenses
│       ├── profile.tsx           # Profil utilisateur et paramètres
│       ├── map.tsx               # Carte des points de collecte
│       └── notifications.tsx     # Centre de notifications
│
├── screens/                      # Écrans hors tabs (auth)
│   ├── SplashScreen.tsx          # Écran de chargement animé
│   ├── OnboardingScreen.tsx      # 4 slides d'introduction
│   ├── LoginScreen.tsx           # Connexion (téléphone + PIN)
│   └── RegisterScreen.tsx        # Inscription (formulaire + OTP SMS)
│
├── components/                   # Composants réutilisables
│   ├── EcoPointsCard.tsx         # Carte de points animée avec barre de progression
│   ├── RequestCard.tsx           # Carte de demande avec badge de statut
│   └── ui/
│       ├── Icon.tsx              # Système d'icônes vectorielles (40+ icônes)
│       ├── Toast.tsx             # Notifications toast animées
│       └── Loader.tsx            # Spinner, Skeleton, FullScreenLoader
│
├── context/
│   └── UserContext.tsx           # État global (auth, points, notifs, toast)
│
├── services/
│   ├── api.ts                    # ← POINT D'INTÉGRATION BACK-END
│   └── mockData.ts               # Données simulées (JSON)
│
├── constants/
│   ├── theme.ts                  # Design tokens (couleurs, espacements, ombres)
│   └── types.ts                  # Types TypeScript partagés User ↔ Agent
│
└── assets/images/                # Logo, icônes, splash screen
```

---

## 🔌 Intégration avec le back-end

### Fichier à modifier : `services/api.ts`

Toutes les fonctions API sont centralisées dans ce fichier.
Pour connecter un vrai back-end :

**1. Définir l'URL du serveur**
```typescript
export const API_BASE_URL = 'https://votre-api.example.com/v1';
```

**2. Installer AsyncStorage**
```bash
npx expo install @react-native-async-storage/async-storage
```

**3. Décommenter le helper HTTP** (dans `services/api.ts`, lignes 18–34)

**4. Remplacer chaque fonction mock par un vrai appel**
```typescript
// AVANT (mock) :
export async function loginUser(params) {
  await delay(1000);
  return { success: true, user: MOCK_USER, token: 'mock_jwt' };
}

// APRÈS (vrai back-end) :
export async function loginUser(params: { phone: string; pin: string }) {
  const data = await http<{ user: User; token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  await AsyncStorage.setItem('auth_token', data.token);
  return { success: true, ...data };
}
```

### Endpoints requis par l'app User

| Méthode | Endpoint                    | Description                        | Auth     |
|---------|-----------------------------|------------------------------------|----------|
| POST    | /auth/login                 | Connexion, retourne JWT             | Public   |
| POST    | /auth/register              | Inscription utilisateur             | Public   |
| POST    | /auth/send-otp              | Envoi code OTP SMS                 | Public   |
| POST    | /auth/verify-otp            | Vérification code OTP              | Public   |
| GET     | /users/me                   | Profil utilisateur connecté         | JWT      |
| PATCH   | /users/me                   | Modifier le profil                  | JWT      |
| GET     | /requests                   | Liste des demandes                  | JWT      |
| POST    | /requests                   | Créer une demande de recyclage      | JWT      |
| GET     | /requests/:id               | Détail d'une demande                | JWT      |
| POST    | /ai/analyze                 | Analyser une image par IA           | JWT      |
| GET     | /rewards                    | Catalogue des récompenses           | JWT      |
| POST    | /rewards/redeem             | Échanger des EcoPoints              | JWT      |
| GET     | /map/points                 | Points de collecte proches          | JWT      |
| GET     | /notifications              | Notifications utilisateur           | JWT      |
| PATCH   | /notifications/:id/read     | Marquer une notification comme lue  | JWT      |

### Format des réponses JSON

**Objet User (GET /users/me)**
```json
{
  "id": "usr_001",
  "firstName": "Amadou",
  "lastName": "Diallo",
  "phone": "+237 612 345 678",
  "city": "Maroua",
  "level": 3,
  "levelName": "Eco Engagé",
  "totalPoints": 1240,
  "streak": 7,
  "referralCode": "ECO-AMAD",
  "totalRecyclings": 34,
  "totalKg": 8.6,
  "co2Saved": 4.3,
  "avatar": "🌱",
  "monthlyRecyclings": 12,
  "createdAt": "2026-01-15T08:00:00Z"
}
```

**Objet RecyclingRequest (GET /requests)**
```json
{
  "id": "req_001",
  "userId": "usr_001",
  "agentId": "agt_001",
  "wasteType": "plastique",
  "quality": "bon",
  "status": "en_attente",
  "mode": "depot",
  "estimatedKg": 1.5,
  "weightKg": 0,
  "points": null,
  "date": "Aujourd'hui",
  "time": "09h30",
  "imageUrl": "https://cdn.example.com/images/req_001.jpg",
  "imageEmoji": "🧴",
  "location": "Point Domayo Centre",
  "qrCode": "ECO-QR-1024",
  "createdAt": "2026-03-22T09:30:00Z"
}
```

**Réponse d'authentification (POST /auth/login)**
```json
{
  "success": true,
  "user": { "...objet User..." },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**En cas d'erreur**
```json
{
  "success": false,
  "error": "PIN incorrect. Veuillez réessayer.",
  "code": 401
}
```

---

## 🎨 Design System

Toutes les couleurs et espacements sont dans `constants/theme.ts` :

```typescript
Colors.primary      = '#1B6B3A'  // Vert EcoLoop
Colors.amber        = '#F0A500'  // Streaks, bonus
Colors.blue         = '#1A4A8A'  // Informations
Colors.red          = '#C0392B'  // Erreurs
```

---

## 🧮 Formule de calcul des EcoPoints

```
EcoPoints = round(10 × Effort × Régularité × Qualité × Bonus) + BonusPoids

Effort      = mode==='depot' ? 1.5 : 1.0
Régularité  = 1 + log(1 + n)   // n = recyclages des 30 derniers jours
Qualité     = bon:1.2 | moyen:1.0 | mauvais:0.8
BonusPoids  = poids > 0.5kg ? floor((poids - 0.5) × 2) : 0
Bonus       = cumul plafonné à ×2.0
```

Le back-end **doit implémenter la même formule** pour validation serveur.
La fonction `calculatePoints()` dans `services/api.ts` est la référence.

---

*EcoLoop User v1.5.1 · by EcoVision · Avril 2026 · Confidentiel*
