# Music Royale

Una web para enfrentar playlists de YouTube canción contra canción y ver cuál gana. La empecé para comparar mis recaps de YouTube Music de cada año (2022, 2023, 2024, 2025...) y por el camino le he ido añadiendo cosas.

Está hecha con React y Vite y usa la API de YouTube Data v3. No hay servidor: todo ocurre en el navegador.

## Cómo se juega

Eliges entre 2 y 6 playlists (pegando las URLs o con uno de los botones de recaps que tengo preparados), eliges un modo y empiezas. En cada enfrentamiento sale una canción de cada playlist: las escuchas y votas la que más te guste. Al final gana la playlist con más votos.

Si no le pones nombre a una playlist, usa el título que tiene en YouTube.

### Modos

**Por posiciones.** Enfrenta puesto contra puesto, empezando por el último. Si la playlist más larga tiene 96 canciones, el torneo arranca en la posición 96 y las más cortas entran cuando les toca. Está pensado para los recaps, donde la posición es lo que importa.

**Aleatorio.** Tú eliges cuántos enfrentamientos quieres y salen canciones al azar de cada playlist. No se repite ninguna canción en toda la batalla, ni por ID ni por título (tengo playlists con canciones duplicadas). Si pides más enfrentamientos de los que dan las playlists, hace los que pueda y te avisa.

### Mientras juegas

- **Votar** suma un punto a esa playlist. **NS/NC** pasa al siguiente sin dárselo a nadie y **Saltar** avanza sin tocar el voto que ya hubiera.
- Puedes volver atrás y cambiar un voto: se resta de la playlist anterior y se suma a la nueva.
- Hay un campo para ir directamente a una posición (o a un enfrentamiento, en modo aleatorio).
- Si termina en empate, se elige una canción al azar de cada playlist empatada y tú decides cuál te gusta más.
- En ordenador, la canción suena al pasar el ratón por encima de su tarjeta. En móvil o ventanas estrechas se ve una playlist cada vez, con pestañas para cambiar de una a otra.
- La pantalla se adapta al tamaño de la ventana y no tiene scroll.

## Cosas a tener en cuenta

Los recaps de YouTube Music tienen 100 canciones, pero la API a veces solo devuelve unas 96 porque algunos vídeos ya no están disponibles. Por eso las playlists pueden tener longitudes distintas.

En modo aleatorio se descartan de entrada los vídeos borrados, privados o con la inserción desactivada, y si alguno falla al cargarse en pleno enfrentamiento se cambia por otro de la misma playlist. En modo posiciones no se quitan, porque eso movería las posiciones, así que puede salir alguno que no se reproduzca.

Solo funciona con playlists públicas o no listadas.

## Ejecutarlo en local

Necesitas una API key de YouTube:

1. Entra en la Google Cloud Console y crea un proyecto.
2. Activa la YouTube Data API v3.
3. Crea una API key.

Luego, en la carpeta `music_royale`, crea un archivo `.env` con tu clave:

```
VITE_YOUTUBE_API_KEY=tu_clave
```

e instala y arranca:

```bash
npm install
npm run dev
```

La clave acaba incluida en el JavaScript que se publica, así que si lo despliegas restríngela en la Cloud Console a tu dominio (referentes HTTP) y a la YouTube Data API.

## Despliegue

`npm run deploy` construye el proyecto y lo sube a GitHub Pages. La ruta base está en `vite.config.js` (`/Web_Playlist/`); si lo publicas en otro sitio, cámbiala.

## Pendiente

- Guardar configuraciones de playlists para no andar pegando URLs cada vez.
- Poder compartir esas configuraciones con otra gente.
- Spotify: lo he mirado y de momento lo descarto. La API solo deja leer playlists propias, pide Premium para desarrolladores y el reproductor embebido solo reproduce canciones completas con la sesión iniciada.
