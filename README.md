# pincel.dev

Landing with embedded [Excalidraw](https://excalidraw.com). Next.js (App Router), port **3010** in development and production.

---

## Requirements

- **Node.js** 26 LTS (22.12+ or 24 also work). Node 20 is not supported.
- **npm** 9+

---

## Run locally

1. Clone the repository (if you haven't already):

   ```bash
   git clone https://github.com/miguelcarrascoq/pincel.dev.git
   cd pincel.dev
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open in the browser: **http://localhost:3010**

For local production (build + start):

```bash
npm run build
npm run start
```

---

## Deploy on VPS (Ubuntu)

The VPS should be **Ubuntu** with **nginx** installed. The app listens on port **3010**; nginx acts as reverse proxy. The domain (pincel.dev) is on **Cloudflare**; domain registration is at **nic.cl**.

### 1. DNS (Cloudflare)

- In Cloudflare, create an **A** record for `pincel.dev` (or `@`) pointing to the **VPS public IP**.
- Optional: CNAME `www.pincel.dev` → `pincel.dev`.
- In **nic.cl** ensure the domain nameservers point to Cloudflare.

### 2. Clone and install on the VPS

On the server at `/var/www/pincel-dev`:

```bash
sudo mkdir -p /var/www
cd /var/www
sudo git clone https://github.com/miguelcarrascoq/pincel.dev.git pincel-dev
cd pincel-dev
sudo chown -R $USER:$USER .
npm ci
npm run build
```

### 3. systemd service

The file `pincel-dev.service` uses `WorkingDirectory=/var/www/pincel-dev`. Install and start the service:

```bash
sudo cp pincel-dev.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable pincel-dev.service
sudo systemctl start pincel-dev.service
sudo systemctl status pincel-dev.service
```

### 4. Nginx

Create a virtual host for pincel.dev that forwards traffic to port 3010:

```bash
sudo nano /etc/nginx/sites-available/pincel.dev
```

Minimum content:

```nginx
server {
    listen 80;
    server_name pincel.dev www.pincel.dev;
    location / {
        proxy_pass http://127.0.0.1:3010;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site and reload nginx:

```bash
sudo ln -s /etc/nginx/sites-available/pincel.dev /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

For HTTPS with Let's Encrypt (optional):

```bash
sudo certbot --nginx -d pincel.dev -d www.pincel.dev
```

If you use Cloudflare's proxy for SSL, HTTP on nginx may be enough.

### 5. Subsequent deployments

To update the app on the VPS, go to the project folder and run:

```bash
cd /var/www/pincel-dev
./deploy.sh
```

The script:

- Validates that it's a git repo and that `package.json` and `next.config` exist
- Runs `git pull`
- Runs `npm ci` and `npm run build`
- Runs `sudo systemctl restart pincel-dev.service`

If any validation fails, it does not pull or restart.

---

## Project structure

| File / folder     | Description                                           |
|-------------------|-------------------------------------------------------|
| `app/`            | Next.js App Router (layout, page with Excalidraw)     |
| `public/fonts/`   | Excalidraw fonts (self-hosted)                        |
| `start-next.sh`   | Production startup (port 3010)                        |
| `deploy.sh`       | VPS deployment script                                 |
| `pincel-dev.service` | systemd unit for the VPS                           |

---

## Useful commands

| Command           | Description                         |
|-------------------|-------------------------------------|
| `npm run dev`     | Development at http://localhost:3010 |
| `npm run build`   | Production build                    |
| `npm run start`   | Serve build (port 3010)              |
| `./deploy.sh`     | Deploy on VPS (on the server)        |
