# pincel.dev

Landing con [Excalidraw](https://excalidraw.com) embebido. Next.js (App Router), puerto **3010** en desarrollo y producción.

---

## Requisitos

- **Node.js** 18+ (recomendado 20 o 22)
- **npm** 9+

---

## Correr en local

1. Clonar el repositorio (si aún no lo tienes):

   ```bash
   git clone https://github.com/miguelcarrascoq/pincel.dev.git
   cd pincel.dev
   ```

2. Instalar dependencias:

   ```bash
   npm install
   ```

3. Arrancar el servidor de desarrollo:

   ```bash
   npm run dev
   ```

4. Abrir en el navegador: **http://localhost:3010**

Para producción local (build + start):

```bash
npm run build
npm run start
```

---

## Desplegar en el VPS (Ubuntu)

El VPS debe ser **Ubuntu** con **nginx** instalado. La app escucha en el puerto **3010**; nginx hace de reverse proxy. El dominio (pincel.dev) está en **Cloudflare**; el registro del dominio en **nic.cl**.

### 1. DNS (Cloudflare)

- En Cloudflare, crear un registro **A** para `pincel.dev` (o `@`) apuntando a la **IP pública del VPS**.
- Opcional: CNAME `www.pincel.dev` → `pincel.dev`.
- En **nic.cl** solo hay que tener los nameservers del dominio apuntando a Cloudflare.

### 2. Clonar e instalar en el VPS

En el servidor (por ejemplo en `/var/www/pincel-dev`):

```bash
sudo mkdir -p /var/www
cd /var/www
sudo git clone https://github.com/miguelcarrascoq/pincel.dev.git pincel-dev
cd pincel-dev
sudo chown -R $USER:$USER .
npm ci
npm run build
```

Si la ruta es otra (ej. `/home/usuario/pincel.dev`), anótala; la usarás en el paso 4.

### 3. Servicio systemd

El archivo `pincel-dev.service` viene con `WorkingDirectory=/var/www/pincel-dev`. Si usas otra ruta, edítalo:

```bash
nano pincel-dev.service
```

Sustituir **todas** las apariciones de `/var/www/pincel-dev` por tu ruta real (ej. `/home/usuario/pincel.dev`).

Luego instalar y arrancar el servicio:

```bash
sudo cp pincel-dev.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable pincel-dev.service
sudo systemctl start pincel-dev.service
sudo systemctl status pincel-dev.service
```

### 4. Nginx

Crear un virtual host para pincel.dev que envíe el tráfico al puerto 3010:

```bash
sudo nano /etc/nginx/sites-available/pincel.dev
```

Contenido mínimo:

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

Activar el sitio y recargar nginx:

```bash
sudo ln -s /etc/nginx/sites-available/pincel.dev /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Para HTTPS con Let's Encrypt (opcional):

```bash
sudo certbot --nginx -d pincel.dev -d www.pincel.dev
```

Si usas solo el proxy de Cloudflare para SSL, puede bastar con HTTP en nginx.

### 5. Despliegues posteriores

Cuando quieras actualizar la app en el VPS, entra en la carpeta del proyecto y ejecuta:

```bash
cd /var/www/pincel-dev   # o la ruta que uses
./deploy.sh
```

El script hace:

- Validar que es un repo git y que existen `package.json` y `next.config`
- `git pull`
- `npm ci` y `npm run build`
- `sudo systemctl restart pincel-dev.service`

Si algo falla en las validaciones, no se hace pull ni reinicio.

---

## Estructura del proyecto

| Archivo / carpeta     | Descripción                                      |
|-----------------------|--------------------------------------------------|
| `app/`                | Next.js App Router (layout, página con Excalidraw) |
| `public/fonts/`       | Fuentes de Excalidraw (self-hosted)              |
| `start-next.sh`       | Arranque en producción (puerto 3010)             |
| `deploy.sh`           | Script de despliegue en el VPS                   |
| `pincel-dev.service`  | Unidad systemd para el VPS                      |

---

## Comandos útiles

| Comando           | Descripción                    |
|-------------------|--------------------------------|
| `npm run dev`     | Desarrollo en http://localhost:3010 |
| `npm run build`   | Build de producción            |
| `npm run start`   | Servir build (puerto 3010)      |
| `./deploy.sh`     | Desplegar en el VPS (en el servidor) |
