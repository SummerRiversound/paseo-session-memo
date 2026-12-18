Nota de sesión guarda notas para cada espacio de trabajo: lo que hay que recordar, o hacer más tarde, en esa sesión. Cada línea es una nota o una tarea, y las líneas admiten Markdown en línea: negrita, cursiva, código y enlaces.

## Dónde aparece

- **Pastilla Nota** sobre el campo de mensaje, o ⌘⇧M en una sesión (Ctrl+Shift+M en Windows y Linux): abre la nota de la sesión sobre el chat a tamaño completo, incluso vacía, con el cursor en la línea para añadir; las mismas teclas la cierran. Escribe una línea y pulsa Enter. Tab, o empezar la línea con `[ ] `, la convierte en tarea. Al pasar el puntero por una línea puedes editarla, convertirla en nota o tarea, ponerla en el mensaje, darle un vencimiento o eliminarla. Quitar hechas y Borrar todo eliminan líneas de una vez tras una segunda pulsación. Las teclas se cambian en Ajustes → Atajos.
- **Tarjeta del chat** al final de cada conversación: muestra la primera línea y el progreso de las tareas. Púlsala para desplegarla.
- **Nota de sesión** en la barra lateral: muestra la nota de cada espacio de trabajo como tarjetas, con búsqueda y filtros para sesiones con tareas pendientes y sesiones cerradas. Cada tarjeta abre su sesión. Las notas de espacios cerrados se quedan hasta que las eliminas.
- Cada fila de espacio de trabajo en la barra lateral muestra cuántas tareas quedan.

## Vencimientos y recordatorios

Una tarea puede tener un vencimiento con opciones rápidas (en 30 minutos, en una hora, esta tarde, mañana a las 9:00) o una hora escrita como 16:30. La línea de vencimiento se vuelve ámbar ese día y roja cuando pasa. La campana activa un recordatorio: a esa hora, Paseo envía una notificación que abre la sesión. Los recordatorios los envía el daemon mientras está en marcha; un vencimiento que pasa con el daemon detenido no se notifica después. Puedes silenciarlos en Ajustes → Notificaciones.

## Ajustes

Ajustes → Plugins → Nota de sesión define cuánto se animan líneas, casillas y contadores: Desactivada, Suave, Normal o Viva. Con Reducir movimiento activado en el sistema, nada se mueve.

## Datos

Las notas y el ajuste de animación se guardan como JSON sin cifrar en los ajustes de host del plugin en el daemon y se sincronizan con todas las apps conectadas. El plugin no envía nada a agentes ni a servicios externos; el texto solo va al mensaje cuando pulsas su flecha. La interfaz está en inglés, coreano, japonés, chino simplificado y tradicional, español, portugués de Brasil, alemán y francés.

Requiere Paseo 0.21.3 o posterior.
