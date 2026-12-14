# Arquitectura

- App: HTML + CSS + JavaScript sin build (www/), simple y robusta. Sin backend: no hace falta.
- Datos de música: API pública de Audius (lectura sin cuenta, `app_name=Resona`; clave opcional en Ajustes para más cuota).
- Persistencia: localStorage (favoritas, listas, ajustes). Sin tablas SQL: no hay base de datos de servidor.
- Móvil: Capacitor 6 envuelve www/ en una app Android; el APK lo compila GitHub Actions (JDK 17 + SDK).
- PWA: manifest + service worker para instalar sin APK.

## Riesgos
1. Disponibilidad/cuota de Audius (mitigación: clave opcional, mensajes de error claros).
2. Audio en segundo plano en WebView Android (mitigación: Media Session; si hace falta, plugin de servicio en primer plano).
3. Compilación del APK fuera de este entorno.

## Orden
Slice: buscar -> reproducir. Luego inicio, biblioteca, cola, reproductor completo, ajustes.
