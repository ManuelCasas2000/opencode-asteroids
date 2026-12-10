# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye un power-up de velocidad, skins seleccionables, disparo triple activable con `T`, un escudo recargable y un asteroide especial tipo estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `C`       | Cambiar skin |
| `T`       | Activar/desactivar triple shot |
| `E`       | Activar/desactivar escudo |

## Puntuación

| Objeto          | Puntos |
| --------------- | ------ |
| Asteroide grande | 20     |
| Asteroide mediano | 50     |
| Asteroide pequeño | 100    |
| Estrella fugaz  | 150    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- **Skins de nave**: 5 apariencias vectoriales (Clásica, Delta, Aguja, Nova y Azul XL) que se pueden alternar con `C`. La selección se guarda en `localStorage` y también se refleja en los iconos de vidas. La skin Azul XL es el doble de grande y otorga el doble de puntos.
- Power-up **Velocidad**: aparece ocasionalmente y permanece en la arena hasta que lo recoges; al recogerlo duplica la velocidad de desplazamiento de la nave durante 5 segundos. Si recoges otro mientras está activo, la duración se reinicia. El HUD muestra el tiempo restante y una barra de progreso.
- **Triple shot**: pulsa `T` para disparar tres balas por pulsación durante 5 segundos, con 4° de separación entre trayectorias. Vuelve a pulsar `T` para desactivarlo antes de que termine; el HUD muestra el tiempo restante.
- **Escudo recargable**: se activa y desactiva pulsando `E`, y consume energía mientras está activo. Protege a la nave de asteroides y estrellas fugaces: el impacto destruye la amenaza sin otorgar puntos y los asteroides se fragmentan. Al desactivarlo se recarga tras una breve pausa; si se agota, queda bloqueado hasta recuperar un mínimo de energía. Un aro alrededor de la nave muestra la energía disponible y el estado (cian activo, tenue inactivo, rojo bloqueado), y el HUD indica el estado y la energía restante.
- **Estrella fugaz**: asteroide especial en forma de estrella, más rápido, con estela y tiempo limitado. Desaparece si no se destruye a tiempo y otorga 150 puntos al derribarlo.
