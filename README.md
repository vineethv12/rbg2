# Rabbi Global Academy — Source Code

A React + Vite + Tailwind CSS website for Rabbi Global Academy, with a PHP + MySQL gallery admin backend ready for Hostinger deployment.

---

## Tech Stack

- **Frontend:** React 18, React Router v6, Tailwind CSS v3
- **Build tool:** Vite
- **UI components:** Radix UI primitives, Lucide icons
- **Backend (Hostinger):** PHP + MySQL (gallery management)

---

## Getting Started in VSCode

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or newer
- npm (comes with Node.js)

### Steps

```bash
# 1. Open the project folder in VSCode

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Then open your browser at **http://localhost:5173**

---

## Project Structure

```
rabbi-global-academy/
├── src/
│   ├── pages/          # One file per page (Home, About, Gallery, Admin, etc.)
│   ├── components/
│   │   ├── shared/     # Navbar, Footer, AppLayout
│   │   └── ui/         # Reusable UI primitives (button, card, etc.)
│   ├── assets/         # Images bundled via Vite
│   ├── lib/utils.js    # Tailwind class helper
│   ├── App.jsx         # Routes
│   ├── main.jsx        # React entry point
│   └── index.css       # Global styles + Tailwind directives
│
├── public/
│   ├── images/         # Static images served directly
│   ├── api/            # PHP backend scripts (for Hostinger)
│   │   ├── auth.php
│   │   ├── gallery.php
│   │   ├── upload.php
│   │   └── delete.php
│   ├── config.php      # DB credentials template (fill before deploying)
│   └── .htaccess       # Hostinger routing rules
│
├── db/
│   └── schema.sql      # MySQL table definitions
│
├── index.html          # HTML entry point
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── package.json
└── DEPLOY.md           # Step-by-step Hostinger deployment guide
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server at http://localhost:5173 |
| `npm run build` | Build for production → `dist/` folder |
| `npm run preview` | Preview the production build locally |

---

## Pages

| Route | Page |
|---|---|
| `/` | Home |
| `/courses` | Courses Offered |
| `/about` | About Us |
| `/learn-abacus` | Learn Abacus |
| `/gallery` | Photo Gallery (fetches from API in production) |
| `/franchises` | Our Franchises |
| `/contact` | Contact |
| `/privacy` | Privacy Policy |
| `/admin` | Gallery Admin Panel (password protected) |

---

## Gallery Admin Panel

Visit `/admin` in your browser. On the live Hostinger site it will ask for a password (set in `public/config.php`). In local development it will show an error when trying to connect — that is expected since PHP is not available locally.

---

## Deploying to Hostinger

See **DEPLOY.md** for the full step-by-step guide. Summary:
1. Create MySQL database in Hostinger hPanel
2. Run `db/schema.sql` in phpMyAdmin
3. Fill in `public/config.php` with your DB credentials and admin password
4. Run `npm run build`
5. Upload `dist/` contents + PHP files to `public_html/`

---

## Notes

- No TypeScript — all files are `.jsx` / `.js`
- The `@/` import alias maps to `src/` (configured in `vite.config.js`)
- Tailwind custom colours (primary, secondary, etc.) are defined as CSS variables in `src/index.css`
