# Taller El Pistón

Juego educativo 3D de mecánica con una Chevrolet Luv 2002 y motor Isuzu 4JB1T.
Trae **8 casos con 33 trabajos**: aceite, varadas en carretera, refrigeración, ACPM, turbo, correas y eléctrico. La lista está en [PLAN.md](PLAN.md).

**Página del juego:** https://cifras-analisis.github.io/Taller-El-Piston/

Cada trabajo empieza en la carretera:

1. Hablas con el cliente, que te espera al lado de la camioneta y te saluda.
2. Te subes, das llave y la llevas al taller sintiendo la falla. Si no puede andar, la recoge la grúa.
3. Revisas, diagnosticas y reparas **con tus manos**: giras la llave, jalas y encajas las piezas, bombeas el gato, frotas la mugre. Cuando hay que probar algo, te subes y aceleras en neutro.
   Cada hallazgo, bueno o malo, explica qué significa. Lo que se mide primero lo lees tú.
4. Al final, si el arreglo lo pide, sales a probarla en la vía.

Las cinco varadas del caso 3 son distintas: se arreglan ahí mismo en la orilla, con lo que un conductor puede llevar en el carro.

## Cómo abrirlo

Doble clic en **`Taller El Piston.exe`**. No necesita internet ni instalar nada: usa el Edge que ya trae Windows.
En GitHub el `.exe` no está entre los archivos: se baja de la [última versión](https://github.com/Cifras-Analisis/Taller-El-Piston/releases/latest).
Puedes copiar ese archivo a otro PC con Windows 10 u 11. Si allá sale el aviso azul de SmartScreen, es porque el programa no tiene firma pagada: "Más información → Ejecutar de todas formas".

El progreso se guarda en cada PC. El del `.exe` y el de `npm run dev` son distintos.

## Cómo correrlo para modificarlo

Necesitas [Node.js](https://nodejs.org) 20.19 o más nuevo.

```
npm install      (solo la primera vez; pide internet)
npm run dev      (abre http://localhost:5173)
```

Para la versión final: `npm run build` crea la carpeta `dist`, y `npm run preview` la abre.
Después de instalar funciona sin internet. No sirve abrir `index.html` con doble clic: el navegador lo bloquea.

Para volver a crear el `.exe` después de un cambio: cierra el juego y corre `npm run exe`.

## Controles

| Acción | Control |
|---|---|
| Caminar | W A S D, o clic en el piso |
| Tomar una herramienta, un repuesto o una pieza suelta | Acercarse y oprimir E. Desde lejos no se puede |
| Mirar o trabajar una pieza del carro | Clic en la pieza |
| Lo que sigue | Clic en la señal amarilla, o Espacio |
| Pasar un texto | Botón Continuar, o Espacio. Ninguno se quita solo |
| Girar la vista | Q y E sostenidas, flechas, arrastrar, o dos dedos en el panel táctil |
| Acercar y alejar | Abrir y cerrar dos dedos, o la rueda del ratón |
| Ver el motor | V |
| Ver a través de la carrocería | X |
| Elegir herramienta del cinturón | 1 a 5 |
| Alejarse de una pieza | Esc |
| Volver al menú desde un circuito | Botón de arriba a la izquierda, o Esc |
| Pasar las fotos de una pieza | Flechas a los lados de la foto, o ← y → del teclado. Esc la cierra |
| En la camioneta: llave | Espacio o E. Una vez da contacto; sostenida da arranque |
| Acelerar / frenar | W / S |
| Girar el timón | A / D |
| Cambiar vista / saltar el viaje | C / N |

Las flechas del piso y la señal amarilla muestran a dónde ir y a cuántos metros.

### Con guía y sin guía

Los 33 trabajos llevan guía: el juego señala cada paso y explica para qué es.

Cuando los terminas todos, en el menú se abre la **Prueba sin guía**. Sale un trabajo al azar, sin decirte cuál es, y nadie te señala los pasos. No se repite ninguno hasta que resuelvas los 33. Si te atascas puedes pedir una pista por 15 XP, pero ese trabajo no cuenta y puede volver a salir. Las reglas están en `src/juego/sinGuia.js`.

### Movimientos con las manos

Un aro amarillo muestra sobre la pieza qué movimiento toca y cuánto llevas. Abajo dice cómo se hace y con qué tecla.

| Movimiento | Con el ratón | Con el teclado |
|---|---|---|
| Girar una llave, una tapa o una válvula | Clic oprimido y dar vueltas | A hacia la izquierda, D hacia la derecha |
| Jalar o encajar una pieza, levantar el capó | Clic oprimido y mover hacia donde va la flecha | S jala, W empuja o sube |
| Limpiar, raspar, cepillar, untar | Clic oprimido y frotar de lado a lado | A y D |
| Bombear el gato o la perilla de cebado | Clic oprimido, bajar y subir varias veces | S varias veces |
| Elevador, oprimir la correa, echar líquido | Dejar el clic oprimido | Dejar oprimido Espacio |
| Medir, conectar pinzas, poner algo pequeño | Clic en el círculo que sigue | Espacio |
| Buscar con la linterna o con la mano | Pasar por cada círculo | Espacio |
| Que lo haga el mecánico | Botón que sale si te demoras | N |

Mientras haces un movimiento, la vista se gira con Q y E, con las flechas o con el clic derecho. Ningún movimiento quita puntos.
Si prefieres que el mecánico los haga todos solo, quita la marca en **Ajustes → Hacer los movimientos yo mismo**.

## Medidas

En el botón **Medidas** (en el taller) o en **Para consultar** (en el menú) está cada medida: con qué se toma, cómo se lee, cuánto debe dar, qué le pasa al motor si queda mal y cómo se corrige.

- **Aceite:** se mide con la varilla, que tiene dos huequitos cerca de la punta: mínimo y máximo. Al echar, el aceite se demora en bajar al cárter; si mides de una vez, la varilla engaña.
- **Si echaste de más:** se saca con la bomba de succión por el tubo de la varilla, o soltando un poco el tapón del cárter. El juego no te deja cerrar con un nivel malo: te dice qué le pasaría al motor y te deja corregirlo. En el juego se saca con una jeringa.
- **Grados del aceite** (15W-40): en la tarjeta de la varilla, del filtro y de la tapa del aceite, y en **Para consultar**.

De dónde sale cada número está en `src/datos/medidas.json`, en `fuente`. Varios vienen del manual del Isuzu 4JB1 en su versión industrial: antes de usarlos en un carro de verdad, confírmalos en el manual de tu Luv.

## Fotos de piezas reales

Son 72 y vienen de Wikimedia Commons, todas de uso libre. Al tocar una sale su autor y su licencia; la lista completa está en `src/fotos/CREDITOS.md`. Si compartes el juego, deja esos créditos.
Casi todas son de otros carros. El motor, la varilla, la bomba de cebado y varias mangueras sí son de un Isuzu 2500 Turbo.

Para agregar una: pon el `.jpg` en `src/fotos`, sus datos en `src/datos/fotos.json` y su nombre en `fotos`, dentro de la pieza (`piezas.json`), del número del circuito (`sistemas.json`) o del trabajo.

## Cómo medir el rendimiento

1. En el juego: **Ajustes → Mostrar FPS**. Muestra FPS, dibujos y triángulos.
2. Mira tres sitios: el taller caminando, debajo de la camioneta con el elevador arriba (el más pesado) y los circuitos animados.
3. Metas: 60 FPS y menos de 150 dibujos. Si el PC no alcanza, el juego baja solo la nitidez y la vuelve a subir cuando puede (se ve al lado de los FPS). Si aún se traba, usa **Calidad: Baja**.
4. Para medir todos los sitios pesados de una vez: `npm run dev` y, en la consola del navegador, `console.table(await (await import('/scripts/autojuego.js')).tiempos())`.

La ventana del juego debe estar visible: el navegador frena las páginas tapadas.

La primera vez en cada PC (y después de cada cambio) puede haber un salto corto, por ejemplo al prender el motor: la tarjeta gráfica está guardando lo que necesita. Mide desde la segunda vez.

## Cómo agregar un caso

1. Copia un archivo de `src/datos/casos/` (por ejemplo `caso6-aire.json`) con otro nombre, en la misma carpeta. Aparece solo en el menú.
2. Cambia `id`, `orden` y `titulo`. Luego edita:
   - `hipotesis`: causas posibles.
   - `inspeccion.puntos`: qué se puede revisar.
   - `trabajos`: cliente, causa real, hallazgos, pasos y quiz.
   - `significa` en cada punto y cada prueba: qué quiere decir que esté bien. `significados` en el trabajo: qué quiere decir cada hallazgo.
   - `medida` en un punto: el nombre de una medida de `medidas.json`. `lecturas` en el trabajo: lo que marca el aparato (`lee`) y si está `bien`, `bajo` o `alto` (`es`).
   - `cliente.figura`: `don`, `dona`, `joven` o `mujer`.
   - `viaje`: qué se siente al manejarla hasta el taller. `ruta`: qué se siente en la prueba final por la vía.
   - `escenario: "carretera"` si se arregla en la orilla. Allá no hay elevador y solo se puede usar lo que lleva un conductor. En `llevar` va la lista para el cliente.
3. Cada paso dice qué pieza toca (`objetivo`), qué se hace (`tipo`: `accion`, `quitar`, `poner`, `mover`, `llenar`, `purgar`, `tensar`, `calibrar`), con qué `herramienta` y qué pasos van antes (`requiere`).
4. Los pasos que se repiten están en `src/datos/pasos-comunes.json`. Se usan con su nombre: `"epp"`, o `{ "usar": "tensar", "requiere": [...] }` para cambiarles algo.
5. El movimiento de cada paso sale de su herramienta: trapo, cepillo y espátula frotan; la linterna busca; el multímetro toca. Para pedir otro se agrega `"gesto"`: ver abajo.
6. Ejecuta `npm run verificar`: avisa si un nombre no existe o si un paso queda imposible.

Las piezas, herramientas y repuestos se describen en `src/datos/`. Si el caso usa una pieza que no está en 3D
(por ejemplo, la barra de dirección), hay que modelarla en `src/mundo/`.

### El movimiento de un paso

```json
"gesto": { "tipo": "frotar", "mugre": "sulfato", "puntos": [[0.4, 0.976, 0.53], [0.6, 0.976, 0.53]], "ancho": 62, "alto": 44 }
```

| `tipo` | Qué hace el jugador | Campos que más se usan |
|---|---|---|
| `frotar` | Limpia, raspa o unta | `mugre` (`grasa`, `hollin`, `oxido`, `sulfato`, `empaque`, `polvo`, `caucho`, `agua`, `acpm`, `vaselina`), `ancho` y `alto` en pixeles |
| `buscar` | Pasa la luz o la mano por unos círculos | `puntos` o `cuantos` |
| `tocar` | Toca unos puntos en orden | `puntos` con nombre: `[x, y, z, "Punta roja"]` |
| `mover` | Mueve algo de lado a lado para sentir si tiene juego | `eje`, `cuanto` (radianes) o `corre` (metros), `veces` |
| `girar` | Le da vueltas a algo | `eje`, `vueltas`, `aprieta` |
| `bombear` | Baja y sube una perilla | `trozo`, `baja`, `veces` |
| `hundir` | Oprime con el dedo | `eje`, `cuanto` |
| `varilla`, `destapar`, `tornillos` | Mide el aceite, destapa para mirar, afloja sin quitar | `adentro`, `hasta` |

Menos los de la última fila, todos aceptan `en` (el sitio), `pieza`, `radio` (qué tan cerca se mira), `titulo` y `cara` (hacia dónde mira lo que se trabaja, si la cámara queda mal).
Los sitios van en metros desde el centro del motor: `x` hacia la trompa, `y` hacia arriba y `z` hacia el lado de la batería. Una lista de gestos se hace en orden.

**Datos técnicos:** no se escriben torques, capacidades ni holguras de memoria.
Donde falta el dato va "verificar en manual de taller Isuzu 4JB1T".

## Música

El `.exe` trae ocho canciones de [Pixabay](https://pixabay.com/music/). Se pueden usar gratis dentro de un juego, pero no repartir como archivos sueltos. Por eso en GitHub no están: si armas el juego desde este código, funciona igual, pero sin música de fondo.

Para ponérsela, baja las canciones de su página, o usa otras, y deja los `.mp3` en la carpeta principal. Entran solos, y cada uno se carga cuando va a sonar.

| Canción | Artista | Dónde suena |
|---|---|---|
| [Jazz Upbeat](https://pixabay.com/music/smooth-jazz-jazz-upbeat-632668/) | StudioKolomna | Menú |
| [Bebop Jazz Study Session](https://pixabay.com/music/bossa-nova-bebop-jazz-study-session-552785/) | alex-morgan | Taller |
| [Latin Salsa Caliente](https://pixabay.com/music/urban-latin-latin-salsa-caliente-537472/) | alex-morgan | Taller |
| [Bebop](https://pixabay.com/music/vintage-bebop-597721/) | Aurec | Taller |
| [Mechanical Heart](https://pixabay.com/music/small-emotions-mechanical-heart-596449/) | ElectroAnimals | Taller |
| [Jazz - Jazz Music](https://pixabay.com/music/traditional-jazz-jazz-jazz-music-649034/) | lNPLUSMUSIC | Taller |
| [Old School Salsa 04](https://pixabay.com/music/salsa-old-school-salsa-04-499573/) | VJGalaxy | Taller |
| [190501 - Dark / Industrial / Ambient](https://pixabay.com/music/electronic-190501-dark-industrial-ambient-mechanical-electronica-155502/) | WELC0MEИ0 | Taller |

La del menú es la que empieza por `studiokolomna-jazz-upbeat`. Para cambiarla: `MENU`, en `src/nucleo/musica.js`. `Opening.mp3` no se usa.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `src/datos` | Textos, casos, piezas, medidas, circuitos y niveles (JSON) |
| `src/fotos` | Fotos de piezas reales y sus créditos |
| `src/mundo` | Carretera, taller, camioneta, motor, personajes y herramientas. Las piezas del motor están en `bloque`, `mecanica`, `transmision`, `aire`, `combustible` y `refrigeracion` |
| `src/juego` | Reglas, pasos, movimientos con las manos, manejo, XP y estrellas |
| `src/ui` | Menús y ventanas |
| `src/nucleo` | Cámara, sonido, animación, materiales, guardado, nitidez automática y rayos rápidos (qué pieza hay bajo el ratón) |
| `scripts` | Validador de datos, jugador automático para pruebas y creador del `.exe` |
| `escritorio` | Código e icono del `.exe` |

## Créditos

- **Fotos:** Wikimedia Commons. Cada una conserva su autor y su licencia: [lista completa](src/fotos/CREDITOS.md).
- **Música:** los artistas de la tabla de arriba, en Pixabay.
- **3D:** [Three.js](https://threejs.org), licencia MIT.
- **Letra:** [Barlow](https://github.com/jpt/barlow), licencia OFL.
- **Medidas:** de dónde sale cada número está en `src/datos/medidas.json`.

Las licencias de Three.js y de Barlow quedan completas en `dist/licencias.md` al armar el juego, y también van dentro del `.exe`.

Es un juego para aprender. No tiene relación con Chevrolet ni con Isuzu.
