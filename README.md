# Vidwat Associates — Payment Voucher System

A full-stack web app to create, store, and generate **A4 PDF payment vouchers** matching the Vidwat Associates format.

**Stack:** React 18 + Vite · Tailwind CSS v4 · Framer Motion · Express.js · Supabase · PDFKit

---

## 📂 Project Structure

```
Labhor vocher vidwat asscoaites/
├── client/           ← React frontend (Vite + Tailwind v4)
│   └── src/
│       ├── pages/
│       │   ├── NewVoucherPage.jsx   ← Voucher entry form
│       │   └── VouchersPage.jsx     ← List + PDF download
│       ├── components/
│       │   ├── Layout.jsx
│       │   └── UI.jsx               ← Shared components
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css                ← Tailwind v4 @theme tokens
└── server/           ← Express backend
    ├── index.js                     ← API + PDF generation
    ├── package.json
    ├── .env                         ← Supabase credentials (edit this!)
    └── supabase-setup.sql           ← Run in Supabase SQL Editor
```

---

## ⚙️ Setup

### 1. Supabase

1. Go to [supabase.com](https://supabase.com) → New project
2. Open **SQL Editor** → paste the contents of `server/supabase-setup.sql` → Run
3. Go to **Project Settings → API** → copy your **Project URL** and **anon public key**

### 2. Configure `.env`

Edit `server/.env`:
```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR...
PORT=5000
```

### 3. Install & Run

**Terminal 1 — Backend:**
```bash
cd server
npm install
npm run dev
# → http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd client
pnpm install
pnpm dev
# → http://localhost:3000
```

Open **http://localhost:3000** in your browser.

---

## 🧾 Features

| Feature | Detail |
|---|---|
| **Voucher Form** | All fields per the original PDF template |
| **Payment modes** | Cash / Cheque DD / Bank Transfer / UPI — checkbox UI |
| **Conditional fields** | Bank, UTR, Instrument Date shown only when relevant |
| **Line items table** | Add / remove rows, auto-calculates total |
| **Supabase storage** | Vouchers + items stored in relational tables |
| **PDF generation** | Server-side PDFKit, A4, matches original layout |
| **Vouchers list** | Table with mode badges, PDF download, delete |

---

## 🔌 API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/vouchers` | Create new voucher |
| `GET` | `/api/vouchers` | List all vouchers |
| `GET` | `/api/vouchers/:id` | Get single voucher with items |
| `GET` | `/api/vouchers/:id/pdf` | Stream generated PDF |
| `DELETE` | `/api/vouchers/:id` | Delete voucher |
