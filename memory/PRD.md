# Budget Familiare - PRD

## Problema Originale
Creare un'app mobile per gestire le finanze personali, le spese mensili, il budget familiare. 2 utenti (membri famiglia) possono loggarsi con Google Auth e condividono lo stesso budget/spese.

## Architettura
- **Frontend**: React 18 + Tailwind CSS + Framer Motion + Recharts
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Auth**: Emergent-managed Google OAuth

## User Personas
1. **Membro Famiglia 1** (creatore famiglia): Crea la famiglia, aggiunge spese, imposta budget
2. **Membro Famiglia 2** (partner): Si unisce alla famiglia tramite ID, condivide e visualizza spese

## Funzionalità Core (Implementate) ✅
- [x] Login con Google OAuth (Emergent-managed)
- [x] Creazione famiglia (max 2 membri)
- [x] Invito partner tramite Family ID
- [x] Tracciamento spese giornaliere/mensili
- [x] 10 categorie spesa (Alimentari, Trasporti, Casa, Utenze, Salute, Svago, Abbigliamento, Istruzione, Risparmio, Altro)
- [x] Gestione budget per categoria
- [x] Grafici a torta spese per categoria
- [x] Barra progresso budget mensile
- [x] Navigazione mesi (avanti/indietro)
- [x] Design mobile-first con tema organico/terroso

## API Endpoints
- `GET /api/health` - Health check
- `POST /api/auth/session` - Exchange session_id for token
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout
- `POST /api/families` - Create family
- `POST /api/families/join` - Join family
- `GET /api/families/me` - Get user's family
- `GET /api/categories` - List expense categories
- `GET /api/expenses` - Get expenses (filtro mese)
- `POST /api/expenses` - Create expense
- `DELETE /api/expenses/{id}` - Delete expense
- `GET /api/budgets` - Get budgets
- `POST /api/budgets` - Create/update budget
- `GET /api/stats/monthly` - Monthly statistics

## Data: 21 Gennaio 2026

## Backlog P0 (Prossima Iterazione)
- [ ] Export dati CSV/PDF
- [ ] Promemoria scadenze

## Backlog P1
- [ ] Obiettivi di risparmio
- [ ] Notifiche push
- [ ] Report settimanali email

## Backlog P2
- [ ] Integrazione banche (Open Banking)
- [ ] Multi-valuta
- [ ] Dark mode
