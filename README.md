# RenderDefense

Modelos 3D interactivos para el navegador, hechos con [three.js](https://threejs.org). Toda la geometría se genera por código a partir de planos; no hay modelos importados.

| Modelo | Referencia | Escenas |
| --- | --- | --- |
| **FCX20** (`src/fcx20`) | Vista lateral y vista en perspectiva | Mar, estudio |
| **M-346** (`src/m346`) | Plano de tres vistas con escala en metros | Pista, vuelo, estudio |
| **F-16BM** (`src/f16bm`) | Plano de tres vistas y fotos de detalle | Vuelo, pista, estudio |
| **Rafale C** (`src/rafale`) | Vista lateral y perspectivas; reutiliza el piloto, las bombas GBU-12 y el postquemador | Vuelo, pista, estudio |
| **F-35A** (`src/f35`) | Fotos y plano de tres vistas de dominio público (Wikimedia Commons) | Vuelo, pista, estudio |
| **C-130J** (`src/c130j`) | Perfil a escala del AC-130 y fotos del C-130J | Vuelo, pista, estudio |
| **MQ-9** (`src/mq9`) | Plano de tres vistas acotado en pies y fotos | Vuelo, pista, estudio |
| **Daegu 821** (`src/daegu`) | Diez imágenes en perspectiva | Mar, estudio |
| **F-110** (`src/f110`) | Foto cenital y perspectivas; reutiliza el cañón de 127 mm, los misiles y el Sea Hawk | Mar, estudio |
| **FREMM EVO** (`src/fremm`) | Vista lateral, maqueta, planta y perspectivas; reutiliza el cañón de 76 mm y el Sea Hawk | Mar, estudio |
| **Arleigh Burke 51** (`src/burke`) | Vista lateral, perspectivas y fotos; lleva un Sea Hawk (`src/comun/seahawk.js`, compartido con el FCX20) | Mar, estudio |
| **Hobart 39** (`src/hobart`) | Trece imágenes en perspectiva y fotos públicas | Mar, estudio |
| **Columbia** (`src/columbia`) | Once imágenes en perspectiva | Superficie, sumergido, estudio |
| **Scorpène** (`src/scorpene`) | Vistas de los dos lados, de popa y en perspectiva | Superficie, sumergido, estudio |

## Usar

El sitio abre en un menú para elegir el modelo. Para verlos sin internet, abrí cualquiera de los archivos de `offline/` con doble clic: cada uno es un solo archivo.

- Touchpad: dos dedos giran, el pellizco acerca, Shift con dos dedos mueve el modelo de lugar. No hace falta hacer clic.
- Mouse: la rueda gira, Ctrl con la rueda o las teclas + y - acercan. Arrastrar gira y el clic derecho mueve de lugar.
- Celular: un dedo gira, el pellizco acerca, dos dedos mueven de lugar.
- Flechas: girar. Números: cambiar de vista.

## Modificar

```bash
npm install
npm run build     # sitio en dist/ (lo que publica Vercel)
npm run offline   # archivos sueltos en offline/
```

- `src/comun/kit.js`: herramientas de geometría y materiales.
- `src/comun/visor.js`: escena, luces, mar, pista, cámaras y controles.
- `src/comun/cielo.js`: cielo y nubes con volumen. Se calculan una vez por cada hora del día y después solo se consultan.
- `src/comun/imagen.js`: etapas de la imagen (sombra de contacto, resplandor, contraste y nitidez).
- `src/comun/avion.js`: piezas y pintura comunes a los aviones.
- `src/comun/calcos.js`: líneas de paneles, carteles y escarapelas.
- `src/comun/barco.js`: acero pintado común a los barcos.
- `src/comun/plantilla.html`: página y estilos del visor.
- `src/comun/modelos.js`: lista de modelos y textos del menú.
- `src/menu.html`: menú principal.
- `img/`: portadas del menú, `<modelo>.webp` (1920x620) y `<modelo>-movil.webp` (800x700).
- `src/<modelo>/`: geometría del modelo y su configuración de vistas.

Para sumar un modelo, creá su carpeta en `src/`, agregalo a `src/comun/modelos.js` y poné sus dos portadas en `img/`.

## Carga y caché

- three.js va en un archivo común a todos los modelos, así que se descarga una sola vez.
- Los archivos de `/assets` llevan un código en el nombre que cambia con su contenido: el navegador los guarda un año. Las páginas se revisan en cada visita, así que una versión nueva se ve enseguida. Se configura en `vercel.json`.
- `src/sw.js` guarda en el navegador el código de todos los modelos y las tipografías después de la primera visita. Los archivos salen de ahí al instante; las páginas vienen de la red y, si tarda más de 1,2 s o no hay conexión, se usa la copia guardada. Al publicar una versión nueva se borran los archivos que ya no se usan.
- En Chrome y Edge, al dejar el puntero sobre una tarjeta del menú el modelo se arma por detrás, así que al hacer clic aparece casi enseguida. No se hace en celulares, en equipos con poca memoria ni con el ahorro de datos activo.
- Las líneas de plano se calculan la primera vez que se encienden, no al cargar.
- En celulares y equipos con poca memoria se usan sombras y reflejos más livianos.
- Mientras hay movimiento, la resolución se ajusta sola para mantener la fluidez y vuelve a subir cuando el equipo puede. Con la imagen quieta se suman 40 cuadros a resolución completa y después el visor deja de dibujar.

## Qué es estimado

- **FCX20:** proporciones según los planos, sin escala real. El frente del puente, el fondo del casco y los accesorios de proa son aproximados.
- **M-346:** medidas exteriores tomadas del plano. El interior de la cabina, los conductos, las toberas y el mecanismo del tren son aproximados.
- **F-16BM:** perfil tomado del plano; el largo de la vista superior se ajustó al del perfil, porque en el plano no coinciden. El interior de la cabina, la tobera, el tren y las inscripciones chicas son aproximados. El armamento sigue el plano y la foto; la matrícula M-1008 es la del plano.
- **Rafale C:** el perfil se midió sobre la vista lateral, corrigiendo su perspectiva, con 15,27 m de largo y 10,8 m de envergadura. La planta se ajustó a la superficie alar conocida. La cabina, el tren, los pozos, las tomas por dentro y las líneas de paneles son aproximados.
- **F-35A:** contorno y medidas tomados del plano. El interior de las bodegas, la cabina, el tren, la tobera por dentro y las líneas de paneles son aproximados.
- **Piloto** (`src/comun/piloto.js`): una sola pieza para el F-35A, el F-16BM, el M-346 y el Rafale C, sentado o de pie según la pose de sus articulaciones.
- **Postquemador** (`src/comun/fuego.js`): llama volumétrica animada para los tres jets, encendida en vuelo. El M-346 real no tiene postquemador; ahí es un efecto visual.
- **F-110:** las posiciones a lo largo del casco se midieron sobre la foto cenital, tomando 145 m de eslora. Las alturas se estimaron de las perspectivas. La obra viva, los domos y los equipos chicos son aproximados.
- **C-130J:** el perfil se midió sobre la vista lateral. La envergadura, la planta del ala y la posición de los motores salen de las dimensiones conocidas del avión. La pintura y las marcas son las de las fotos. La bodega, el tren y los cañones de la versión AC-130 son aproximados.
- **MQ-9:** medidas tomadas de las cotas del plano, incluida la envergadura de 86 pies. El sensor, las antenas, el armamento, la pintura y la matrícula salen de las fotos. El mecanismo del tren y el interior del motor son aproximados.
- **Daegu 821:** no hay plano. Las medidas salen de reconstruir la cámara de cada imagen, con 122 m de eslora como escala. Los equipos chicos de cubierta y lo que ninguna imagen muestra son aproximados.
- **Columbia:** no hay plano. Las medidas salen de reconstruir la cámara de nueve imágenes, con unos 171 m de eslora como escala. Los números de calado, el interior de los tubos y el propulsor por dentro son aproximados.
- **Scorpène:** calcado del perfil, con 66,4 m de eslora como escala. No se modela el soporte de las imágenes. Los colores de los mástiles son realistas, no los del dibujo, y las juntas de las losetas, el gris y las manchas son aproximados.

## Tipografía

Geist y Geist Mono, con licencia libre SIL Open Font License 1.1.
