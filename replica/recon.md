# Recon: reproductor de música tipo Spotify (solo funciones y patrones de UX)

Fuentes: centro de ayuda público de Spotify (Search, Your Library, Play Queue, Shuffle, Repeat, Now Playing, Playlists), ficha pública de App Store, documentación pública de Audius y Jamendo.

## Pantallas
| ID | Pantalla | Propósito | Componentes |
| --- | --- | --- | --- |
| S01 | Inicio | Descubrir: tendencias y por género | chips de género, lista de pistas, tarjetas |
| S02 | Buscar | Buscar canciones/artistas | campo de búsqueda, resultados, estado vacío/error |
| S03 | Tu biblioteca | Favoritas y listas propias | pestañas, lista de listas, lista de pistas |
| S04 | Detalle de lista | Ver/reproducir/quitar pistas | cabecera, botón reproducir, lista |
| S05 | Mini reproductor | Control rápido | carátula, título, play/pausa, barra |
| S06 | Reproduciendo (completo) | Control total | carátula grande, seek, shuffle, repeat, like, cola |
| S07 | Cola | Ver y reordenar lo siguiente | lista, quitar |
| S08 | Ajustes | Clave API opcional, borrar datos | formulario |

## Flujos
- F01 Buscar -> tocar pista -> suena -> mini reproductor -> abrir completo
- F02 Dar like -> aparece en Biblioteca -> reproducir desde allí
- F03 Crear lista -> añadir pista (menú) -> abrir lista -> reproducir
- F04 Añadir a la cola -> ver cola -> quitar

## Fuera de alcance (no clonable)
Catálogo licenciado de Spotify, cuentas de Spotify, podcasts, modo sin conexión con DRM, Connect, letras. El catálogo viene de Audius (abierto, gratuito, sin anuncios).

Tamaño: S.
