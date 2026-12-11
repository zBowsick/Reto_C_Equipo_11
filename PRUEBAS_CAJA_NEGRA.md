# Pruebas manuales de caja negra

## Alcance y método

Ejecución manual realizada el 11 de diciembre de 2026 sobre la aplicación local. Se validaron pantallas y respuestas HTTP observables, sin incorporar ni ejecutar una suite automatizada de pruebas.

Entorno:

- Frontend: `http://localhost:5173`
- API: `http://localhost:8000`
- Base de datos local: PostgreSQL `conecta_db`
- Los casos de registro y gestión administrativa usaron cuentas temporales ficticias. Se eliminaron al terminar, junto con sus registros de auditoría de prueba.

## Casos ejecutados

| ID | Caso | Resultado esperado | Resultado observado |
|---|---|---|---|
| CB-01 | Abrir la aplicación y consultar `/health`. | Frontend y API disponibles. | **Aprobado.** Frontend HTTP 200 y API HTTP 200. |
| CB-02 | Intentar enviar el formulario de registro vacío. | No registrar la cuenta y señalar el primer campo obligatorio. | **Aprobado.** El navegador enfocó el documento requerido y no envió el formulario. |
| CB-03 | Usar los controles para mostrar/ocultar contraseñas en registro, login y creación administrativa. | Cambia entre contraseña oculta y visible; cambia también la etiqueta accesible del botón. | **Aprobado.** Los controles cambiaron a “Ocultar contraseña” y “Ocultar confirmación”. |
| CB-04 | Registrar una cuenta aprendiz temporal con los campos completos y luego iniciar sesión. | Registro HTTP 201 con rol aprendiz; login HTTP 200. | **Aprobado.** Ambos flujos respondieron correctamente. La cuenta temporal se eliminó al terminar. |
| CB-05 | Consultar y modificar el perfil de la cuenta temporal (tipo/número de documento y edad). | GET y PATCH devuelven HTTP 200; el perfil actualizado refleja los cambios. | **Aprobado.** La API devolvió los datos actualizados. La cuenta temporal se eliminó al terminar. |
| CB-06 | Iniciar sesión con credenciales ficticias incorrectas. | Rechazo HTTP 401 y mensaje comprensible, sin iniciar sesión. | **Aprobado.** La interfaz mostró “Correo o contraseña incorrectos. Verifique sus credenciales.” |
| CB-07 | Enviar una solicitud de registro vacía. | Validación de datos HTTP 422; no crear cuenta. | **Aprobado.** API HTTP 422. |
| CB-08 | Consultar perfil propio y administración de usuarios sin token. | Rechazo HTTP 401. | **Aprobado.** Ambos endpoints respondieron HTTP 401. |
| CB-09 | Crear una cuenta administrativa temporal; cambiar su rol y desactivarla desde Gestión de usuarios. | Guardar cambios, mostrar el nuevo rol/estado y bloquear el login de la cuenta inactiva. | **Aprobado.** La interfaz mostró el rol coordinador y estado inactivo; el login respondió HTTP 403. La cuenta y sus eventos de auditoría de prueba se eliminaron. |
| CB-10 | Abrir la edición de una cuenta existente desde Gestión de usuarios. | Mostrar campos personales, rol y estado. | **Aprobado visualmente.** Se comprobó el formulario, sin guardar cambios sobre cuentas existentes. |
| CB-11 | Consultar especialistas disponibles para solicitar una cita. | Responder HTTP 200 con especialistas y horarios disponibles, o lista vacía si no hay agenda publicada. | **Bloqueado para reserva.** La API respondió HTTP 200 con lista vacía: actualmente no hay especialistas activos ni horarios futuros. No se envió ninguna cita. |
| CB-12 | Buscar una cuenta de aprendiz por nombre en el apartado Aprendices. | Mostrar la cuenta coincidente sin confundirla con una ficha institucional. | **Aprobado tras el ajuste.** La búsqueda por nombre mostró la cuenta coincidente en “Cuentas de aprendices”. |
| CB-13 | Buscar un nombre que no existe. | Mostrar el mensaje de que no hubo coincidencias. | **Aprobado.** Se mostró “No se encontraron aprendices con ese criterio.” |

## Hallazgo de búsqueda

La pantalla consultaba únicamente la tabla de fichas institucionales `aprendiz`, que no tenía registros, mientras las cuentas registradas estaban en `usuario`. Se agregó una consulta autenticada para cuentas con rol `APRENDIZ`; ahora la pantalla presenta ambas fuentes en bloques separados y la búsqueda de cuentas acepta nombre, documento o correo.

## Pendiente por disponibilidad

Para completar la prueba integral de citas:

1. Crear o activar una cuenta con rol de profesional psicosocial.
2. Iniciar sesión como profesional y publicar un horario futuro.
3. Iniciar sesión como aprendiz, elegir profesional, fecha y horario, e ingresar un motivo válido.
4. Verificar que la solicitud quede pendiente y que el horario deje de aparecer como libre.
5. Iniciar sesión como profesional y confirmar o rechazar la solicitud; verificar el estado desde el portal aprendiz.
6. Retirar los horarios y cuentas temporales usados para la prueba.

Para el historial clínico de citas, completar además estas comprobaciones manuales:

1. Confirmar una solicitud con la cuenta del profesional asignado y abrir **Historial y apuntes**.
2. Guardar un apunte de al menos 10 caracteres y verificar que aparece en la cita correcta tras recargar.
3. Confirmar otra cita del mismo paciente y verificar que ambas aparecen en orden cronológico.
4. Intentar consultar o agregar apuntes desde otro profesional, desde una cuenta aprendiz y desde una cita no confirmada; el acceso debe ser rechazado.

La edición visual del perfil propio debe repetirse con una sesión de aprendiz en el navegador; en esta ejecución se validó el GET/PATCH de perfil por API, pero no se guardaron cambios en perfiles reales.
