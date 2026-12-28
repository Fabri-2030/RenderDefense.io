# RenderDefense

Modelos 3D interactivos para el navegador, hechos con [three.js](https://threejs.org). Toda la geometría se genera por código a partir de planos; no hay modelos importados.

| Modelo | Referencia | Escenas |
| --- | --- | --- |
| **FCX20** (`src/fcx20`) | Vista lateral y vista en perspectiva | Mar, estudio |
| **M-346** (`src/m346`) | Plano de tres vistas con escala en metros | Pista, vuelo, estudio |

## Usar

El sitio abre en un menú para elegir el modelo. Para verlos sin internet, abrí `offline/fcx20.html` o `offline/m346.html` con doble clic: cada uno es un solo archivo.

- Arrastrar: girar. Rueda o pellizco: acercar. Clic derecho: desplazar.
- Flechas: girar. Números: cambiar de vista.

## Modificar

```bash
npm install
npm run build     # sitio en dist/ (lo que publica Vercel)
npm run offline   # archivos sueltos en offline/
```

- `src/comun/kit.js`: herramientas de geometría y materiales.
- `src/comun/visor.js`: escena, luces, cielo, mar, pista, cámaras y controles.
- `src/comun/plantilla.html`: página y estilos del visor.
- `src/comun/modelos.js`: lista de modelos y textos del menú.
- `src/menu.html`: menú principal.
- `img/`: portadas del menú, `<modelo>.webp` (1920x620) y `<modelo>-movil.webp` (800x700).
- `src/<modelo>/`: geometría del modelo y su configuración de vistas.

Para sumar un modelo, creá su carpeta en `src/`, agregalo a `src/comun/modelos.js` y poné sus dos portadas en `img/`.

## Carga y caché

- three.js va en un archivo común a todos los modelos, así que se descarga una sola vez.
- Los archivos de `/assets` llevan un código en el nombre que cambia con su contenido: el navegador los guarda un año. Las páginas se revisan en cada visita, así que una versión nueva se ve enseguida. Se configura en `vercel.json`.
- En celulares y equipos con poca memoria se usan sombras y reflejos más livianos. Si el equipo no llega, el visor baja la resolución solo.

## Qué es estimado

- **FCX20:** proporciones según los planos, sin escala real. El frente del puente, el fondo del casco y los accesorios de proa son aproximados.
- **M-346:** medidas exteriores tomadas del plano. El interior de la cabina, los conductos, las toberas y el mecanismo del tren son aproximados.
