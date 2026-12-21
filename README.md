# g0nxz.github.io — Portfolio & Writeups

Portfolio personal y base de writeups técnicos de **Xavi Siles (`g0nxz`)**, diseñado para enlazarse desde LinkedIn y servirse en **GitHub Pages** (`https://g0nxz.github.io`) como sitio 100 % estático sin frameworks ni rastreadores.

## Estructura

- `index.html` — Shell principal, navegación por pestañas y paleta rápida `⌘K`.
- `styles.css` — Sistema visual oscuro (obsidian + emerald/cyan/violet + tipografía monoespaciada).
- `data.js` — Perfil, enlaces (LinkedIn, GitHub, HTB, email), certificaciones y proyectos.
- `app.js` — Router hash SPA (`#inicio`, `#proyectos`, `#writeups`, `#writeups/<slug>`, `#certificaciones`) y parser Markdown con índice automático y copia rápida de código.
- `writeups/` — Índice `index.json` y artículos en Markdown puro.
- `publish-writeup.py` — Script CLI para importar notas desde Obsidian (`htb-notes`) limpiando sintaxis Obsidian y comprobando que no se filtren flags, hashes, tokens ni IPs privadas.

## Vista previa en local

```bash
python3 -m http.server 8080
# Abrir http://localhost:8080
```

## Publicar un nuevo writeup (máquina retirada o artículo)

```bash
./publish-writeup.py ~/ruta/a/tu-nota.md \
  --category "HTB Retired" \
  --difficulty Medium \
  --title "HTB · NombreMaquina (Linux)" \
  --summary "Resumen breve de la cadena de ataque y lecciones clave." \
  --tags "Linux,Web,Active Directory"

git add writeups/
git commit -m "writeup: NombreMaquina"
git push
```

## Reglas de publicación

- Publicar únicamente **máquinas retiradas**, CTFs finalizados, metodologías propias y arquitectura sanitizada.
- Nunca subir flags, hashes reales, credenciales, IPs privadas del homelab ni material de cursos de pago.
