// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — Configuration de l'API (SOURCE UNIQUE)
// ─────────────────────────────────────────────────────────────────────────────
// 👉 Sur navigateur web (PC) : "localhost" fonctionne automatiquement.
// 👉 Sur Expo Go (téléphone physique) : le téléphone et le PC doivent être
//    sur le MEME réseau Wi-Fi, et on doit utiliser l'IP locale du PC.
//
// Pour retrouver cette IP :
//   - Windows : "ipconfig" dans PowerShell → "Adresse IPv4" de la carte Wi-Fi
//   - Mac/Linux : "ifconfig" ou "ip addr" → IP locale (192.168.x.x ou 10.x.x.x)
//
// ⚠️ Ne modifiez QUE la ligne ci-dessous. Tous les écrans de l'app
// (Login, Register, Recycler, services/api.ts, ...) lisent cette même valeur.
// ─────────────────────────────────────────────────────────────────────────────

import { Platform } from 'react-native';

const LOCAL_NETWORK_IP = '10.247.181.96'; // ← IP locale du PC (Wi-Fi), à changer si elle change

export const API_BASE_URL = Platform.OS === 'web'
  ? 'http://localhost:3000/api/v1'
  : `http://${LOCAL_NETWORK_IP}:3000/api/v1`;
