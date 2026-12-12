# EcoLoop

EcoLoop est une plateforme de gestion des déchets qui met en relation les recycleurs, les agents de collecte et les partenaires de recyclage. Elle combine deux applications mobiles Expo, une API REST Node.js et une base MySQL pour faciliter le suivi des demandes de collecte, l'analyse des déchets par IA et les récompenses EcoPoints.

## Fonctionnalités

### Application recycleur
- Inscription et connexion avec OTP ou identifiants
- Création et suivi des demandes de collecte
- Analyse d'une photo de déchets
- Suivi des EcoPoints, notifications et récompenses
- Localisation des points de collecte
- Historique des demandes

### Application agent
- Connexion dédiée agent
- Consultation de la file de collecte
- Historique des interventions
- Statistiques de collecte
- Validation ou rejet des demandes

### API et backend
- API REST sécurisée avec Express et JWT
- Base de donnees MySQL via mysql2
- Analyse d'images avec Groq Vision
- Gestion des utilisateurs, agents, demandes et recompenses
- Middleware Helmet, CORS et limitation du debit
- Scripts de migration et d'initialisation des donnees

## Architecture

```text
Ecoloop/
├── EcoLoop-font-end/
│   ├── EcoLoop User/       Application Expo pour les recycleurs
│   └── EcoLoop Agent/      Application Expo pour les agents
└── ecoloop-backend/
    ├── src/
    │   ├── controllers/    Logique métier
    │   ├── routes/         Définition des endpoints
    │   ├── middleware/     Authentification JWT
    │   ├── services/       Services métier
    │   └── utils/          Migration et données initiales
    ├── config/             Configuration MySQL
    └── package.json
```

## Technologies

| Partie | Technologies |
|---|---|
| Applications mobiles | Expo SDK 54, React Native, Expo Router, TypeScript |
| Backend | Node.js, Express, JWT, Helmet, CORS |
| Base de données | MySQL ou MariaDB |
| Intelligence artificielle | Groq avec le modèle Llama 4 Scout Vision |
| Outils | npm, nodemon |

## Prérequis

- Node.js 18 ou plus récent
- npm
- MySQL 8 ou MariaDB 10.6
- Expo CLI via `npx expo`
- Android Studio, un émulateur Android, ou l'application Expo Go
- Une clé API Groq pour l'analyse réelle des images

## Installation

### 1. Cloner le dépôt

```bash
git clone https://github.com/onesimekamdemdb/Ecoloop.git
cd Ecoloop
```

### 2. Configurer le backend

```bash
cd ecoloop-backend
npm install
cp .env.example .env
```

Créez la base de données et complétez les variables dans `.env` :

```env
NODE_ENV=development
PORT=3000

DB_HOST=localhost
DB_PORT=3306
DB_NAME=ecoloop_db
DB_USER=root
DB_PASSWORD=votre_mot_de_passe

JWT_SECRET=une_cle_secrete_longue_d'au_moins_32_caracteres
JWT_REFRESH_SECRET=une_autre_cle_secrete_longue

GROQ_API_KEY=votre_cle_groq
CORS_ORIGINS=http://localhost:8081,exp://localhost:8081
```

Une clé Groq peut être créée depuis <https://console.groq.com>.

### 3. Initialiser MySQL

```sql
CREATE DATABASE ecoloop_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Puis, depuis `ecoloop-backend` :

```bash
npm run migrate
npm run seed
```

### 4. Démarrer l'API

```bash
npm run dev
# ou
npm start
```

L'API est disponible sur `http://localhost:3000`; l'état du serveur peut être vérifié sur `http://localhost:3000/api/v1/health`.

### 5. Démarrer les applications mobiles

Application recycleur :

```bash
cd "../EcoLoop-font-end/EcoLoop User"
npm install
npx expo start
```

Application agent :

```bash
cd "../EcoLoop Agent"
npm install
npx expo start
```

Dans les fichiers `services/api.ts` des deux applications, configurez l'adresse du backend :

- Téléphone physique sur le même réseau : `http://ADRESSE_IP_LOCALE:3000/api/v1`
- Émulateur Android : `http://10.0.2.2:3000/api/v1`
- Serveur local sur le même ordinateur : `http://localhost:3000/api/v1`

## API principale

| Groupe | Endpoints |
|---|---|
| Authentification | `POST /api/v1/auth/send-otp`, `POST /api/v1/auth/verify-otp`, `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` |
| Utilisateur | `GET/PATCH/DELETE /api/v1/users/me` |
| Demandes | `GET/POST /api/v1/requests`, `GET /api/v1/requests/:id`, `PATCH /api/v1/requests/:id/validate`, `PATCH /api/v1/requests/:id/reject` |
| Agent | `POST /api/v1/auth/agent/login`, `GET /api/v1/agent/queue`, `GET /api/v1/agent/history`, `GET /api/v1/agent/stats` |
| IA | `POST /api/v1/ai/analyze` |
| Récompenses | `GET /api/v1/rewards`, `POST /api/v1/rewards/redeem`, `GET /api/v1/partner-stores` |
| Notifications | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all` |
| Carte | `GET /api/v1/map/points` |
| Santé | `GET /api/v1/health` |

## Scripts backend

```bash
npm start       # Démarre le serveur
npm run dev     # Démarre avec nodemon
npm run migrate # Crée ou met à jour les tables MySQL
npm run seed    # Charge les données initiales
```

## Scripts mobiles

Depuis chacune des applications :

```bash
npx expo start
npx expo start --android
npx expo start --ios
npx expo start --web
npm run lint
```

## Sécurité

- Ne versionnez jamais les fichiers `.env` ou les clés API.
- Utilisez des clés JWT longues et uniques en production.
- Restreignez les origines CORS aux domaines autorisés.
- Utilisez HTTPS et des certificats valides en production.
- Limitez les volumes d'images transmis à l'API.
- Remplacez les données de démonstration avant un déploiement public.

## Améliorations possibles

- Connecter un fournisseur SMS pour les OTP en production
- Ajouter des notifications push
- Ajouter des tests automatisés backend et mobiles
- Mettre en place Docker Compose pour Node.js et MySQL
- Centraliser la configuration des URLs frontend
- Ajouter un stockage cloud pour les photos
- Mettre en place la CI/CD et le suivi des erreurs

## Licence

La partie sous `EcoLoop-font-end` est distribuée sous licence MIT. Consultez le fichier `EcoLoop-font-end/LICENSE` pour les conditions complètes.
