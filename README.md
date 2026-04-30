# Nordeus Challenge - RPG Game

Nordeus Challenge je moderan, interaktivni turn-based RPG (Role-Playing Game) sa realtime borbenim sistemom, progresijom heroja i dinamičkim mapama.

## 📋 Sadržaj

- [Pregled Projekta](#pregled-projekta)
- [Karakteristike](#karakteristike)
- [Tehnološki Stack](#tehnološki-stack)
- [Zahtevi za Instalaciju](#zahtevi-za-instalaciju)
- [Instalacija i Setup](#instalacija-i-setup)
- [Pokretanje Aplikacije](#pokretanje-aplikacije)
- [Struktura Projekta](#struktura-projekta)
- [API Dokumentacija](#api-dokumentacija)
- [Gameplay Mehanika](#gameplay-mehanika)
- [Dostupni Likovi i Potezi](#dostupni-likovi-i-potezi)
- [Troubleshooting](#troubleshooting)

---

## 🎮 Pregled Projekta

Nordeus Challenge je full-stack web aplikacija koja nudi:

- **Igranje na Mapi**: Istražujte dinamičku 10x10 mapu sa preprekama, Monster-ima i sistem pronalaženja puta
- **Turn-based Battle System**: Strategijska borba sa raznovrsnim potezima, buff/debuff efektima i sistemom životne energije
- **Hero Progression**: Sistem nivoa, iskustva (XP), učenja novih poteza i poboljšanja statistike
- **Monster Encounters**: 5 jedinstvenih neprijatelja sa različitim potezima i strategijama
- **Sprite Animation**: Vizuelni efekti za poteze, oštećenja i lečenja
- **Save/Load System**: Čuvanje napretka tokom igre

---

## ✨ Karakteristike

### Borbenа Mehanika
- **Physical Attacks**: Obračun baziran na Attack i Defense statistici
- **Magic Attacks**: Obračun baziran na Magic statistici
- **Support/Buffs**: Privremeno povećanje statistike (2-3 tora)
- **Debuffs**: Privremeno smanjenje neprijateljevih statistika
- **Healing**: Lečenje heroja sa Magic baziranom formulom

### Sistem Heroja
- **Level System**: Napredovanje od 1. nivoa sa povećanjem statistike po nivu
- **Experience Points**: XP sustav sa dinamičkim pragovima za nivoe
- **Move Learning**: Učenje novih poteza od poraza neprijatelja
- **Stat Growth**: HP, Attack, Defense, Magic se povećavaju sa nivoima

### Neprijatelji
1. **Goblin Warrior** - Fizički napadač sa debuff potezima
2. **Giant Spider** - Brz neprijatelj sa debuff strategijom
3. **Witch** - Magijska specijalistica sa drain-life potezom
4. **Goblin Mage** - Magijski napadač sa buff potezima
5. **Dragon** - Finalni boss sa visokim statistikama

---

## 🛠️ Tehnološki Stack

### Frontend
- **Framework**: React 19 sa TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS 4
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Development**: ESLint, TypeScript Compiler

### Backend
- **Runtime**: Node.js
- **Framework**: Express 5
- **Language**: TypeScript
- **CORS**: Express CORS middleware
- **Development**: TSX, ts-node-dev
- **Environment**: Dotenv

---

## 📦 Zahtevi za Instalaciju

### Sistemski Zahtevi
- **Node.js**: v20+ (preporuka v22+)
- **npm**: v10+
- **OS**: Windows, macOS, ili Linux
- **Browser**: Moderan browser sa ES6+ podrškom

### Preporuke
- VS Code sa ekstenzijama za TypeScript, ESLint
- 2GB RAM minimum
- Aktivna internet konekcija za inicijalni npm install

---

## 🚀 Instalacija i Setup

### 1. Kloniranje Projekta

```bash
# Navigirajte do željene lokacije
cd path/to/your/projects

# Klonirajte ili raspakujte projekat
# Ako je ZIP:
unzip nordeus-challenge.zip
cd nordeus-challenge

# Ako je GIT:
git clone <repository-url>
cd nordeus-challenge
```

### 2. Frontend Setup

```bash
# Navigirajte u frontend direktorijum
cd frontend

# Instalirajte zavisnosti
npm install

# Verifikujte instalaciju (opciono)
npm run lint  # Trebalo bi da bude bez greške

# Build tipova i proverite TypeScript
npm run build
```

### 3. Backend Setup

```bash
# Iz korena projekta, navigirajte u backend
cd nordeus-backend

# Instalirajte zavisnosti
npm install

# Ako imate ts-node instaliran globalno:
npm run build

# Ili direktno sa npx:
npx tsc
```

### 4. Okruženje (Environment)

Backend koristi port 3001 po defaultu. Ako trebate custom port, kreirajte `.env` fajl:

```bash
# U nordeus-backend direktorijumu
echo "PORT=3001" > .env
```

---

## 🎯 Pokretanje Aplikacije

### Opcija 1: Kompletna Setup (Preporučeno)

#### Terminal 1 - Backend Server:
```bash
# Iz nordeus-backend direktorijuma
npm run dev

# Trebalo bi da vidite:
# Server je pokrenut na http://localhost:3001
```

#### Terminal 2 - Frontend Dev Server:
```bash
# Iz frontend direktorijuma
npm run dev

# Trebalo bi da vidite:
#   ➜  Local:   http://localhost:5173/
```

Sada otvorite `http://localhost:5173/` u vašem browser-u.

### Opcija 2: Production Build

#### Build Backend:
```bash
cd nordeus-backend
npm run build
npm run start

# Server će biti dostupan na http://localhost:3001
```

#### Build Frontend:
```bash
cd frontend
npm run build

# Kreirane će se static fajlovi u `dist/` direktorijumu
# Možete ih servirati sa bilo kog HTTP servera

# Za lokalno testiranje:
npm run preview
# Pristupite na http://localhost:4173/
```

### Opcija 3: Individual Pokretanje

**Backend (sa watch mode-om):**
```bash
cd nordeus-backend
npm run dev
# Ili sa tsx:
npx tsx watch src/index.ts
```

**Frontend (sa Vite dev server-om):**
```bash
cd frontend
npm run dev
```

---

## 📁 Struktura Projekta

```
nordeus-challenge/
├── frontend/                          # React + Vite aplikacija
│   ├── public/                        # Javni assets
│   │   └── assets/                    # Sprite-ovi, ikone
│   │       ├── 32rogues/              # 32x32 sprite-ovi
│   │       ├── Free - Raven Fantasy/  # Fantasy sprite-ovi
│   │       └── icons/                 # Game ikone
│   ├── src/
│   │   ├── App.tsx                    # Glavni React komponent
│   │   ├── main.tsx                   # Entry point
│   │   ├── types.ts                   # TypeScript tipovi
│   │   ├── api/
│   │   │   └── gameApi.ts             # API pozivi ka backend-u
│   │   ├── components/
│   │   │   ├── Sprite.tsx             # Sprite rendering komponent
│   │   │   └── Effects.tsx            # Animacioni efekti
│   │   └── screens/
│   │       └── BattleScreen.tsx       # Glavna borba scena
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── eslint.config.js
│   └── README.md
│
├── nordeus-backend/                   # Express + TypeScript server
│   ├── src/
│   │   ├── index.ts                   # Server entry point
│   │   ├── types.ts                   # TypeScript tipovi
│   │   └── config.ts                  # Monstrumi, potezi, konfiguracija
│   ├── package.json
│   ├── tsconfig.json
│   └── README.md
│
└── README.md                          # Ova dokumentacija
```

---

## 🔌 API Dokumentacija

### Backend API Endpoints

#### 1. **GET /run-config**
Preuzimanje inicijalne konfiguracije za novu igru.

**Response:**
```json
{
  "hero": {
    "id": "knight",
    "name": "Knight",
    "stats": { "hp": 100, "maxHp": 100, "attack": 15, "defense": 10, "magic": 10 }
  },
  "moves": [
    { "id": "slash", "name": "Slash", "type": "PHYSICAL", "baseValue": 15, ... },
    ...
  ],
  "monsters": [
    { "id": "goblin_warrior", "name": "Goblin Warrior", "stats": {...}, "moves": [...] },
    ...
  ]
}
```

#### 2. **GET /enemy-move**
Dobijanje AI poteza neprijatelja.

**Query Parameters:**
```
?monsterId=goblin_warrior
&heroHp=100&heroMaxHp=100&heroAttack=15&heroDefense=10&heroMagic=10
&monsterHp=55&monsterMaxHp=55&monsterAttack=11&monsterDefense=6&monsterMagic=2
```

**Response:**
```json
{
  "moveId": "rusty_blade"
}
```

#### 3. **POST /resolve-turn**
Rešavanje jednog tora borbenog sistema.

**Request Body:**
```json
{
  "monsterId": "goblin_warrior",
  "heroMoveId": "slash",
  "heroStats": { "hp": 100, "maxHp": 100, "attack": 15, "defense": 10, "magic": 10 },
  "monsterStats": { "hp": 55, "maxHp": 55, "attack": 11, "defense": 6, "magic": 2 },
  "heroEffects": [],
  "monsterEffects": []
}
```

**Response:**
```json
{
  "heroAction": { "damage": 10, "heal": 0, "kind": "damage" },
  "enemyAction": { "damage": 8, "heal": 0, "kind": "damage" },
  "heroStats": { "hp": 92, "maxHp": 100, "attack": 15, "defense": 10, "magic": 10 },
  "monsterStats": { "hp": 45, "maxHp": 55, "attack": 11, "defense": 6, "magic": 2 },
  "heroEffects": [],
  "monsterEffects": [],
  "winner": null,
  "battleLog": ["Hero used Slash for 10 damage!", "Monster used Rusty Blade for 8 damage!"]
}
```

---

## ⚔️ Gameplay Mehanika

### Borbenа Sistema

1. **Hero Turn**: Igrač bira jedan od 4 dostupna poteza
2. **Damage Calculation**: Backend izračunava oštećenje na osnovu:
   - Move type (PHYSICAL, MAGIC, SUPPORT)
   - Attacker stats (Attack, Magic)
   - Defender stats (Defense)
   - Active effects (Buffs/Debuffs)

3. **Enemy AI**: Neprijatelj nasumično bira potez ili koristi strategiju
4. **Effect Application**: Buffs/Debuffs se primenjuju i broje turnove
5. **Win Condition**: Jedan lik dođe do 0 HP

### XP i Leveling

- **XP Threshold**: `65 + (level - 1) * 30` (primer: Level 1 = 65 XP)
- **Stat Growth po Nivu**:
  - HP: +30
  - Attack: +5
  - Defense: +3
  - Magic: +4

- **Move Learning**: Posle poraza neprijatelja, učite jedan od njihovih poteza

### Mapa

- **Veličina**: 10x10 grid
- **Starting Position**: (1, 1)
- **Zidovi**: Preprekama koje sprečavaju kretanje
- **Monstrumi**: 5 neprijatelja na različitim pozicijama
- **Movement**: Igrač se kreće sa tipkama ili klikom

---

## 🎯 Dostupni Likovi i Potezi

### Knight (Početni Heroj)

| Potez | Tip | Efekat | Bazna Vrednost |
|-------|-----|--------|-----------------|
| **Slash** | PHYSICAL | DAMAGE | 15 |
| **Shield Up** | SUPPORT | BUFF Defense | 5 (2 turnor) |
| **Battle Cry** | SUPPORT | BUFF Attack | 4 (2 turnor) |
| **Second Wind** | MAGIC | HEAL | 20 |

### Dostupni Potezi kroz Igru

- **Witch**: Shadow Bolt, Drain Life, Curse, Dark Pact
- **Spider**: Bite, Web Throw, Pounce, Skitter
- **Dragon**: Flame Breath, Claw Swipe, Intimidate, Dragon Scales
- **Goblin Warrior**: Rusty Blade, Dirty Kick, Frenzy, Headbutt
- **Goblin Mage**: Firebolt, Arcane Surge, Mana Drain, Hex Shield

---

## 📊 Neprijatelji

### 1. Goblin Warrior
- **HP**: 55/55
- **Attack**: 11 | **Defense**: 6 | **Magic**: 2
- **Potezi**: Rusty Blade (12 DMG), Dirty Kick (debuff), Frenzy (buff), Headbutt (18 DMG)
- **Težina**: ⭐ Easy

### 2. Giant Spider
- **HP**: 80/80
- **Attack**: 14 | **Defense**: 8 | **Magic**: 4
- **Potezi**: Bite (12 DMG), Web Throw (debuff), Pounce (18 DMG), Skitter (buff)
- **Težina**: ⭐⭐ Medium

### 3. Witch
- **HP**: 85/85
- **Attack**: 7 | **Defense**: 6 | **Magic**: 18
- **Potezi**: Shadow Bolt (25 DMG), Drain Life (15 DMG + heal), Curse (debuff), Dark Pact (buff)
- **Težina**: ⭐⭐ Medium

### 4. Goblin Mage
- **HP**: 65/65
- **Attack**: 7 | **Defense**: 5 | **Magic**: 16
- **Potezi**: Firebolt (18 DMG), Arcane Surge (buff), Mana Drain (debuff), Hex Shield (buff)
- **Težina**: ⭐⭐ Medium

### 5. Dragon
- **HP**: 160/160
- **Attack**: 24 | **Defense**: 20 | **Magic**: 24
- **Potezi**: Flame Breath (35 DMG), Claw Swipe (18 DMG), Intimidate (debuff), Dragon Scales (buff)
- **Težina**: ⭐⭐⭐ Hard

---

## 🔧 Razvoj i Debugging

### Linting

```bash
# Frontend linting
cd frontend
npm run lint

# Automatska ispravka ESLint problema
npx eslint . --fix
```

### TypeScript Kompajliranje

```bash
# Frontend
cd frontend
npm run build

# Backend
cd nordeus-backend
npm run build
```

### Čišćenje Cache-a

```bash
# Frontend
cd frontend
rm -rf node_modules dist .eslintcache
npm install

# Backend
cd nordeus-backend
rm -rf node_modules dist
npm install
```

---

## 🐛 Troubleshooting

### Problem: "Cannot find module 'react'"

**Rešenje:**
```bash
cd frontend
rm -rf node_modules
npm install
```

### Problem: "EADDRINUSE: address already in use :::3001"

Backend port je zauzet. Rešenja:
```bash
# Pronađi proces na portu 3001
# Linux/Mac:
lsof -i :3001
kill -9 <PID>

# Windows PowerShell:
Get-NetTCPConnection -LocalPort 3001
Stop-Process -Id <ProcessId> -Force

# Ili koristi različit port u .env:
echo "PORT=3002" > .env
```

### Problem: "Cannot GET /"

Frontend nije pravilno pokrenut. Pokušajte:
```bash
cd frontend
npm run dev

# Trebalo bi: ➜  Local:   http://localhost:5173/
```

### Problem: "CORS error" ili "Failed to fetch"

Backend nije pokrenut. Pokušajte:
```bash
cd nordeus-backend
npm run dev

# Trebalo bi: Server je pokrenut na http://localhost:3001
```

### Problem: "Module not found" greške

Proverite tsconfig.json fajlove:
```bash
# Frontend
cd frontend
npx tsc --noEmit

# Backend
cd nordeus-backend
npx tsc --noEmit
```

### Problem: Lint greške iz React hooks

Pokrenite:
```bash
cd frontend
npm run lint

# Ili automatsku ispravku:
npx eslint . --fix
```

---

## 📝 Dodatne Napomene

### Port Promene

Ako trebate različite portove:

**Backend** (default 3001):
```bash
# U nordeus-backend/.env
PORT=3002
```

**Frontend** (default 5173):
```bash
# U frontend/vite.config.ts
export default defineConfig({
  server: {
    port: 5174
  }
})
```

### Build za Production

```bash
# Backend
cd nordeus-backend
npm run build
# Generiše dist/ direktorijum

# Frontend
cd frontend
npm run build
# Generiše dist/ direktorijum sa static fajlovima
```

### Deployment

Frontend statički fajlovi iz `dist/` direktorijuma mogu biti servrani sa:
- GitHub Pages
- Vercel
- Netlify
- Apache/Nginx

Backend može biti deployovan na:
- Heroku
- Railway
- Render
- DigitalOcean
- AWS

---

## 📄 Licenca

Ovaj projekat je deo Nordeus Challenge konkursa.

---

## 💬 Kontakt i Podrška

Za pitanja ili probleme:
1. Proverite [Troubleshooting](#troubleshooting) sekciju
2. Proverite console za error poruke
3. Pokrenite `npm run lint` za proveru grešaka

---

**Verzija**: 1.0.0  
**Poslednja Ažuriranja**: April 2026  
**Autor**: Nordeus Challenge Team
"# nordeus-challenge" 
"# nordeus-challenge" 
