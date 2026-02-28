# Live Collaboration (pincel.dev)

Instructions to run the **Live Collaboration** feature (branch `live-collaborate`) locally and on a VPS, resource implications, and Git workflow.

---

## What this feature adds

- **Real-time collaboration**: share a room URL; others see the same canvas and can edit (or view-only).
- **Backend**: [y-websocket](https://github.com/yjs/y-websocket) + [@y/websocket-server](https://github.com/yjs/y-websocket-server) for syncing Yjs documents over WebSockets.
- **Ports**: Next.js on **3010**, WebSocket server on **1234** (default).

---

## Requirements

- **Node.js** 18+ (20 or 22 recommended)
- **npm** 9+
- For production: two long-running processes (Next.js app + WebSocket server)

---

## Run locally

### 1. Use the Live Collaboration branch

```bash
git fetch origin
git checkout live-collaborate
npm install
```

### 2. Start both processes

**Option A – Single command (app + WebSocket server):**

```bash
npm run dev:all
```

**Option B – Two terminals:**

```bash
# Terminal 1: Next.js
npm run dev

# Terminal 2: WebSocket server (required for collaboration)
npm run dev:ws
```

### 3. Open in the browser

- **Host (create/share room):** http://localhost:3010 → use “Live Collaboration” to start or join a room.
- **Viewer (read-only):** http://localhost:3010/?room=ROOM_ID&viewOnly=1

### 4. Environment (optional)

- `NEXT_PUBLIC_WS_URL`: WebSocket URL the client uses (e.g. `wss://pincel.dev/ws` if you proxy `/ws` to port 1234). If unset, the client uses `ws(s)://hostname:1234`.

---

## Deploy on VPS (Ubuntu)

You need **two** services: the Next.js app (port 3010) and the y-websocket server (port 1234). Nginx must proxy the WebSocket path to 1234.

### 1. Clone / deploy the `live-collaborate` branch

```bash
cd /var/www/pincel-dev
git fetch origin
git checkout live-collaborate
npm ci
npm run build
```

### 2. Install dependency for WebSocket server

The branch already includes `@y/websocket-server` and `@y/y`. Ensure they are installed:

```bash
npm ci
```

### 3. systemd: Next.js app (existing)

Reuse your existing service for the Next.js app (port 3010), e.g. `pincel-dev.service`:

```bash
sudo systemctl restart pincel-dev.service
```

### 4. systemd: WebSocket server (new)

Create a second unit for the y-websocket server.

**Create the file:**

```bash
sudo nano /etc/systemd/system/pincel-dev-ws.service
```

**Content:**

```ini
[Unit]
Description=Pincel.dev Live Collaboration WebSocket (y-websocket)
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/var/www/pincel-dev
ExecStart=/usr/bin/npx y-websocket
Restart=on-failure
RestartSec=15
Environment=HOST=127.0.0.1
Environment=PORT=1234
StandardOutput=journal
StandardError=journal
SyslogIdentifier=pincel-dev-ws

[Install]
WantedBy=multi-user.target
```

**Enable and start:**

```bash
sudo systemctl daemon-reload
sudo systemctl enable pincel-dev-ws.service
sudo systemctl start pincel-dev-ws.service
sudo systemctl status pincel-dev-ws.service
```

### 5. Nginx: proxy WebSocket to port 1234

Add a `location` that upgrades the connection to WebSocket and proxies to 1234.

Example for **pincel.dev** (append to your existing `server` block or create one):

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

    # Live Collaboration WebSocket
    location /ws {
        proxy_pass http://127.0.0.1:1234;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then set the client WebSocket URL via env so the app uses the same host and path:

- In production, configure `NEXT_PUBLIC_WS_URL=https://pincel.dev/ws` (or your real domain and path) when building or in your runtime config, so the browser connects to your proxy instead of `:1234`.

Reload nginx:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

### 6. Optional: persist documents to disk

By default the WebSocket server keeps documents only in **RAM**. To persist them (e.g. LevelDB):

```bash
# Create directory and allow the service user to write
sudo mkdir -p /var/www/pincel-dev/ws-persistence
sudo chown root:root /var/www/pincel-dev/ws-persistence
```

Add to the WebSocket service file:

```ini
Environment=YPERSISTENCE=/var/www/pincel-dev/ws-persistence
```

Then:

```bash
sudo systemctl daemon-reload
sudo systemctl restart pincel-dev-ws.service
```

Disk usage will grow with the number and size of saved documents.

### 7. Subsequent deployments (with Live Collab)

Update deploy script or run manually:

```bash
cd /var/www/pincel-dev
git pull origin live-collaborate   # or your chosen branch
npm ci
npm run build
sudo systemctl restart pincel-dev.service
sudo systemctl restart pincel-dev-ws.service
```

---

## VPS implications (RAM and disk)

### RAM

- **Next.js app**: unchanged from the non-collab setup (port 3010).
- **WebSocket server**: holds **one in-memory Yjs document per active room**. RAM grows with:
  - Number of **rooms** (shared documents) the server keeps in memory.
  - **Size of each document** (number of elements, images, etc.).
- **Reported behavior**: Some users have seen the y-websocket-server process **grow in RAM over time** (possible leak). Recommend monitoring memory (e.g. `systemctl status`, or a monitoring stack) and restarting the WebSocket service periodically if needed.

**Rough expectation**: Small VPS (e.g. 512 MB–1 GB RAM) can be enough for light use; many concurrent rooms or large canvases will need more RAM.

### Disk

- **Without `YPERSISTENCE`**: The WebSocket server uses **no disk** for document storage (only logs if you capture them).
- **With `YPERSISTENCE`**: LevelDB under the path you set will grow with the number and size of persisted documents. Plan disk space accordingly.

### Summary

| Resource | Effect |
|----------|--------|
| **RAM** | Increases; main extra cost is the WebSocket server (rooms + document size). Monitor over time. |
| **Disk** | No extra use unless you set `YPERSISTENCE`. |
| **CPU** | Low for typical collaboration traffic; spikes during sync or many concurrent rooms. |

---

## Git: integrate the `live-collaborate` branch

### Merge into `main` (recommended after testing)

```bash
git checkout main
git pull origin main
git merge live-collaborate -m "Merge branch 'live-collaborate' (Live Collaboration)"
git push origin main
```

Resolve any conflicts, then push.

### Rebase `live-collaborate` onto latest `main`

```bash
git checkout live-collaborate
git fetch origin
git rebase origin/main
# resolve conflicts if any, then:
git push origin live-collaborate --force-with-lease
```

### Push the branch to the remote (if not already)

```bash
git checkout live-collaborate
git push -u origin live-collaborate
```

### Deploy only Live Collab on the server (without merging to main)

On the VPS:

```bash
cd /var/www/pincel-dev
git fetch origin
git checkout live-collaborate
git pull origin live-collaborate
npm ci
npm run build
sudo systemctl restart pincel-dev.service
sudo systemctl restart pincel-dev-ws.service
```

---

## Project structure (Live Collab)

| Path | Description |
|------|-------------|
| `app/hooks/useCollab.ts` | Collab state, WebsocketProvider, Excalidraw binding, share URLs |
| `app/components/CollabModal.tsx` | UI to start/join room and copy view-only link |
| `app/components/ExcalidrawScene.tsx` | Integrates Excalidraw with collab and view-only logic |
| `package.json` | Scripts: `dev:ws`, `dev:all`; deps: `y-websocket`, `@y/websocket-server`, `y-excalidraw`, etc. |

---

## Useful commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Next.js only (port 3010); collab will not work without WS server |
| `npm run dev:ws` | WebSocket server only (port 1234) |
| `npm run dev:all` | Next.js + WebSocket server (concurrently) |
| `npm run build` | Production build (set `NEXT_PUBLIC_WS_URL` if needed) |
| `npm run start` | Run production Next.js (port 3010) |
