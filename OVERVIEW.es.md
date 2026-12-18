Nota de sesión guarda notas para cada espacio de trabajo: lo que hay que recordar, o hacer más tarde, en esa sesión. Cada línea es una nota o una tarea, y las líneas admiten Markdown en línea: negrita, cursiva, código y enlaces.

## Dónde aparece

- **Pastilla Nota** sobre el campo de mensaje, o ⌘⇧M en una sesión (Ctrl+Shift+M en Windows y Linux): despliega la tarjeta de nota de la sesión al final del chat, incluso vacía, con el cursor en la línea para añadir; otra pulsación la pliega. Escribe una línea y pulsa Enter. Shift+Enter añade un salto dentro de una línea, y al pegar varias líneas se añade una por cada una. Empezar la línea con `[ ] ` la convierte en tarea; `# `, `## `, `### `, `1. ` y `> ` crean títulos, listas numeradas y citas, y `/` al inicio de la línea o tras un espacio abre un menú de comandos: tipos de línea y sangría, vencimientos (escribe `/15:30` o `/mañana 9` para uno propio), recordatorio sí o no, hecha, poner en el mensaje y eliminar. Al editar una línea, Enter crea una nueva justo debajo, y con el cursor a mitad de línea la divide ahí. Tab y Shift+Tab aplican y quitan sangría. ⌃⌥1–3 crean un título, ⌃⌥4 una tarea, ⌃⌥5 una nota, ⌃⌥6 una lista numerada y ⌃⌥7 una cita (Ctrl+Alt en Windows y Linux), y ⌘↵ marca como hecha la tarea que editas. Al pasar el puntero por una línea puedes editarla, convertirla en nota o tarea, ponerla en el mensaje, darle un vencimiento o eliminarla. Quitar hechas y Borrar todo eliminan líneas de una vez tras una segunda pulsación. Las teclas se cambian en Ajustes → Atajos.
- **Tarjeta del chat** al final de cada conversación: muestra la primera línea y el progreso de las tareas. Púlsala para desplegarla.
- **Nota de sesión** en la barra lateral: reúne la nota de cada espacio de trabajo en una pantalla, como tarjetas por sesión o como una lista de líneas. Un solo cuadro de búsqueda lo filtra todo: escribe palabras o filtros como `is:todo`, `due:today`, `due:week`, `project:api`, `is:closed`, con `-` para excluir; mientras escribes sugiere filtros. Los filtros aparecen como chips que puedes quitar o añadir desde + Filtro. Ordena por vencimiento, más recientes, pendientes, avance o nombre de sesión, y agrupa por sesión, proyecto, día de vencimiento o tipo. Hoy, Vencidas, Esta semana y Todas son vistas listas, y Guardar vista actual guarda las tuyas; al lado están los proyectos y las sesiones abiertas o cerradas con su número. Las coincidencias se resaltan, cada línea abre su sesión y en la lista de líneas funcionan ↑↓, Space, E, Enter y /. Las notas de espacios cerrados se quedan hasta que las eliminas.
- Cada fila de espacio de trabajo en la barra lateral muestra cuántas tareas quedan.

## Vencimientos y recordatorios

Una tarea puede tener un vencimiento con opciones rápidas (en 30 minutos, en una hora, esta tarde, mañana a las 9:00) o una hora escrita como 16:30. La línea de vencimiento se vuelve ámbar ese día y roja cuando pasa. La campana activa un recordatorio: a esa hora, Paseo envía una notificación que abre la sesión. Los recordatorios los envía el daemon mientras está en marcha; un vencimiento que pasa con el daemon detenido no se notifica después. Puedes silenciarlos en Ajustes → Notificaciones.

## Ajustes

Ajustes → Plugins → Nota de sesión define cuánto se animan líneas, casillas y contadores: Desactivada, Suave, Normal o Viva. Con Reducir movimiento activado en el sistema, nada se mueve.

## Datos

Las notas, las vistas guardadas, los filtros del resumen y el ajuste de animación se guardan como JSON sin cifrar en los ajustes de host del plugin en el daemon y se sincronizan con todas las apps conectadas. El plugin no envía nada a agentes ni a servicios externos; el texto solo va al mensaje cuando pulsas su flecha. La interfaz está en inglés, coreano, japonés, chino simplificado y tradicional, español, portugués de Brasil, alemán y francés.

Requiere Paseo 0.21.3 o posterior.
