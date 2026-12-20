Nota de sesión guarda notas para cada espacio de trabajo: lo que hay que recordar, o hacer más tarde, en esa sesión. Cada línea es una nota o una tarea con Markdown en línea (negrita, cursiva, código y enlaces), y una tarea puede tener vencimiento y recordatorio.

## Dónde aparece

- **Botón Nota** sobre el campo de mensaje, o ⌘⇧M en una sesión (Ctrl+Shift+M en Windows y Linux): despliega la tarjeta de nota de la sesión al final del chat con el cursor en la línea para añadir, también cuando la nota está vacía. Escribe una línea y pulsa Enter. Otra pulsación pliega la tarjeta y devuelve el cursor al mensaje.
- **Tarjeta del chat**: en cuanto la nota de un espacio de trabajo tiene líneas, sus conversaciones muestran la tarjeta al final del chat, plegada en la primera línea y el progreso de las tareas. Púlsala para desplegarla. Al pasar el puntero por una línea puedes editarla, convertirla en nota o tarea, ponerla en el mensaje, darle un vencimiento o eliminarla. La papelera junto al progreso borra líneas de una vez: púlsala y elige Quitar hechas o Borrar todo. En un chat mostrado dentro de la pantalla de otro plugin, como Streams, no hay botón Nota, así que una nota vacía muestra un botón Nota al final del chat; púlsalo para desplegar la tarjeta. El atajo solo funciona en las pestañas de agentes.
- **Nota de sesión** en la barra lateral: reúne la nota de cada espacio de trabajo en una pantalla, como tarjetas por sesión o como una lista de líneas. Un solo cuadro de búsqueda lo filtra todo: escribe palabras o filtros como `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed`, con `-` para excluir. Mientras escribes sugiere filtros, y los filtros aparecen como chips que puedes quitar o añadir desde + Filtro. Ordena por vencimiento, más recientes, pendientes, avance o nombre de sesión, y agrupa por sesión, proyecto, día de vencimiento o tipo. Hoy, Vencidas, Esta semana y Todas son vistas listas, y Guardar vista actual guarda las tuyas. Las notas de espacios cerrados se quedan hasta que las eliminas.
- **Filas de espacio de trabajo** en la barra lateral: muestran cuántas líneas tiene la nota y, mientras queden tareas abiertas, cuántas faltan.

## Teclado

- Al editar una línea, Enter crea una nueva justo debajo; con el cursor a mitad de línea la divide ahí. Shift+Enter añade un salto dentro de una línea, y al pegar varias líneas se añade una por cada una.
- Empezar la línea con `[ ] ` la convierte en tarea; `# `, `## `, `### `, `1. ` y `> ` crean títulos, listas numeradas y citas.
- `/` al inicio de la línea o tras un espacio abre un menú de comandos: tipos de línea y sangría, vencimiento (Vencimiento… abre el selector; `/15:30` o `/mañana 9` lo fijan directamente), recordatorio sí o no, hecha, poner en el mensaje y eliminar.
- Tab y Shift+Tab aplican y quitan sangría. ⌃⌥1–3 crean un título, ⌃⌥4 una tarea, ⌃⌥5 una nota, ⌃⌥6 una lista numerada y ⌃⌥7 una cita (Ctrl+Alt en Windows y Linux), y ⌘↵ marca como hecha la tarea que editas.
- En la lista de líneas de la pantalla Nota de sesión funcionan ↑↓, Space, E, Enter y /.
- Las teclas se cambian en Ajustes → Atajos.

## Vencimientos y recordatorios

El vencimiento de una tarea se elige en el selector de vencimiento: ábrelo con el reloj de la línea, pulsando la hora de vencimiento o con Vencimiento… en el menú `/`, y escribe cuándo, como «mañana 15:00», «viernes 18:00» o «25/12»; también entiende frases en inglés y coreano como «in 2 hours». El selector muestra la fecha que entendió y, si una hora puede leerse de varias formas («3» es las 15:00 de hoy o las 3:00 de mañana), las demás opciones debajo. Sin nada escrito sugiere en una hora, esta tarde, mañana por la mañana y el lunes que viene, con un calendario del mes a un toque. Si no entiende las palabras, Pedir a la IA que lo lea se las pasa a un agente en segundo plano de este espacio de trabajo, que responde con una hora marcada como IA; solo se ejecuta cuando lo pulsas. También puedes escribir `@` y una hora en la propia línea, como «llamar a Ana @mañana 15:00»: un pequeño menú ofrece convertirlo en el vencimiento con recordatorio, y un `@` que no nombra una hora, como `@here`, queda tal cual. Un vencimiento convierte una nota en tarea. La línea de vencimiento se vuelve ámbar ese día y roja cuando pasa. La campana activa un recordatorio, a la hora o 10 minutos, una hora o un día antes; la notificación abre la sesión. Los recordatorios los envía el daemon mientras está en marcha; uno cuya hora pasa con el daemon detenido no se envía después. Puedes silenciarlos en Ajustes → Notificaciones.

## Ajustes

Ajustes → Plugins → Nota de sesión define cuánto se animan líneas, casillas y contadores: Desactivada, Suave, Normal o Viva. Con Reducir movimiento activado en el sistema, nada se mueve.

## Datos

Las notas, las vistas guardadas, los filtros del resumen y el ajuste de animación se guardan como JSON sin cifrar en los ajustes de host del plugin en el daemon y se sincronizan con todas las apps conectadas. El plugin no envía nada por su cuenta. Solo cuando eliges Pedir a la IA que lo lea en el selector de vencimiento, con un clic o pulsando Enter mientras está resaltado, las palabras que escribiste, la hora actual con su zona horaria y el idioma de la app pasan a un agente en segundo plano de este espacio de trabajo. Ese agente usa un modelo pequeño de un proveedor instalado, como Claude o Codex, así que las palabras llegan a ese proveedor como cualquier prompt de agente, y se archiva al terminar. El texto de una línea solo va al mensaje cuando pulsas su flecha. La interfaz está en inglés, coreano, japonés, chino simplificado y tradicional, español, portugués de Brasil, alemán y francés.

Requiere Paseo 0.21.3 o posterior.
