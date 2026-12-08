# Parivaar Photography

## GitHub Pages

The `main` branch deploys the static website to `https://ctrlcreate94-ship-it.github.io/Website/` using GitHub Actions. The Pages build omits `admin.html` because the admin interface requires the Node API and Nextcloud credentials. The Portfolio page loads published images and public Parivaar Cloud galleries through the Node API; set the GitHub Actions variable `VITE_CONTACT_API_URL` to the public API base URL ending in `/api`.

## Portfolio admin

The admin page browses images in a configured Nextcloud folder and copies selected images into a persistent public-media directory. The website reads the published image catalog from the API. Nextcloud credentials are only used by the Node server and must never be added to frontend code.

### Configure on Ubuntu

1. Install a supported Node.js LTS release and run `npm ci` in the website directory.
2. Copy `.env.example` to `.env`. Set `NEXTCLOUD_URL` to the account's WebDAV URL, typically `https://cloud.example.com/remote.php/dav/files/USERNAME/`. Create a Nextcloud app password and set `NEXTCLOUD_APP_PASSWORD` to it. Use a dedicated Nextcloud account with access only to the photo folder where possible.
3. Set `NEXTCLOUD_SOURCE_PATH` to the folder as it appears inside that account, for example `/Photos/Website`. Set a unique `ADMIN_USERNAME` and strong `ADMIN_PASSWORD`. Generate `SESSION_SECRET` with `openssl rand -hex 32`.
4. Set `PUBLISHED_DIR` and `PORTFOLIO_FILE` to persistent locations writable by the Node service. Back up these files; they contain public photos and optional display metadata.
5. Start the API with `npm run start:api`. It binds only to `127.0.0.1:3001`. Serve the static `dist` output using the existing web server and proxy `/api/` and `/media/` to the API.
6. For the public Cloud galleries section, set `PARIVAAR_CLOUD_API_URL` to the Cloud API server origin (without `/api`) and `PARIVAAR_CLOUD_WEB_URL` to the public Cloud website origin. The UAT defaults are `http://127.0.0.1:3101` and `http://127.0.0.1:5174`; set the live HTTPS origins in the Website API's environment after deployment.

### Nginx proxy example

Add these locations to the HTTPS site configuration. Keep port `3001` private; do not expose it directly to the internet.

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:3001;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location /media/ {
    proxy_pass http://127.0.0.1:3001;
    proxy_set_header Host $host;
}
```

Build the site with `npm run build`, point the web server's document root at `dist`, and keep the API running with a systemd service or another process manager. The admin page is `/admin.html`. In local development, run `npm run start:api` and `npm run dev` in separate terminals; Vite proxies `/api` and `/media` to the local API.

Only JPEG, PNG, WebP, GIF, and AVIF images up to 30 MB are listed. The API automatically discovers images in `PUBLISHED_DIR`, including images in subfolders. Uploading an image directly to that public directory makes it appear on the portfolio automatically (the site refreshes the catalog when opened and every 30 seconds while it is open). Alternatively, the admin page can copy a selected image from Nextcloud into that directory and save its title and description. The public copy is visible to everyone; the Nextcloud source remains private.

## Contact form email

The contact form posts to `/api/contact` on the Node API. The API sends messages through the Hozit mailbox using SMTP over SSL/TLS. GitHub Pages cannot run the Node API, so the Ubuntu API must be publicly reachable over HTTPS and reverse proxy `/api/` to port `3001`. Set `SMTP_HOST=server.hozit.co.za`, `SMTP_PORT=465`, `SMTP_USER` to the full mailbox address, `SMTP_PASSWORD` to that mailbox's password, and `CONTACT_TO_EMAIL` to the address that receives enquiries in the API server's `.env`. The SMTP password stays on the server and must never be added to frontend code or a `VITE_` variable. Configure the GitHub Actions repository variable `VITE_CONTACT_API_URL` to the API base URL ending in `/api` (for example `https://api.example.co.za/api`). Set `CONTACT_ALLOWED_ORIGIN` to the exact website origin, without a path. The visitor's address is kept in Reply-To so the photographer can respond directly.

## Customer reviews

The Reviews page accepts a name, a 1–5 star rating, and a written review. Submissions are published immediately and stored on the API server in `REVIEWS_FILE` (default `./data/reviews.json`); keep that file on persistent, writable server storage and include it in backups. The Dharma Diary has a separate review section and API at `/api/diary-reviews`; those submissions are stored in `DIARY_REVIEWS_FILE` (default `./data/diary-reviews.json`) so Diary ratings do not mix with photography reviews. Back up both files. Public review submissions are limited to three per IP address per hour. The API returns customer reviews even when Google Places reviews are not configured; when Google Places is configured, both sources appear on the photography Reviews page.
