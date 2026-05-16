# Deploying Rabbi Global Academy to Hostinger

## Overview
This site is a React + Vite frontend with a PHP + MySQL backend for gallery management. All PHP and MySQL features are fully compatible with Hostinger shared, VPS, and cloud hosting.

---

## Step 1 — Create MySQL Database in Hostinger hPanel

1. Log in to [hpanel.hostinger.com](https://hpanel.hostinger.com)
2. Go to **Hosting → Manage → Databases → MySQL Databases**
3. Click **Create Database** — note down:
   - Database name (e.g., `u123456789_gallery`)
   - Username (e.g., `u123456789_admin`)
   - Password (choose a strong one)
   - Host: usually `localhost`

---

## Step 2 — Run the Database Schema

1. In hPanel, go to **phpMyAdmin**
2. Select your new database from the left sidebar
3. Click the **SQL** tab
4. Paste the contents of `db/schema.sql` and click **Go**

This creates the `gallery_images` table.

---

## Step 3 — Set Your Credentials

Open `public/config.php` and fill in your values:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'u123456789_gallery');   // your database name
define('DB_USER', 'u123456789_admin');     // your database username
define('DB_PASS', 'your_strong_password'); // your database password
define('ADMIN_PASSWORD', 'your_secret_admin_panel_password');
```

> **Important:** The `ADMIN_PASSWORD` is what you'll use to log into `/admin` on your website. Make it strong.

---

## Step 4 — Build the React App

On your computer (or in Replit), run:

```bash
npm run build
```

This generates the `dist/` folder with all the compiled frontend files.

---

## Step 5 — Upload Files to Hostinger

Using Hostinger's **File Manager** or an FTP client (FileZilla), upload to `public_html/`:

```
Upload CONTENTS of dist/          →  public_html/
Upload public/.htaccess           →  public_html/.htaccess
Upload public/config.php          →  public_html/config.php
Upload public/api/auth.php        →  public_html/api/auth.php
Upload public/api/gallery.php     →  public_html/api/gallery.php
Upload public/api/upload.php      →  public_html/api/upload.php
Upload public/api/delete.php      →  public_html/api/delete.php
```

Then create this folder in `public_html/`:
```
public_html/uploads/gallery/      ← create this empty folder
```

> **Tip:** In Hostinger File Manager, right-click → New Folder to create `uploads/gallery/`.

---

## Step 6 — Set Folder Permissions

In Hostinger File Manager:
1. Right-click `uploads/` → **Permissions** → set to `755`
2. Right-click `uploads/gallery/` → **Permissions** → set to `755`

This allows PHP to write uploaded images into that folder.

---

## Step 7 — Test Your Site

1. Visit `yourwebsite.com` — the gallery page should load (empty at first)
2. Visit `yourwebsite.com/admin` — log in with your `ADMIN_PASSWORD`
3. Upload a test photo — it should appear in the gallery immediately

---

## Day-to-Day: Managing the Gallery

Just visit `yourwebsite.com/admin`, enter your password, and:
- **Upload** — choose year, add a caption, pick a photo file, click Upload
- **Delete** — click the delete button next to any photo

No need to touch Hostinger hPanel or any code for routine gallery updates.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Gallery shows "Loading..." forever | Check `config.php` DB credentials; make sure schema was run |
| Upload fails | Check `uploads/gallery/` folder permissions (must be 755) |
| Admin login fails | Check `ADMIN_PASSWORD` in `config.php` |
| React routes return 404 | Make sure `.htaccess` was uploaded correctly |
| phpMyAdmin won't connect | Verify DB_HOST is `localhost` (standard on Hostinger) |
