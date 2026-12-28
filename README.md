# Visor 3D

Modelos 3D interactivos para el navegador, hechos con [three.js](https://threejs.org). Toda la geometría se genera por código a partir de planos; no hay modelos importados.

| Modelo | Referencia | Escenas |
| --- | --- | --- |
| **FCX20** (`src/fcx20`) | Vista lateral y vista en perspectiva | Mar, estudio |
| **M-346** (`src/m346`) | Plano de tres vistas con escala en metros | Pista, vuelo, estudio |

## Usar

Abrí `dist/fcx20.html` o `dist/m346.html` con doble clic. Cada uno es un solo archivo y funciona sin internet.

- Arrastrar: girar. Rueda o pellizco: acercar. Clic derecho: desplazar.
- Flechas: girar. Números: cambiar de vista.

## Modificar

```bash
npm install
npm run build
```

- `src/comun/kit.js`: herramientas de geometría y materiales.
- `src/comun/visor.js`: escena, luces, cielo, mar, pista, cámaras y controles.
- `src/comun/plantilla.html`: página y estilos.
- `src/<modelo>/`: geometría del modelo y su configuración de vistas.

Para sumar un modelo, creá su carpeta en `src/` y agregalo a `MODELS` en `build.mjs`.

## Qué es estimado

- **FCX20:** proporciones según los planos, sin escala real. El frente del puente, el fondo del casco y los accesorios de proa son aproximados.
- **M-346:** medidas exteriores tomadas del plano. El interior de la cabina, los conductos, las toberas y el mecanismo del tren son aproximados.
