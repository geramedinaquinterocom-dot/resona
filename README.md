# Resona

Reproductor de música libre y sin anuncios. Catálogo: Audius (abierto y gratuito). Diseño y marca propios.

## Obtener el APK (la forma fácil, sin instalar nada)
1. Crea un repositorio vacío en GitHub y sube esta carpeta (`git init`, `git add .`, `git commit`, `git push`).
2. En GitHub: pestaña **Actions** → **Build APK** → **Run workflow**.
3. Al terminar (unos 5 min), abre la ejecución y descarga el artefacto **Resona-apk** (contiene `app-debug.apk`).
4. Pásalo al celular e instálalo (activa "instalar apps desconocidas" para tu navegador o gestor de archivos).

## Con Android Studio
`npm install` → `npx cap sync android` → `npx cap open android` → Build > Build APK(s).

## Sin APK
Sube la carpeta `www/` a cualquier hosting estático (Netlify, GitHub Pages) y en el celular usa "Instalar app / Añadir a pantalla de inicio".

## Notas
- Sin cuenta, sin anuncios. Favoritas y listas se guardan en el dispositivo.
- En Ajustes puedes pegar una clave gratuita de Audius para más cuota.
- El APK es de depuración (sirve para uso personal). Para publicar en Play Store hay que firmarlo.
- Si Android corta el audio con la pantalla apagada, hay que añadir un plugin de servicio en primer plano.
