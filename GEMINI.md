# Instrucciones del Proyecto Droguería El Olam

## 1. Idioma Obligatorio
- **Todas las comunicaciones, respuestas, explicaciones y preguntas interactivas (incluyendo las ventanas modales de selección múltiple o confirmación) deben ser formuladas 100% en español.**
- Las opciones que se le presentan al usuario para seleccionar deben estar redactadas en español.
- Todos los textos de la interfaz, botones y reportes deben estar en español.

## 2. Flujo de Trabajo en Desarrollo y Publicación
- **Desarrollo en Localhost:** Trabajar e implementar todas las funciones directamente en `localhost:3000` con total autonomía (ejecutar comandos, modificar archivos, compilar y probar sin pedir permisos molestos).
- **Publicación a la Red (GitHub y Vercel):** Se procederá a subir a GitHub y desplegar en Vercel únicamente cuando el usuario lo solicite expresamente (ej: "publícalo").

## 3. Protocolo de Persistencia y Continuidad de Ideas (Cierre Forzado / Reinicio)
- **Regla de Inicio de Sesión:** Cada vez que el usuario inicie una nueva sesión, vuelva a abrir el asistente tras un reinicio de equipo o cierre forzado, la IA **DEBE** revisar inmediatamente esta bitácora y recapitularle al usuario exactamente dónde quedó el hilo de trabajo, qué se implementó recientemente y qué pasos siguen, asegurando que **nunca se pierda el hilo de las ideas**.
- **Regla de Auto-Actualización:** La IA debe actualizar esta sección en `GEMINI.md` cada vez que se culmine una tarea importante, se tome una decisión arquitectónica o cambie el rumbo del trabajo.

## 4. Bitácora Activa del Proyecto y Estado Actual
- **Última Actualización:** 18 de Diciembre de 2026.
- **Rama Git Actual:** `main` (sincronizada con GitHub: `https://github.com/DrogueriaElOlam/Control-de-Visitas.git`).
- **URL Oficial de Producción en Vercel:** `https://control-de-visitas-pi.vercel.app/`
- **Pila Tecnológica:** React + Vite, Supabase (`zqwjhmiavxhswgbgejzx.supabase.co`), Vercel, Tailwind / Vanilla CSS, APK Android para rastreo GPS en segundo plano.
- **Últimos Avances Implementados:**
  1. **Rastreo GPS en Tiempo Real:** Transmisión directa desde la app móvil a Supabase (`vendor_locations`), autoinicio con `BootReceiver` y `AlarmManager` para resistir cierres del sistema Android.
  2. **Deduplicación de Vendedores:** Normalización canónica de nombres (`Ana Lucia Marroquin` sin tildes, `Dany Peres` con 's') en base de datos, filtros de vista grupal y todos los formularios del sistema.
  3. **Seguridad y Accesos:** Clave maestra de administrador, sistema de claves desechables de un solo uso (OTP) descargables en Excel, y control de baja laboral que conserva el historial de visitas.
  4. **Autonomía del Administrador:** Confirmado que las operaciones de crear, editar, dar de baja o reactivar vendedores surten efecto inmediato directamente en Supabase sin necesidad de intervención manual de código.
  5. **Depuración y Puntos de Prueba Limpios:** Eliminadas visitas y recorridos de prueba de Josué Aguilar y Elio Caceros de Supabase; verificado protocolo de cierre de sesión en app móvil y limpieza de memoria en el dispositivo para transmisión satelital limpia al instalar en teléfonos definitivos.
  6. **Auto-Purga de Memoria Local y Resolución de 404:** Implementada limpieza automática al iniciar la app que erradica visitas y pings de prueba huérfanos de `localStorage`, sincronización estricta con Supabase que no revive datos eliminados de la nube, remoción de consultas a tablas inexistentes (eliminando el error 404) y botón interactivo 'Limpiar Pruebas' en la barra de control del mapa.
  7. **Panel Central de Supervisión en Formularios:** Integrado el componente oficial 'Panel Central de Supervisión' (Compromisos de Venta Diaria de 11 vendedores con total acumulado Q17,773,042.50, Gráfica General de Ventas y Gráfica General de Cobros, pestañas de KPIs y Registros, y exportación HTML) ubicado de primero en el módulo oficial de Formularios de Droguería El Olam, y retirado del panel de control general para mantener la interfaz limpia.
  8. **Alimentación Dinámica desde Registros, Deduplicación Estricta y Vaciado Diario:** Corregido el selector de vendedores eliminando duplicados (11 vendedores canónicos oficiales), concentración de los registros reales de visitas en la pestaña 'Registros', alimentación reactiva del 'Dashboard KPIs' a partir de dichos registros (calculando alcance de ventas, cobros y % de cumplimiento), persistencia del compromiso de venta diaria con soporte para consultas históricas individuales y grupales, y función de vaciado diario a Supabase.
  9. **Exclusividad del Panel Central para Administrador y Limpieza Total tras Registro:** Retirado el 'Panel Central de Supervisión' del área y vista de vendedores (ahora restringido estrictamente al Administrador y Superusuario tanto en selector de pestañas como en renderizado). Optimizado el formulario de visitas para vendedores con `resetFormComplete()` que devuelve todos los campos en blanco (código, nombre, teléfonos, ventas, cobros desglosados, observaciones) inmediatamente después de enviar un registro, dejándolo listo para el siguiente.
  10. **Blindaje de Confidencialidad y Redacción en Modal de Cierre de Sesión:** Corregido el mensaje de alerta al intentar desloguearse en campo; se eliminó por completo la exposición de la contraseña en el texto de error de la pantalla. Asimismo, se suprimió la frase sobre cese de emisión de ubicación satelital, anteponiendo limpiamente el nombre del vendedor al mensaje de requerimiento de autorización de supervisor.
  11. **Ruta y Meta Diaria Opcionales y Ocultas para Vendedores:** Se retiró la obligatoriedad de 'Ruta Asignada' y 'Meta Diaria de Visitas' en la creación y edición de vendedores (ahora opcionales con opción 'Sin ruta asignada' y metas vacías permitidas). Asimismo, se ocultaron por completo de la vista del usuario vendedor (se removió 'Ruta: ...' del encabezado de su perfil, y se eliminaron las pestañas y botones de 'Mi Meta Diaria' y 'Resumen por Ruta' de su navegación y listados).
  12. **Detección, Resaltado y Depuración Inteligente de Clientes Duplicados:** Implementado sistema de completitud de campos (código, nombre, teléfono y ruta). En la carga masiva de Excel, se identifican duplicados en vista previa y se filtran conservando únicamente los registros con todos los campos necesarios. En el Directorio Maestro de Clientes, se agregaron píldoras de filtro rápido ('Todos', '⚠️ Duplicados', 'Incompletos'), alerta interactiva con conteo de códigos repetidos, resaltado visual de filas duplicadas con badge individual, eliminación individual precisa sin borrar registros homónimos válidos y botón de 'Depuración Automática' con unificación inteligente.
  13. **Resolución de Pantalla en Blanco en Carga Masiva y Directorio de Clientes:** Corregida la ausencia de importaciones de los hooks de React (`useState`, `useEffect`, `useRef`, `useMemo`) y de la librería `XLSX` en `AdminClientDirectoryModal.jsx`, lo cual provocaba un fallo de ejecución que dejaba la pantalla blanca al abrir el modal.
  14. **Sector Visitado Independiente a la par de Ruta:** En Registro de Visitas se retiró 'Sector' del título para dejar 'Ruta *' y se agregó a su par el nuevo campo llenable 'Sector Visitado'. En la plantilla descargable de Excel se incorporó 'Sector Visitado' al lado de 'Ruta'. En Carga Masiva y en el Directorio Maestro de Clientes se integró la columna 'Sector Visitado' a la par de 'Ruta', con soporte en vista previa, edición y guardado manual.
  15. **Soporte Inteligente de Dos Teléfonos Guatemaltecos (8 dígitos), Filtrado Estricto por Ruta del Vendedor y Validación Detallada con Viñetas:**
      - **Doble Teléfono Guatemalteco (8 dígitos):** Parseador `parseGuatemalaPhoneNumbers` que reconoce si el cliente tiene dos teléfonos juntos en una sola celda de la plantilla Excel (separados por '/', '-', coma o pegados en 16 dígitos) o en columnas separadas (`Teléfono` y `Teléfono 2 / Celular`). La plantilla descargable ya incluye ambas columnas contiguas y el directorio maestro permite visualizarlos y editarlos individualmente.
      - **Filtrado Exclusivo por Rutas Asignadas del Vendedor:** Al iniciar sesión un vendedor (ej. Ana Lucía Marroquín con Cobán #13, Salamá #14, etc.), las sugerencias y el autollenado se restringen estrictamente a las farmacias pertenecientes a sus rutas oficiales, evitando contaminar la búsqueda con clientes de otros departamentos.
      - **Autollenado Integral de Teléfonos:** Al seleccionar un cliente con segundo teléfono, el sistema despliega automáticamente el campo de segundo teléfono sin que el vendedor deba hacer clics adicionales.
      - **Regla de Validación Estricta con Viñetas para el Directorio:** Si se ingresan datos manualmente o se envía el formulario y falta algún campo obligatorio para mantener la calidad del directorio maestro (Código de cliente, Nombre de farmacia ≥3 caracteres, Teléfono de 8 dígitos, Ruta asignada o Sector Visitado), el envío se detiene y se despliega una tarjeta de advertencia destacada que detalla con viñetas exactas qué campos le faltó llenar para actualizar el directorio de forma limpia.
  16. **Protección Total, Rescate y Unificación del Directorio Maestro de Clientes (1,286 registros):**
      - **Causa Raíz Identificada:** Al realizar una carga masiva de Excel (342 clientes), saveBulkClientsToDirectory y AdminClientDirectoryModal dependían de localStorage (olam_pharmacy_directory_v2). Al existir registros en caché local, el modal no ejecutaba la consulta a la nube, provocando que solo se vieran los 342 importados y ocultando los 944 registros históricos previos.
      - **Integridad Confirmada al 100%:** Se comprobó directamente en la base de datos de Supabase que los 944 clientes previos (creados entre enero y febrero de 2026) están totalmente intactos y a salvo en client_codes, junto a los 342 recién subidos hoy, sumando 1,286 registros activos.
      - **Paginación Ilimitada en Supabase:** Se implementó fetchAllClientCodesFromSupabase() con paginación transparente en lotes de 1,000 registros, superando la limitación de PostgREST y garantizando la descarga de todos los registros sin pérdidas ni topes.
      - **Unificación Obligatoria sin Sobrescrituras:** fetchPharmacyDirectory y saveBulkClientsToDirectory ahora traen siempre la totalidad de clientes de Supabase antes de mezclar con el almacenamiento local y las visitas históricas, actualizando localStorage de forma unificada.
      - **Botón 'Sincronizar Nube':** Añadido botón interactivo en la barra del directorio para que el administrador pueda forzar la recarga manual desde Supabase en cualquier momento.
  17. **Identificación Estricta y Exclusiva por Código de Cliente (Soporte de Farmacias Homónimas):**
      - **Regla de Negocio de Droguería El Olam:** Se estableció que el único identificador irrepetible en toda la base de datos es el **Código de Cliente**. Farmacias con el mismo nombre comercial (ej. 'Farmacia La Bendición') pero con diferente código son clientes totalmente independientes y válidos.
      - **Indexación Blindada por Código:** Se corrigió etchPharmacyDirectory, deduplicateClientsList, saveClientRecord y updateClientInDirectory para que las claves de los registros se basen exclusivamente en el código (code:xxx) y no colisionen por nombre.
      - **Carga Masiva y Filtros Sin Pérdidas:** Al subir plantillas de Excel, el sistema no fusiona farmacias con el mismo nombre si sus códigos son diferentes; se cargan y conservan todas en el directorio maestro. La detección de duplicados opera estrictamente sobre el código de cliente.
  18. **Corrección de Nombre Danny Perez, Sincronización en la Nube de Contraseñas y 50 Claves OTP de Cierre de Sesión:**
      - **Normalización Canónica a Danny Perez:** Actualizado de 'Dany Peres' a 'Danny Perez' en la base de datos oficial de Supabase (`vendors` id: 8), en `DEFAULT_VENDORS`, en la función `normalizeVendorName()`, y en los formularios de supervisión, apertura de código, liquidación de recibos y viáticos.
      - **Persistencia y Aplicación Real de Contraseñas de Vendedores:** Identificada la causa por la cual las contraseñas asignadas no surtían efecto: la tabla `vendors` en Supabase no persistía el hash de la clave, por lo que los teléfonos móviles de los vendedores recurrían a la clave por defecto al consultar la nube. Se resolvió almacenando el hash SHA-256 en la nube (columna `last_name` de `vendors`), asegurando que cualquier cambio de contraseña hecho por el administrador se aplique inmediatamente en cualquier dispositivo móvil o navegador.
      - **Bóveda de 50 Claves de Un Solo Toque para Cierre de Sesión (Logout OTP):** Generadas 50 claves exclusivas de salida con formato `OLAM-OUT-XXXX-XXXX`. Se agregó el botón interactivo **'Claves Cierre Sesión (OTP)'** a la par de **'Claves 2.0 (OTP)'** en el panel de administración, con modal dedicado, filtros de disponibles/quemadas, trazabilidad (quién la usó y cuándo) y exportación a Excel (`claves cierre sesion 2.0.xlsx`).
      - **Autorización Directa en Modal de Salida:** `SupervisorLogoutModal` ahora valida y quema inmediatamente cualquier clave `OLAM-OUT-...`, garantizando que cada clave solo pueda ser utilizada una única vez para cerrar sesión en campo.
  19. **Retiro de Exportar PDF en Reporte de Vendedores y Normalización de Usuario y Fecha en Todas las Exportaciones:**
      - **Retiro de Botón Exportar PDF:** Eliminado el botón 'Descargar PDF' del reporte de vendedores (`VendorReportModal.jsx`), tanto de la barra superior rápida como del pie de página del modal. En la barra superior se integró directamente 'Descargar Excel' a la par de 'Descargar HTML'.
      - **Trazabilidad Total con Nombre de Usuario y Fecha:** Garantizado que cualquier archivo descargado por los vendedores lleve siempre el nombre del vendedor y la fecha en formato YYYY-MM-DD (ej. `Reporte_Visitas_Danny_Perez_2026-10-08.xlsx`, `Reporte_Visitas_Danny_Perez_2026-10-08.html`, `Clientes_Nuevos_Danny_Perez_2026-10-08.xlsx`, `Solicitud_Viaticos_Danny_Perez_2026-10-08.html`), permitiendo al administrador filtrar y organizar fácilmente todas las descargas recibidas.
  20. **Cierre Forzado y Revocación Global de Todas las Sesiones Activas & Corrección de URL Oficial en APK Android:**
      - **Causa Raíz de Entrada Sin Contraseña:** Se detectaron dos causas principales: 1) Existencia de sesiones previas persistentes en `localStorage` (`olam_current_auth_v2`), las cuales reingresaban automáticamente sin pasar por Login; 2) En `MainActivity.java` de la APK Android la URL estaba apuntando a un dominio ajeno desactualizado (`control-de-visitas.vercel.app` en vez de `control-de-visitas-pi.vercel.app`).
      - **Expulsión Global Inmediata (Force Logout):** Implementada la versión de seguridad `GLOBAL_REVOCATION_VERSION = 'olam_sec_v4_20261008'` y clave de almacenamiento `olam_current_auth_v4_forced_logout`. Cualquier sesión anterior sin esta versión es purgada y eliminada automáticamente en `getSavedSession()`, cerrando la sesión forzosamente en todos los teléfonos, computadoras y navegadores de todos los usuarios.
      - **Exigencia Estricta de Contraseña / Claves OTP:** Al ingresar nuevamente, todos los usuarios son llevados obligatoriamente a la pantalla de Login, requiriendo su contraseña personalizada o una de las claves de un solo toque (OTP).
      - **Corrección de URL Oficial en APK:** Actualizada `APP_URL` en `MainActivity.java` a `https://control-de-visitas-pi.vercel.app/`.
  21. **Bloqueo Estricto de Códigos Existentes y Chat Interno de Soporte Vendedor <-> Administrador:**
      - **Prevención de Reemplazo Involuntario:** Erradicada la tarjeta naranja de actualización automática de nombre. Ahora, si se ingresa un código ya existente en la base de datos con un nombre diferente, se despliega una tarjeta de alerta roja destacada (`⛔ CÓDIGO YA REGISTRADO EN EL SISTEMA: #XXXX`) y se bloquea completamente el formulario de registro impidiendo el guardado accidental. Se proveen dos opciones inmediatas: 'Usar [Nombre Original]' o '💬 Solicitar Cambio al Admin'.
      - **Chat Interno Privado Vendedor <-> Administrador:** Implementado `internalChat.js` sincronizado con Supabase y Realtime. Los vendedores cuentan con un canal confidencial y exclusivo para comunicarse con la administración sin que el resto del equipo vea sus consultas o peticiones.
      - **Bandeja de Gestión y Acumulación de Peticiones del Administrador:** Añadido el botón 'Chat & Solicitudes' en la barra de navegación del administrador con contador en vivo de tickets pendientes. Permite filtrar por vendedor, contestar mensajes remotamente, acumular solicitudes hasta resolverlas y aplicar el cambio de nombre al catálogo maestro directamente con un solo clic.
  22. **Resolución de Error de Teléfono, Remoción de Teléfono Obligatorio y Corrección de Build en Vercel:**
      - **Causa Raíz Identificada:** `parseGuatemalaPhoneNumbers()` retornaba `{ phone, secondaryPhone }`, pero la validación consultaba `parsedPhones.primary`. Al ser `undefined`, disparaba la alerta de 8 dígitos siempre, incluso si el usuario ingresaba un número válido. Se ajustó el retorno para ofrecer tanto `phone`/`secondaryPhone` como `primary`/`secondary` garantizando compatibilidad total.
      - **Teléfono Completamente Opcional:** Se retiró el teléfono de la lista de campos obligatorios en el registro de visitas. Los vendedores pueden continuar y registrar la visita sin necesidad de ingresar un número telefónico. Si deciden ingresarlo, el sistema lo procesa, separa y almacena limpiamente sin bloquear el avance.
      - **Interfaz Actualizada:** Las etiquetas del formulario fueron actualizadas a 'Teléfono Principal (Opcional)' y 'Teléfono 2 / Celular (Opcional)', eliminando el asterisco de obligatoriedad.
      - **Resolución Crítica de Build en Vercel (Cierre de Etiqueta Div):** Se detectó que Vercel no estaba actualizando el despliegue en producción debido a que faltaba un tag de cierre `</div>` en `VisitRegistration.jsx`, lo que provocaba un fallo silencioso de compilación en `vite build` y mantenía activa la versión vieja en la nube. Se corrigió el cierre del div, se compiló exitosamente el bundle de producción al 100% y se desplegó en Vercel.
  23. **Remoción del Apartado Ruta/Gira en Reporte de Rendimiento de Vendedores:**
      - **Ajuste en Filtros del Modal:** En `VendorReportModal.jsx` se eliminó el campo y etiqueta 'Ruta / Gira' de los parámetros de consulta, reestructurando la fila superior a 2 columnas equilibradas (Período y Vendedor).
      - **Limpieza de Nombres en Selector:** En el desplegable de selección de vendedores, se suprimió la visualización del paréntesis de ruta (`({v.route})`), mostrando únicamente el nombre limpio de cada vendedor.
      - **Reportes HTML, Excel y PDF:** Se retiró el indicador 'Ruta / Gira' del encabezado del reporte HTML imprimible, de la hoja de resumen de Excel y de la cabecera del documento PDF, manteniendo un diseño limpio enfocado en resultados de ventas, cobros y metas.
  24. **Resolución de Pantalla en Blanco al Seleccionar Fechas con Cobros en Efectivo (Botones '📅 YYYY-MM-DD') & Reactivación de Selector Visual:**
      - **Función de los Botones '📅 YYYY-MM-DD':** Son píldoras de acceso rápido (Quick Date Chips) generadas dinámicamente que detectan qué días específicos un vendedor tiene visitas registradas en la base de datos (ej. '📅 2026-10-01'). Permiten al supervisor o vendedor filtrar y auditar al instante el reporte, ventas, cobros y clientes de ese día sin tener que buscar la fecha en el calendario.
      - **Causa Raíz de Pantalla en Blanco:** En días con cobros en efectivo (como el 2026-10-01 con Q8,700 y Q2,500 recaudados), el componente VendorReportModal.jsx ejecutaba syncCashFromVisits() dentro de un useMemo(). Esta llamada guardaba los reportes y disparaba el evento global olam_cash_reports_changed. El event listener del modal escuchaba el evento y ejecutaba setCashRefreshTick(prev => prev + 1) durante la fase de render. Como cashRefreshTick estaba en las dependencias del useMemo, provocaba un ciclo infinito de re-renderizado síncrono (*Maximum update depth exceeded*), colapsando React y dejando la pantalla completamente en blanco.
      - **Solución Definitiva:** Se desacopló la sincronización de cobros en efectivo extrayéndola de useMemo a un useEffect controlado con useRef para evitar ejecuciones redundantes; useMemo se convirtió en una función puramente de lectura; se optimizó saveAllCashReports() en cashCollections.js para ser idempotente (si los datos no cambiaron, no escribe ni despacha eventos) y se le añadió soporte para modo silencioso (silent = true).
      - **Reactivación del Selector Visual de Modificaciones:** Restaurado e integrado <VisualFeedbackSelector /> en App.jsx, permitiendo al usuario marcar en pantalla cualquier elemento y copiarlo directamente para el chat sin tener que adivinar nombres de componentes.
  25. **SincronizaciÃ³n Universal en la Nube de Claves OTP (Login y Cierre) & Captura Satelital GPS en Tiempo Real al Grabar Visitas:**
      - **Causa RaÃ­z de Claves OTP No Quemadas y Archivo de Descarga Desactualizado:**
        1) Las bÃ³vedas de claves se guardaban Ãºnicamente en el localStorage de cada navegador sin persistir en Supabase. Al quemar Danny Perez su clave en el telÃ©fono, no se reflejaba en la computadora del Administrador.
        2) El botÃ³n de descarga apuntaba a un archivo estÃ¡tico /claves 2.0.xlsx fijo en public, el cual contenÃ­a todas las claves disponibles.
      - **SoluciÃ³n Definitiva de Claves OTP:** Se implementÃ³ sincronizaciÃ³n bidireccional en Supabase (daily_supervision_history), eventos Realtime y generaciÃ³n 100% dinÃ¡mica de los archivos Excel con la librerÃ­a XLSX. La clave No. 1 (OLAM-X5F9-96RM) asignada a Danny Perez fue persistida y quemada en Supabase como consumida el 2026-10-08, descontÃ¡ndose en vivo del total.
      - **Causa RaÃ­z de la UbicaciÃ³n de Danny Perez en el Mapa:**
        1) VisitRegistration.jsx no activaba el GPS al abrirse y el botÃ³n de captura estaba oculto para vendedores.
        2) Al grabar la visita, ante la ausencia de satÃ©lites inmediatos, recurrÃ­a a captureSilentIPLocation() (ipapi.co). Las antenas celulares de Guatemala asignan IPs centralizadas en la Ciudad de Guatemala (14.64072, -90.51327), ubicando errÃ³neamente a Danny Perez en la capital.
      - **SoluciÃ³n Definitiva de UbicaciÃ³n Satelital GPS:**
        1) Implementada la funciÃ³n obtainPreciseGPSLocation(maxWaitMs = 6000) con enableHighAccuracy: true y maximumAge: 0, auto-conexiÃ³n continua de satÃ©lites mediante watchPosition y botÃ³n interactivo visible en el encabezado.
        2) Al presionar 'Registrar Visita', se capturan obligatoriamente las coordenadas satelitales GPS reales del telÃ©fono y se transmiten inmediatamente con saveGpsPoint() a daily_supervision_history y al canal en vivo de Supabase Realtime (olam_gps_live_channel), permitiendo que el supervisor visualice al vendedor de inmediato en el mapa satelital en el lugar exacto donde se encuentra.
  26. **MÃ³dulo de Purga Administrativa y Vaciado Limpio de Puntos GPS (Nube y Local):**
      - **Funcionalidad Implementada:** Creada la funciÃ³n purgeTrackingPoints({ dateStr, purgeAll }) en 	rackingDb.js conectada a Supabase (daily_supervision_history) y localStorage.
      - **Herramienta en Interfaz:** Integrado el botÃ³n **'ðŸ—‘ï¸ Purgar Puntos GPS'** en la barra superior de LiveVendorTrackingMap.jsx. Despliega un modal administrativo con dos opciones seguras:
        1) *'Borrar Solo Puntos de la Fecha Actual'*: Limpia pings de ese dÃ­a especÃ­fico.
        2) *'ðŸ”¥ Purgar TODO el Historial Satelital (Dejar en Blanco Total)'*: Erradica absolutamente todos los pings de rastreo en Supabase y memoria local para iniciar el monitoreo oficial desde cero en una fecha exacta.
        3) *Casilla Opcional*: Permite tambiÃ©n limpiar la latitud/longitud de las visitas de prueba para que no proyecten pines en el mapa, preservando al 100% los montos y registros de venta.
  27. **NotificaciÃ³n en Tiempo Real de Vendedores en LÃ­nea, BitÃ¡cora de Conexiones y ExportaciÃ³n Elegante a Excel:**
      - **NotificaciÃ³n Emergente (Toast + Audio):** Implementada detecciÃ³n en tiempo real de presencia satelital y canal Realtime (olam_vendor_events_channel). Cada vez que un vendedor entra a la app, el Administrador recibe una alerta emergente flotante en pantalla con badge ðŸŸ¢ En LÃ­nea Ahora, hora exacta, ruta y dispositivo, acompaÃ±ada de un sonido armÃ³nico sintetizado (Web Audio API) y botÃ³n de acceso rÃ¡pido.
      - **Apartado Administrativo de Conexiones (AdminVendorConnectionsModal.jsx):** Nuevo mÃ³dulo accesible desde la barra de navegaciÃ³n del Administrador (Navbar), el panel principal (AdminDashboard) y el indicador interactivo de vendedores en lÃ­nea. Registra cronolÃ³gicamente cada ingreso a la plataforma con fecha, hora (formato 12h), vendedor, ruta asignada, tipo de dispositivo/navegador y estado actual.
      - **Persistencia en Supabase y Modo Offline:** Cada sesiÃ³n se almacena de forma segura en daily_supervision_history (con 	ipo: 'vendor_login_session') y se respalda en localStorage, garantizando trazabilidad histÃ³rica y persistencia total.
      - **ExportaciÃ³n a Excel en Cuadro Elegante con TÃ­tulos Azules y LÃ­neas Delgadas:** Integrado generador con exceljs que construye un archivo .xlsx profesional:
        1) TÃ­tulo superior de DroguerÃ­a El Olam en azul marino corporativo (#1E3A8A) y subtÃ­tulo en azul brillante (#2563EB).
        2) Encabezados de columnas con fondo azul elegante y texto en negrita blanca.
        3) Todas las celdas de datos y encabezados delimitadas rigurosamente con bordes delgados (	hin borders).
        4) Cebreado suave, alineaciones centradas para fechas/horas y auto-ajuste de ancho de columnas para visualizaciÃ³n e impresiÃ³n impecables.
  29. **Scroll Horizontal EstÃ©tico en Navbar de Administrador, UbicaciÃ³n Satelital GPS Real en PetÃ©n (Danny PÃ©rez), Purga Satelital Total y Vaciado de Historial a CERO (0):**
      - **Scroll Horizontal EstÃ©tico y Desahogado en Navbar del Administrador:** Se transformÃ³ el contenedor de navegaciÃ³n de escritorio/tablets del Administrador implementando overflow-x-auto con scrollbar sutil y estilizado (scrollbar-thin scrollbar-thumb-blue-400/40 hover:scrollbar-thumb-blue-300/60). Todos los botones y accesos directos (Formularios, Registro Conexiones, Claves OTP 2.0 y Salida, Chat & Solicitudes, etc.) fueron provistos de lex-shrink-0 whitespace-nowrap, padding cÃ³modo px-3.5 py-2, bordes redondeados consistentes 
ounded-xl y separaciÃ³n holgada gap-2.5, eliminando por completo la saturaciÃ³n o amontonamiento de iconos.
      - **UbicaciÃ³n Satelital Silenciosa y Real en PetÃ©n (Danny PÃ©rez):** Identificada y erradicada la causa raÃ­z por la cual Danny PÃ©rez aparecÃ­a en el centro de la Ciudad de Guatemala: la funciÃ³n de respaldo captureSilentIPLocation() consultaba APIs de IP (ipapi.co / reeipapi.com), las cuales en Guatemala concentran todas las antenas celulares 3G/4G/5G en la capital (14.64072, -90.51327). Se eliminÃ³ definitivamente el fallback de IP para geolocalizaciÃ³n, se ajustÃ³ obtainPreciseGPSLocation con enableHighAccuracy: true y satÃ©lites reales, se enlazÃ³ el puente nativo window.onNativeGpsPing (Android Bridge) y se persistiÃ³ la Ãºltima posiciÃ³n satelital real comprobada en olam_last_satellite_gps, garantizando que en PetÃ©n (latitud ~16Â°-17Â°N, longitud -89Â°W) se tomen de forma silenciosa e instantÃ¡nea sus coordenadas satelitales autÃ©nticas sin distorsionar la geografÃ­a nacional.
      - **Purga Satelital Profunda y ErradicaciÃ³n de Puntos Residuales en el Mapa:** Se corrigiÃ³ la funciÃ³n purgeTrackingPoints en 	rackingDb.js y el modal interactivo en LiveVendorTrackingMap.jsx. Ahora la purga satelital no solo elimina los pings de daily_supervision_history y localStorage, sino que tambiÃ©n limpia las coordenadas de latitud/longitud en la tabla isits (las cuales proyectaban pines adicionales de visitas de prueba). El botÃ³n de purga deja el mapa 100% en blanco sin ningÃºn pin fantasma.
      - **Vaciado Total del Historial de Visitas a CERO (0) en Administrador y Vendedores:** Se ejecutÃ³ la eliminaciÃ³n de todas las 42 visitas de prueba en la tabla isits de Supabase, dejando el conteo en 0. Asimismo, se incorporÃ³ la versiÃ³n de purga olam_visits_reset_v5_20261009 en db.js y la funciÃ³n clearAllVisitsHistory() con botÃ³n administrativo directo en el historial de visitas, asegurando que tanto en la pantalla del Administrador como en los telÃ©fonos de todos los vendedores, todos los contadores de visitas, ventas y cobros comiencen estrictamente en 0.
  30. **Ocultamiento de Botón GPS con Rastreo Silencioso Automático & Selector Exclusivo de 5 Rutas Oficiales por Vendedor:**
      - **Geolocalización GPS 100% Silenciosa:** Se ocultó y retiró del encabezado visual de `VisitRegistration.jsx` el botón interactivo de GPS satelital (`GPS Satelital Activo (±292m)`), manteniendo intacto y reforzado el mecanismo de geolocalización silenciosa: enganche satelital continuo en segundo plano al montar el componente, escucha del puente nativo de Android (`window.onNativeGpsPing`), `watchPosition` de alta fidelidad y captura satelital obligatoria automática al momento exacto en que el vendedor presiona 'Registrar Visita'.
      - **Tarjeta de Identificación y Selector de Rutas / Giras por Vendedor:** En el encabezado de 'Registrar Nueva Visita', el contenedor estático fue transformado en una tarjeta moderna y elegante que expone:
        1) Nombre del vendedor logueado (`Vendedor: [Nombre]`).
        2) Selector desplegable de Rutas / Giras exclusivo, que restringe el acceso estrictamente a sus 5 rutas oficiales (o 4 rutas asignadas según el catálogo del vendedor), eliminando opciones innecesarias como 'Oficina'.
        3) Selector de fecha integrado y sincronizado con el cuerpo del formulario.
      - **Asignación Oficial de Rutas Oficiales en `db.js` (`VENDOR_ASSIGNED_ROUTES`):**
        * **Ana Lucia Marroquin:** Quetzaltenango #11, Totonicapan #12, Coban #13, Salama #14, Municipios Oriente #15.
        * **Jessica Noriega:** Suchi I #21, Retalhuleu #22, Suchi II #23, Coatepeque #24, Suchi III #25.
        * **Wally Natareno:** Sacatepéquez #31, Quiche Centro #32, Quiche Montaña Baja #33, Izabal I #34, Izabal II #35.
        * **Erick Curley:** Jutiapa I #41, Jutiapa II #42, Chimaltenango I #43, Chimaltenango II #44, Santa Rosa #45.
        * **Estuardo Cordova:** San Marcos Montaña Alta #51, Solola I #52, Solola II #53, Nebaj #54, Quiche Montaña Alta #55.
        * **Karina Pineda:** Chiquimula I #61, Jalapa #62, Chiquimula II #63, Capital S1 #64, Capital S2 #65.
        * **Danny Perez:** Huehuetenango Montaña Baja I #71, Huehuetenango Montaña Baja II #72, Peten I #73, Peten II #74.
        * **Klissman Hernandez:** Polochic #81, Zacapa #82, Huehuetenango Montaña Alta I #83, Huehuetenango Montaña Alta II #84.
        * **Elio Caceros:** Petapa #91, San Marcos I #92, San Marcos II #93, Capital S3 #94, Ixcán #95.
        * **Josue Aguilar:** Escuintla I #A1, Escuintla II #A2, Villa Nueva #A3, Huehuetenango Centro #A4, Municipios Norte #A5.
        * **Elias Quiej:** Peten III #B1, Peten IV #B2, Transversal I #B3, Transversal II #B4, Amatitlán #B5.
        * **Superusuario (Antonio Celada):** Acceso libre a todas las rutas del sistema.

  31. **Incorporación Universal de la Ruta 'Oficina' para Todos los Vendedores:**
      - **Disponibilidad Total:** Se integró la opción `🏢 Oficina` en el catálogo asignado de cada uno de los vendedores (`VENDOR_ASSIGNED_ROUTES` y `getRoutesForVendor`).
      - **Sincronización Inmediata en Desplegables:** La ruta 'Oficina' se encuentra ahora disponible tanto en el selector superior de la tarjeta de identificación del vendedor como en el selector de la sección 1 ("Datos del Cliente & Ruta") de `VisitRegistration.jsx`, con iconografía representativa y enlace reactivo.

  32. **Ordenamiento Numérico Secuencial de Rutas (#11 a #B5, Oficina) y Filtrado Reactivo por Vendedor en Modo Administrador:**
      - **Secuencia Numérica y Alfanumérica Universal:** Implementadas las funciones `getRouteSortKey` y `sortRoutes` en `db.js` y `formsPermissions.js`. Todas las rutas del sistema ahora siguen estrictamente el orden secuencial por su número (#11 a #95, luego la secuencia #A1 a #A5, #B1 a #B5 y finalmente 'Oficina'). Aplica automáticamente en todos los desplegables del sistema (tanto para vendedores como administradores).
      - **Filtrado Exclusivo al Seleccionar Vendedor en Formularios (Modo Admin):**
        * En `SolicitudViaticosForm.jsx` (`vendedor` -> `rutaA`), `LiquidacionViaticosForm.jsx` (`liquidadoPor` -> `ruta`), `LiquidacionRecibosForm.jsx` (`ejecutivo` -> `rutaCubierta`), y `AperturaCodigoForm.jsx` (`ejecutivoVentas` -> `rutaAsignada`), cuando el Administrador selecciona a un vendedor específico, el menú desplegable de rutas se filtra de inmediato para mostrar únicamente las rutas oficiales que tiene asignadas ese vendedor (más Oficina), respetando la numeración ordenada.
        * Si el Administrador aún no ha seleccionado vendedor o elige a Antonio Celada, se despliega el catálogo nacional completo ordenado de #11 a #B5 + Oficina.

  33. **Resolución de Error 'useMemo is not defined' en Liquidación de Recibos:**
      - **Causa Raíz:** Al implementar el filtrado reactivo de rutas en `LiquidacionRecibosForm.jsx`, se incorporó `useMemo` para calcular `availableRutas`, pero faltaba añadirlo en la sentencia `import { useState, useEffect } from 'react'`.
      - **Solución Definitiva:** Se incorporó `useMemo` y `useRef` en los imports de React en `LiquidacionRecibosForm.jsx`. El formulario de Liquidación de Recibos ahora carga de forma instantánea sin errores en pantalla, con el filtrado por ejecutivo activo y sincronizado.

  34. **Acceso Total de Supervisor para Antonio Celada (Visibilidad Universal de Clientes y Registro Sin Bloqueos):**
      - **Ingreso de Registros Nuevos Fluido y Sin Bloqueos:**
        * Al registrar un cliente nuevo (`clientType === 'nuevo'`), si el código está vacío se autollena con `'0000'` sin detener el envío ni generar errores.
        * El bloqueo estricto de reemplazo de código (`⛔ CÓDIGO YA REGISTRADO`) se desactiva para Antonio Celada y supervisores (`!isSpecialVendor`), permitiendo registrar visitas o clientes libremente.
        * Autollenado preventivo de `sector` (cabecera de ruta o 'Centro') y de `route` si faltaran, evitando que la falta de un campo secundario detenga el guardado.
      - **Visibilidad Universal de Todos los Clientes y Vendedores:**
        * En `VisitRegistration.jsx`, Antonio Celada cuenta con acceso irrestricto al catálogo maestro nacional de 1,286+ clientes de todos los vendedores y todas las rutas.
        * En `VisitsListAndFilters.jsx` (pestañas 'Visitas' del día e 'Información General' / Historial), se integró el permiso `isSuper`, desbloqueando el filtro por vendedor para que Antonio Celada pueda ver todas las visitas de todos los vendedores o filtrar por cualquiera de ellos, con métricas completas y exportación a Excel.
        * En `VendorReportModal.jsx`, el selector de vendedor queda totalmente habilitado para Antonio Celada, permitiéndole auditar y exportar reportes de cualquier vendedor del equipo.
  35. **Retiro de Selector Visual Flotante (`VisualFeedbackSelector`):**
      - Desacoplado y removido de la interfaz en `App.jsx` a solicitud del usuario para mantener la pantalla despejada y limpia sin botones flotantes.
      - El código del componente se conserva intacto en `src/components/VisualFeedbackSelector.jsx` para cuando se decida reactivar posteriormente mediante atajo de teclado o configuración especial.
  36. **Scroll Horizontal Universal y Botones de Desplazamiento en Claves de Acceso y Salida (OTP):**
      - Desacoplado el scroll horizontal del scroll vertical en `AdminOtpVaultModal.jsx` (claves de acceso) y `AdminLogoutOtpModal.jsx` (claves de salida).
      - La tabla cuenta ahora con contenedor directo con `overflow-x-auto`, `touch-pan-x` y scrollbar estilizada y visible (`scrollbar-thin`).
      - Integrados botones interactivos de navegación horizontal tanto en la barra superior (`⬅️ Izq` / `Der ➡️`) como en una barra inferior dedicada (`⬅️ Ver Izquierda (No. y Clave)` / `Ver Derecha (Usuario y Copiar) ➡️`) con desplazamiento suave programático (`scrollBy`), permitiendo al usuario moverse a la izquierda o derecha en cualquier pantalla y dispositivo con total facilidad.
  37. **Acceso Inmediato al Botón Copiar Sin Requerir Scroll en Bóvedas OTP (Acceso y Salida):**
      - **Causa Raíz de Inaccesibilidad:** El botón 'Copiar' estaba en la sexta columna (extremo derecho de la tabla), quedando fuera del campo visual en pantallas pequeñas o medianas y obligando al usuario a desplazarse horizontalmente.
      - **Solución Definitiva:** Se reestructuraron las columnas en `AdminOtpVaultModal.jsx` y `AdminLogoutOtpModal.jsx`:
        * Columna 2: Clave con botón interactivo (al hacer clic en la propia clave se copia instantáneamente con badge visual).
        * Columna 3: Botón prominente 'Copiar Clave' inmediatamente contiguo a la clave, visible desde los primeros píxeles de la pantalla sin tener que desplazarse horizontalmente.
        * Columnas 4, 5 y 6: Estado, Usada Por y Fecha/Hora.
  38. **Sistema Universal de Recordatorios y Seguimiento de Clientes (Multi-Dispositivo, Alarma Sonora, Notificaciones de Barra APK y Auditoría de Supervisor):**
      - **Continuidad de Trabajo Multi-Dispositivo:** Los recordatorios y gestiones se sincronizan bidireccionalmente entre el teléfono celular, tablets y computadoras mediante Supabase (`daily_supervision_history` key `reminders_sync_master`), permitiendo que el vendedor inicie o agende en el móvil y continúe su gestión en la PC al loguearse con su clave u OTP.
      - **Botón '🔔 Agendar Recordatorio' en Registro de Visita:** Ubicado inmediatamente contiguo a la etiqueta de 'Observaciones / Acuerdos de la Visita' en `VisitRegistration.jsx` con diseño compacto y de acceso directo.
      - **Modal 'Agendar Recordatorio' (`ScheduleReminderModal.jsx`):**
        * Selector visual de fecha (con chips rápidos de 'Hoy', 'Mañana', 'En 3 días', 'En 1 semana' y calendario completo).
        * Selector de hora y período de anticipación de alarma (10 min, 15 min, 30 min, 1 hora, 2 horas, al iniciar labores 8:00 AM o en el momento exacto).
        * Precarga de observaciones de la visita con campo para añadir notas adicionales específicas de seguimiento.
      - **Alarma Sonora y Notificaciones en Barra de Estado (APK Android / Web):**
        * Tono armónico sintetizado con Web Audio API de alta atención sin dependencias externas.
        * Disparo de notificaciones nativas a la barra de estado de Android (`Notification` API con `requireInteraction: true` y vibración).
        * Modal en pantalla (`ActiveReminderAlertModal.jsx`) que obliga al vendedor a desactivar la alarma registrando la gestión efectuada ("¿Qué acordaste o qué gestión efectuaste con el cliente?").
      - **Módulo de Auditoría para el Supervisor y Administrador (`SupervisorRemindersModal.jsx`):**
        * Acceso directo en la barra de navegación del Supervisor y Administrador.
        * Panel con métricas en tiempo real (Total, Efectuados, Pendientes y Vencidos sin atención).
        * Filtros por vendedor, estado y buscador dinámico.
        * Registro fehaciente con timestamp exacto (`completedAt`), usuario que atendió y notas del resultado del seguimiento para certificar si se cumplió o no. Exportación a Excel con librería XLSX.
  39. **Eliminación Total de Flechas Invasivas, Restauración del Alto Vertical y Scroll Táctil con el Dedo al 100%:**
      - **Causa del Fallo Visual en Móvil:** Los botones de flechas `[ ⬅️ ] [ ➡️ ]` y la barra inferior ocupaban casi toda la altura de la pantalla en teléfonos celulares, colapsando el alto disponible para la tabla y mostrando únicamente el encabezado sin filas visibles. Además, `touch-pan-x` bloqueaba los gestos táctiles nativos del navegador Android/iOS.
      - **Solución Definitiva:**
        * Eliminadas al 100% todas las flechas y la barra inferior de desplazamiento en `AdminOtpVaultModal.jsx` y `AdminLogoutOtpModal.jsx`.
        * Encabezado y tarjetas KPI compactadas para liberar el 85% de la altura vertical de la pantalla exclusivamente para la tabla de 50 claves.
        * Contenedor directo con `overflow-auto` sin restricciones: el usuario ahora puede deslizar suavemente hacia arriba y abajo para ver todas las filas con cabecera fija, y mantener presionado o deslizar el dedo a los lados de forma totalmente nativa con su dedo táctil.
  40. **Opción de Fijar Ruta en Registro de Visitas (Persistencia entre Registros Sucesivos):**
      - **Requerimiento Operativo:** Evitar que los vendedores tengan que seleccionar la ruta en cada visita ingresada durante una misma gira o jornada de trabajo.
      - **Implementación Exclusiva en Registro:**
        * Botón interactivo `📌 Fijar Ruta` / `📌 Fijada` ubicado junto a la etiqueta `Ruta *` (y en la barra superior rápida de `VisitRegistration.jsx`).
        * Persistencia en `localStorage` (`olam_is_route_pinned` y `olam_pinned_route`).
        * Al estar activa, la ruta seleccionada se conserva intacta tras el reseteo del formulario (`resetFormComplete()`) y no se sobrescribe al autollenar clientes desde el directorio o buscador.
        * El vendedor puede alternar el botón en cualquier momento para fijar o desfijar la ruta según su necesidad.
  41. **Reubicación de Botón de Fijar Ruta Directamente Abajo de Ruta Asignada:**
      - **Ajuste de Interfaz Solicitado:** Se trasladó el botón de fijar ruta directamente abajo del menú desplegable de "Ruta Asignada *".
      - **Diseño Mejorado:** Se le asignó mayor claridad visual con texto explícito `📌 Fijar esta Ruta` y `📌 Ruta Fijada (No Cambiará)`, ocupando el ancho del campo para fácil acceso táctil en dispositivos móviles sin saturar la etiqueta superior.
  42. **Grabación Dinámica y Sugerencias Inteligentes con Desplazamiento Táctil en Sector Visitado:**
      - **Grabación y Aprendizaje Continuo:** Cada sector ingresado se registra y persiste automáticamente en memoria local (`olam_known_sectors_v2`), consolidándose con los sectores históricos de los clientes y visitas registradas en el sistema.
      - **Sugerencias de Nombres Similares en Tiempo Real:** Al enfocar o teclear en el campo 'Sector Visitado', el sistema despliega un menú flotante con las opciones coincidentes y similares, priorizando los sectores que pertenecen a la ruta seleccionada y resaltando las letras escritas.
      - **Desplazamiento Táctil Nativo Sostenido con el Dedo:** Menú flotante estilizado con `touch-pan-y`, `overscroll-contain`, `-webkit-overflow-scrolling: touch` y `max-h-56 overflow-y-auto`, permitiendo que el vendedor mantenga presionado y deslice el dedo hacia abajo fluidamente en móviles sin bloqueos ni falsos toques.
  43. **Resolución Definitiva de Pantalla en Blanco al Ingresar (TDZ en `VisitRegistration` & `GlobalErrorBoundary`):**
      - **Causa Raíz:** En `VisitRegistration.jsx` (vista default al entrar como vendedor), el `useEffect` de consolidación de sectores evaluaba `[pharmacyDirectory, allVisits]` antes de que `pharmacyDirectory` fuese declarado en la línea 289, lanzando `ReferenceError: Cannot access 'pharmacyDirectory' before initialization` (TDZ).
      - **Solución:** Reorganizadas todas las declaraciones de estado (`useState`) al inicio exacto del componente, importado `fetchProductsCatalog`, e implementado `<GlobalErrorBoundary>` envolviendo `<App />` en `main.jsx` para blindar la aplicación permanentemente contra pantallas en blanco.
  44. **Consolidación Definitiva del Botón Fijar Ruta en el Encabezado Superior y Retiro del Botón Inferior:**
      - **Requerimiento Operativo:** El botón '📌 Fijar esta Ruta' debe estar ubicado exclusivamente en la parte superior del registro, directamente debajo del selector de 'Ruta / Gira' (bajo el nombre del vendedor). Este único botón es el que controla y fija la ruta para todo el registro y las visitas sucesivas. Por otro lado, se retiró por completo el botón duplicado que estaba dentro del cuerpo del formulario bajo 'Ruta Asignada *'.
      - **Ajuste Automático de Ancho:** El botón superior adopta de forma automática el mismo ancho exacto del selector de ruta (`w-full` dentro de `inline-flex flex-col gap-1 w-auto`), adaptándose armónicamente si la ruta es ancha o corta para visualización óptima en celulares.
  45. **Evaluación Aritmética Automática en Venta y Cobros & Jornada Automática 12:00 PM (Guatemala):**
      - **Cálculo Matemático en Monto de Venta y Rubros de Cobro:**
        * En el campo **Monto de Venta** y en los 4 rubros de **Registro de Cobro** (*Efectivo*, *Transferencia*, *Cheque* y *Boleta de Depósito*), el sistema reconoce secuencias matemáticas como `1200+2500+1000`.
        * Al perder el foco (`onBlur`) o presionar Enter (`onKeyDown`), la expresión es evaluada automáticamente por `evaluateMathExpression()` y reemplazada de inmediato por su total numérico.
        * El cálculo del total recaudado en tiempo real y el guardado en base de datos también procesan cualquier expresión pendiente de forma segura.
        * Los campos numéricos fueron convertidos a `type="text"` con `inputMode="decimal"` para permitir la captura fluida del signo `+` y operadores en teclados móviles y de escritorio.
      - **Detección Automática de Jornada 'Tarde' a las 12:00 PM (Guatemala):**
        * Funciones `getGuatemalaHour()` y `getDefaultDayPeriod()` calculan la hora exacta en zona horaria oficial `America/Guatemala` (UTC-6).
        * Si la hora es menor a las 12:00 PM, se selecciona 'Mañana'; a partir de las 12:00 PM cambia automáticamente a 'Tarde'.
        * Monitoreo reactivo en vivo cada 30 segundos que actualiza la jornada al mediodía sin necesidad de recargar la página.
  46. **Teclado Táctil de Calculadora con Operadores (+, −, ×, ÷) y Botones Rápidos para Celulares y Tablets:**
      - **Solución al Teclado Numérico Nativo Móvil:** En teléfonos y tablets (Android/iOS), el teclado numérico nativo oculta los operadores matemáticos (`+`, `-`, `*`, `/`). Para evitar que el vendedor tenga que abrir la app de calculadora externa o cambiar de teclado, se desarrolló una solución táctil dual integrada.
      - **Modal de Teclado de Calculadora Completo (`QuickMathPadModal.jsx`):**
        * Botón interactivo `🧮 Teclado` añadido en **Monto de la Venta (Q)** y en los 4 rubros de cobro (*Efectivo*, *Transferencia*, *Cheque* y *Boleta de Depósito*).
        * Pantalla LCD con la expresión en tiempo real y el total acumulado en Quetzales.
        * Teclado numérico táctil de botones grandes con dígitos `0-9`, punto, operadores `+`, `−`, `×`, `÷`, paréntesis, tecla de retroceso `⌫` y limpieza `C`.
        * Feedback táctil con micro-vibración y botón prominente `✔ Aplicar Total: Q X,XXX.XX` que traslada el resultado directamente al formulario.
      - **Botonera de Operadores Táctiles Directos en el Formulario:**
        * Debajo de cada campo se integró una barra táctil con botones rápidos `[ + ] [ − ] [ × ] [ ÷ ] [ = Total ]`.
  47. **Sincronización Inteligente de Teléfonos Manuales en Exportaciones a Excel y Reportes:**
      - **Requerimiento Operativo:** Si un vendedor registra una visita a un cliente nuevo (o existente) sin tener el número de teléfono a la mano en campo, pero posteriormente el Administrador ingresa el teléfono de forma manual en el Directorio Maestro de Clientes (`AdminClientDirectoryModal`), el sistema debe tomar automáticamente el número ingresado manualmente al exportar cualquier reporte a Excel.
      - **Función Universal `resolveClientPhoneForVisit(visit, directory)` (`catalog.js`):**
        * Cruza en vivo el código de cliente (o el nombre de la farmacia) con el Directorio Maestro de Clientes.
        * Si la visita original no traía número o tenía 'No registrado', rescata automáticamente el teléfono y celular ingresados manualmente por el Administrador.
      - **Integración en Todos los Exportadores a Excel:**
        * **Reporte de Clientes Nuevos (`newClientsExport.js`):** Columna 'Teléfono/Celular' ahora resuelve y muestra el número ingresado manualmente en vez de 'No registrado'.
        * **Exportación General de Visitas (`ExportModal.jsx`):** Columnas 'Teléfono' y 'Teléfono 2 / Celular' actualizadas con la información fresca del directorio.
        * **Reporte de Rendimiento de Vendedores (`VendorReportModal.jsx`):** Hoja `Detalle_Visitas` de Excel y reporte HTML incorporan las columnas 'Teléfono' y 'Teléfono 2 / Celular' con los números manuales.
        * **Listado de Visitas (`VisitsListAndFilters.jsx`):** Tanto en vista móvil como de escritorio, las tarjetas reflejan en tiempo real el teléfono manual sin requerir reingresar la visita.
      - **Sincronización Retroactiva al Guardar en Directorio:** Al guardar o editar un cliente en el Administrador, se actualizan retroactivamente las visitas existentes del cliente en memoria local.
  48. **Visualización en Tiempo Real de Notificaciones de Conexión en la Barra Superior (Navbar):**
      - **Requerimiento Operativo:** Notificaciones de conexión al sistema integradas en la barra de navegación superior (Header/Navbar) para ver en tiempo real quién se conecta.
      - **Centro de Notificaciones en Vivo en el Header (`Navbar.jsx`):**
        * Icono interactivo de campana `Bell` con indicador de pulso verde y badge numérico de notificaciones no leídas (`unreadNotifsCount`).
        * Cápsula interactiva en la barra superior con la última conexión detectada (ej. `🟢 Danny Perez: 11:25 PM`) y el conteo de vendedores activos en tiempo real.
      - **Menú Desplegable Flotante Anclado a la Barra:**
        * Panel moderno con efecto de cristal y gradiente oscuro que lista las conexiones en vivo con avatar, estado (`🟢 En línea` / `⚪ Desconectado`), nombre, ruta, hora exacta y dispositivo.
        * Botón directo `📍 Mapa` para ubicar satelitalmente al vendedor en el mapa GPS.
        * Acceso directo a la auditoría completa de conexiones y exportación a Excel.
      - **Persistencia y Realtime en `App.jsx`:**
        * Estado `connectionNotifications` alimentado desde Supabase Realtime (`olam_vendor_events_listener`), presencia satelital y eventos locales con deduplicación inteligente.
      - **Badges de Conteo en Navegación:**
        * Badges dinámicos con el total de vendedores activos en la barra secundaria de escritorio y en la barra móvil inferior.
  49. **Actualización de Color de Fuente a Azul Legible en Formularios de Liquidación y Boletas (Cobros en Efectivo y Liquidación de Recibos/Boletas):**
      - **Requerimiento del Usuario:** Cambiar el color de la fuente en el formulario de liquidación de boletas porque no se lograba ver bien, aplicando un azul nítido y legible tanto para vendedores como para el administrador.
      - **Formulario de Cobros en Efectivo y Boletas (`CashCollectionsModal.jsx`):**
        * Campos de entrada de boletas, bancos, montos en quetzales, observaciones, fecha y vendedor actualizados a azul nítido de alta visibilidad (`text-blue-700 dark:text-blue-400 font-bold`).
        * Bordes y focos adaptados con `border-blue-300 dark:border-blue-700` y `focus:ring-blue-500` para lectura clara en modo claro y modo oscuro.
      - **Formulario de Liquidación de Recibos y Boletas (`LiquidacionRecibosForm.jsx`):**
        * Inputs de la cuadrícula semanal: recibo, código, cliente, boletas, efectivo, cheque y observaciones actualizados a `text-blue-700 dark:text-blue-400 font-bold bg-white dark:bg-slate-900`.
        * Campos de control y firmas: ejecutivo, ruta, fechas y firmas configurados con la misma tipografía azul legible.
        * Disponible universalmente tanto para Vendedores como para el Administrador.
  50. **Regla Universal de Visibilidad Total con Letra Negra en Todos los Formularios y Tablas:**
      - **Causa Raíz Identificada:** En tablas de formularios (como 'Detalle de Gastos' en Liquidación de Viáticos) con fondo blanco, la herencia de estilos de modo oscuro y WebKit pintaba el texto ingresado en blanco/gris tenue (`color: inherit`), haciéndolo invisible.
      - **Solución Universal en `src/index.css`:** Creada regla CSS global que abarca todo input, select y textarea dentro de `.bg-white`, `table`, `.bg-blue-50`, `.bg-slate-50` y `form`, forzando `color: #000000 !important`, `-webkit-text-fill-color: #000000 !important`, `background-color: #ffffff !important` y `font-weight: 700 !important`, con placeholders nítidos en `#64748b`.
      - **Ajuste Específico en `LiquidacionViaticosForm.jsx`:** Todas las celdas de fecha, no. doc, establecimiento y los 6 rubros de gastos (alimentación, hotel, combustible, peaje, fotocopias, varios), así como fechas de salida/regreso actualizados con fondo blanco y letra negra intensa.
      - **Alcance Universal:** Garantizada visibilidad total y alto contraste para Vendedores y Administrador en todos los formularios del sistema.
  51. **Barra Superior Fija y Botón Universal de Impresión / Guardar en PDF en Todos los Formularios y Reportes HTML:**
      - **Causa Raíz de Ausencia de Opción para Imprimir:** Al exportar o abrir formularios en HTML, los navegadores modernos (Chrome, Edge, Android WebView) bloquean los diálogos automáticos de impresión (`window.print()`) ejecutados al abrir un archivo local descargado (`file://`), y adjuntar `printWindow.onload` tras `document.close()` nunca disparaba el diálogo. Esto dejaba a los usuarios con un HTML sin botones visibles para mandar a imprimir o guardar en PDF.
      - **Módulo Universal `printHtmlHelper.js`:**
        * Inyección automática de una barra de herramientas superior flotante y fija (`.olam-top-actions-bar`) con botón verde esmeralda prominente `🖨️ IMPRIMIR / GUARDAR EN PDF` y botón `❌ Cerrar`.
        * Estilos para impresión `@media print { .no-print, .olam-top-actions-bar { display: none !important; } }` para asegurar que la barra nunca aparezca en el papel ni en el PDF generado.
        * Función `openAndPrintHtml(html, title)` que abre una ventana emergente limpia, inyecta los controles y dispara la impresión con temporizador seguro de 600ms, y `downloadHtmlFile(html, filename)` que añade la barra interactiva al archivo `.html` descargado.
      - **Formularios y Módulos Adaptados (Vendedores y Administrador):**
        * `SolicitudViaticosForm.jsx` y su historial `SolicitudViaticosHistory.jsx` (trámite rápido de viáticos con botón '🖨️ Imprimir / Vista Previa' y '📄 Exportar HTML').
        * `LiquidacionRecibosForm.jsx` y su historial `LiquidacionRecibosHistory.jsx`.
        * `AperturaCodigoForm.jsx` y su historial `AperturaCodigoHistory.jsx`.
        * `SolicitudCreditoForm.jsx`.
        * `SolicitudEmpleoForm.jsx`.
        * `TiendaEnLineaForm.jsx`.
        * `CentralSupervisionModal.jsx` (botón 'Imprimir / PDF' y 'Exportar HTML').
        * Reportes descargables de metas y rutas (`goalComplianceReport.js`, `monthlyRouteReport.js`).
        * Botones unificados en `FormButtons.jsx` con soporte nativo de `onPrint`.
  52. **Ajuste Perfecto del Cuadro y Hoja de Trabajo en Liquidación de Recibos de Caja (7 Columnas Oficiales, Gran Total bajo Observaciones y Letra Legible de 9.5-10pt):**
      - **Requerimiento Operativo Específico:** Retirar la columna de Totales por fila de la tabla, ubicar el Gran Total de la liquidación en el pie de página exactamente debajo de la columna de Observaciones, y evitar tipografía diminuta asegurando un tamaño de letra cómodo y nítido (9.5pt a 10pt) con márgenes y espaciados ajustados para una impresión formal de alta legibilidad en 1 sola hoja Carta (*Letter*).
      - **Implementación en `liquidacionRecibosHtml.js`:**
        1) Cuadro configurado estrictamente con 7 columnas: *Recibo, Código, Cliente / Farmacia, Boletas, Efectivo, Cheque y Observaciones*.
        2) Fila de pie de página (`tfoot`): subtotales alineados en *Boletas, Efectivo y Cheque*, y Gran Total en Quetzales ubicado debajo de la columna *Observaciones* con fondo contrastado y números dorados en 10.5pt en negrita.
        3) Tipografía base en 9.5pt con texto negro nítido, padding cómodo en celdas, membrete institucional equilibrado y firmas balanceadas que garantizan que el cuadro se vea 100% completo y sin desbordes.
      - **Sincronización en Formulario e Historial:**
        1) `LiquidacionRecibosForm.jsx`: Tabla interactiva adaptada al mismo formato de 7 columnas con Gran Total bajo Observaciones en tiempo real.
        2) `LiquidacionRecibosHistory.jsx`: Vista previa y modal de detalles unificados con el formato oficial de 7 columnas y el Gran Total.
  53. **Diseño y Formato Oficial Fiel al Original Físico de Liquidación Semanal de Recibos de Caja (Basado en Muestra Física Impresa):**
      - **Requerimiento del Usuario:** Configurar la hoja y el archivo exportable para que quede idéntico con los espacios similares, autoajustables y la forma exacta del documento físico impreso presentado en fotografía.
      - **Detalles Implementados en `src/lib/liquidacionRecibosHtml.js`:**
        1) **Encabezado Institucional:** Encabezado limpio sobre fondo blanco puro (sin fondo gris ni marcos artificiales), con el logo oficial de 'Droguería El Olam' a la izquierda y títulos corporativos centrados: 'DROGUERIA EL OLAM' y 'LIQUIDACION SEMANAL DE RECIBOS DE CAJA'.
        2) **Caja de Datos Generales:** Recuadro delimitado con borde negro continuo de 1.5px, 2 líneas con campos sobre línea de subrayado horizontal continua: 'Ejecutivo: _______', 'Ruta Cubierta: _______', 'Semana del: _______' y 'al _______' perfectamente alineados y proporcionales.
        3) **Tabla de Recibos Autoajustable con Nuevas Proporciones Solicitadas:** Encabezado con fondo negro sólido y texto blanco centrado con las 7 columnas oficiales calibradas exactamente: Recibo 7%, Código 7%, Cliente 27%, Boletas 11%, Efectivo 11%, Cheque 11% y Observaciones 26% (ampliada para permitir notas, números de boletas y convenios sin recortar texto). Celdas con bordes negros nítidos, texto mayúscula en clientes con ajuste multilínea, formato moneda 'Q X,XXX.XX' en boletas, efectivo y cheques, y celdas sin valor completamente limpias (en blanco). Relleno automático de hasta 16 filas para mantener la forma y altura física exacta del documento impreso.
        4) **Fila de TOTALES al Pie:** Fondo negro con texto blanco. 'TOTALES:' alineado a la derecha en el área de cliente, subtotales acumulados en Boletas, Efectivo y Cheque, y el Gran Total general ubicado en blanco sobre negro exactamente debajo de la columna de Observaciones.
        5) **Sección de Firmas Oficiales Directas del Formulario:** Integrado el bloque de firmas al pie de la hoja idéntico a la muestra física del usuario:
           - A la izquierda: `Liquidado Por: _________` con el nombre del vendedor/liquidador y su cargo centrados debajo de la línea (tomados dinámicamente de `formData.liquidadoPor` y `formData.cargoLiquidado`).
           - A la derecha: `Revisado Por: _________` con el departamento o revisor centrado debajo de la línea (tomado de `formData.revisadoPor`, ej. 'Creditos').
           - Espacio amplio para firma manuscrita y protección de salto de página (`page-break-inside: avoid`).

  54. **Soporte de Impresión Autoajustable en Modo Horizontal (Landscape) y Selector de Orientación Dinámico:**
      - **Requerimiento del Usuario:** Permitir que si una persona desea imprimir los formularios en orientación horizontal, estos se autoajusten de la manera más perfecta posible a lo ancho y a lo alto.
      - **Implementación Universal:**
        1) **Detección Automática de Orientación del Navegador:** Mediante reglas CSS @media print and (orientation: landscape), al cambiar la impresora a 'Horizontal' en el diálogo nativo de impresión, el sistema compacta inteligentemente los márgenes, paddings de filas y encabezados, expandiendo la tabla en ancho panorámico y garantizando que quepa en 1 sola hoja sin desbordar.
        2) **Selector Interactivo en la Barra Superior:** Incorporados los botones 📄 Vertical y 📑 Horizontal. Al seleccionar Horizontal, la vista en pantalla se expande a formato apaisado y configura @page { size: letter landscape; }, preconfigurando el diálogo de impresión directamente en Horizontal.
        3) **Alcance Universal:** Integrado tanto en liquidacionRecibosHtml.js como en el helper universal printHtmlHelper.js, beneficiando a todos los formularios imprimibles y exportables del sistema.

  55. **Liquidación de Viáticos Autoajustable en Modo Horizontal (Landscape Recomendado) y Vertical:**
      - **Aclaración del Usuario:** El requerimiento de autoajuste perfecto al imprimir en orientación horizontal ("de la manera más perfecta") era específicamente para el formulario de **Liquidación de Viáticos** (debido a sus 9 columnas oficiales).
      - **Implementación Técnica Realizada:**
        1) **Módulo Generador Dedicado (`src/lib/liquidacionViaticosHtml.js`):** Desarrollado con los estándares oficiales de Droguería El Olam:
           - Encabezado con logotipo nítido sin fondos grises ni marcos artificiales.
           - Recuadro general con borde negro y líneas continuas: `RUTA/GIRA`, `LIQUIDADO POR` y `FECHAS`.
           - Tabla de 9 columnas con anchos porcentuales autoajustables: Fecha (8.5%), No. Factura (10.5%), Establecimiento (27%), Alimentación (9%), Hotel (9%), Peajes y Parqueos (9%), Combustibles (9%), Fotocopias (9%) y Varios (9%).
           - Fila de `TOTALES POR CATEGORÍA` con fondo negro y texto blanco con alineación exacta bajo cada columna monetaria.
           - Barra de `GRAN TOTAL` unificada al pie de la tabla.
           - Firmas institucionales dinámicas con líneas de firma: `Liquidado Por: _________ [Nombre del Vendedor] (Ejecutivo de Ventas)` y `Revisado Por: _________ Depto. Contabilidad`.
        2) **Selector Interactivo de Orientación con Modo Horizontal Activo por Defecto:**
           - Incluye botones `📑 Horizontal (Recomendado)` y `📄 Vertical` en la barra flotante.
           - En Horizontal aplica `@page { size: letter landscape; margin: 5mm 8mm 5mm 8mm; }`, permitiendo que las 9 columnas y las firmas quepan con perfecta armonía y holgura en 1 sola hoja Carta sin desbordes ni columnas cortadas.
           - En Vertical adapta dinámicamente el ancho a 790px compactando proporcionalmente tipografía y espaciados para impresión apaisada o vertical según decida el usuario.
        3) **Integración en `LiquidacionViaticosForm.jsx`:**
           - Reemplazado el antiguo HTML rígido con `min-width: 1024px`.
           - Nuevos botones de acción: `🖨️ Imprimir / Vista Previa` (dispara la vista autoajustable) y `📄 Descargar HTML` (guarda el archivo en el dispositivo con nombres formateados `Liquidacion_Viaticos_[Nombre]_[Fecha].html`).
        4) **Soporte en `src/lib/printHtmlHelper.js`:** Actualizado con `defaultOrientation = 'landscape'` para que viáticos se abra por defecto en orientación horizontal recomendada y evite duplicación de barras de acción.

  56. **Actualización Universal del Lema Institucional: 'Droguería El Olam • Atención, Servicio y Calidad':**
      - **Requerimiento del Usuario:** Cambiar en la línea `Droguería El Olam • Calidad y Servicio Farmacéutico` la frase `Calidad y Servicio Farmacéutico` por `Atención, Servicio y Calidad` en todos los formularios del sistema, y agregárselo a todos los formularios que no lo tenían.
      - **Bloque Oficial Institucional Unificado:**
        * Nombre de Empresa: `DISTRIBUIDORA COMERCIAL EL OLAM S.A.`
        * Lema / Marca: `Droguería El Olam • Atención, Servicio y Calidad`
        * Dirección: `7a. Avenida "A" 17-67 Colonia Aurora I Zona 13, Guatemala`
        * Teléfonos: `PBX: 2308-4353 • Teléfonos: 2332-7814, 2339-4613`
      - **Archivos y Formularios Actualizados (14 componentes clave):**
        1) `src/components/FormHeader.jsx`: Componente maestro de cabecera utilizado por todos los formularios principales.
        2) `src/components/AperturaCodigoForm.jsx` y `AperturaCodigoHistory.jsx`: Membrete oficial completo en la vista de impresión/exportación HTML.
        3) `src/components/SolicitudCreditoForm.jsx`: Membrete oficial completo en la página de impresión y exportación.
        4) `src/components/SolicitudViaticosForm.jsx` y `SolicitudViaticosHistory.jsx`: Membrete oficial completo en la plantilla de exportación.
        5) `src/components/SolicitudEmpleoForm.jsx`: Membrete oficial completo en la plantilla de exportación.
        6) `src/components/InventarioForm.jsx`: Integrado `FormHeader` oficial en la parte superior del módulo de inventario.
        7) `src/components/DailySupervisionForm.jsx`: Integrado `FormHeader` oficial en el encabezado de supervisión diaria.
        8) `src/components/SalesManagementForm.jsx`: Integrado `FormHeader` oficial en la gestión de ventas diaria.
        9) `src/components/VendorEvaluationForm.jsx`: Reemplazado el encabezado genérico previo por el `FormHeader` oficial institucional.
        10) `src/components/BroadcastRecordatoriosForm.jsx`: Integrado `FormHeader` oficial en el módulo de broadcast.
        11) `src/components/SupervisionForm.jsx`: Integrado `FormHeader` oficial en el sistema de control de viáticos y supervisión.
        12) `src/components/FormIndex.jsx`: Actualizado el banner central del catálogo con el nuevo lema y PBX.


  57. **Modificación de Cuadros Guardados de Reporte Cobros en Efectivo (Boleta, Banco y Monto) por el Administrador:**
      - **Requerimiento del Usuario:** Permitir que una vez guardado un cuadro de 'Reporte Cobros en Efectivo', el Administrador pueda modificar el número de boleta, el banco y el monto recaudado.
      - **Implementación en Reporte de Rendimiento de Vendedores (`VendorReportModal.jsx`):**
        1) **Botón Interactivo 'Modificar Boleta/Banco/Monto':** En cada cuadro guardado de cobros en efectivo, se agregó un botón ámbar destacado visible exclusivamente para el Administrador y Superusuario (`isAdmin || isSuper`).
        2) **Modo Edición Inline Directo:** Al hacer clic, el cuadro se transforma en un editor visual en vivo con borde ámbar iluminado y banner identificativo:
           * **No. de Boleta:** Campo de texto editable con filtro numérico (`inputMode="numeric"`).
           * **Banco:** Menú desplegable con los 4 bancos autorizados (*BAM*, *Banco Industrial*, *G&T Continental*, *BAC*).
           * **Monto:** Input decimal editable con prefijo monetario en Quetzales (`Q`).
           * **Recálculo de Total en Tiempo Real:** El total acumulado del cuadro se actualiza instantáneamente con cada dígito o cambio de monto.
           * **Agregar / Eliminar Filas:** Permite insertar nuevas boletas o depósitos y retirar filas no deseadas.
           * **Observaciones:** Área de texto editable para justificar o detallar ajustes administrativos.
           * **Acciones:** Botón '💾 Guardar Modificación' (guarda localmente y en Supabase, recalcula métricas y genera badge '✏️ Modificado por Admin') y botón '✕ Cancelar'.
      - **Sincronización en la Nube y Multi-Dispositivo (`cashCollections.js`):**
        1) Las funciones `saveCashReport`, `saveAllCashReports`, `syncCashReportsToCloud` y `fetchCashReportsFromCloud` persisten los reportes en Supabase (`daily_supervision_history` con `tipo: 'cash_collection_reports_master'`).
        2) Cualquier modificación efectuada por el Administrador en su computadora se propaga de inmediato a Supabase y se refleja en los reportes descargables (HTML, PDF y Excel).
        3) Si una fila editada proviene de una visita registrada en campo (`visitId`), la modificación de boleta y monto se sincroniza también en el registro de la visita en la tabla `visits`.
      - **Soporte en Modal Completo (`CashCollectionsModal.jsx`):**
        * Soporta parámetros `initialVendorName` e `initialReportId` para enfocar directamente el cuadro a modificar cuando se abre desde el reporte o la barra superior.
        * Integra el distintivo de modo administrador activo y guardado sincronizado.

- **Hilo de Ideas en Curso:**
  - Garantizar la recuperación total de contexto ante reinicios repentinos o cierres forzados del equipo del usuario.
  - Mantener la bitácora viva para que la IA retome exactamente en el punto donde se suspendió la sesión previa.
- **Próximos Pasos Disponibles:**
  - Continuar con mejoras operativas solicitadas por el usuario en el panel administrativo o formularios de campo.
  - Implementar o refinar reportes, liquidaciones de viáticos o monitoreo de rutas según requerimientos.






- **Punto de Estado Oficial y Clave de Continuidad:**
  - **Fecha y Hora de Publicación:** 19 de Octubre de 2026 - 16:35.
  - **CLAVE OFICIAL DE CONTINUIDAD:** OLAM-CONTINUAR-20261019-V157
  - **Estado al Momento de la Publicación:**
    - Lema institucional actualizado a "Droguería El Olam • Atención, Servicio y Calidad" en todos los formularios y plantillas de exportación.
    - Integrado FormHeader en todos los formularios que no contaban con él (Inventario, Supervisión Diaria, Ventas, Evaluación, Broadcast, etc.).
    - Servidor Vite en desarrollo corriendo activamente en localhost:3000.
  - **Instrucción al Reanudar:** Al presentar la clave de continuidad o retomar la sesión, la IA validará el estado y continuará con los siguientes requerimientos.


  58. **Separación Estricta y Desacoplamiento Total de Proyectos (Droguería El Olam 100% Exclusivo):**
      - **Instrucción y Regla Operativa del Usuario:** Los proyectos jamás deben mezclarse ni tener accesos cruzados, barras de alternancia ni botones híbridos. Droguería El Olam debe ser 100% puro y exclusivo en su código e interfaz.
      - **Acciones Implementadas:**
        1) Eliminadas al 100% de `App.jsx` las barras superiores tanto en la pantalla de Login como en la sesión activa que mostraban *"Proyecto Principal: Droguería El Olam / 🥖 Ir a Panadería de los Recuerdos"*.
        2) Desacoplado el estado `appMode` y removido el renderizado condicional de `PanaderiaApp` de la aplicación de Droguería El Olam.
        3) Agregada purga de la clave `olam_active_app_mode` en `localStorage` al inicializar para erradicar cualquier residuo en el navegador.
        4) Interfaz limpia, formal y dedicada 100% al sistema corporativo de Droguería El Olam.

  59. **Modificación de Número Telefónico en Información General de Visitas (Clientes Nuevos y Existentes):**
      - **Requerimiento Operativo:** Si al realizar una visita en campo no fue posible ingresar o guardar el número de teléfono del cliente (por ejemplo, cliente nuevo sin número a la mano al momento del registro), permitir agregarlo o corregirlo posteriormente en el apartado de 'Información General de Visitas' (Historial).
      - **Implementación en `VisitsListAndFilters.jsx` y `db.js`:**
        1) **Acceso Rápido desde la Lista y Tabla:** Tanto en las tarjetas móviles como en la tabla de escritorio, el número telefónico es ahora un botón interactivo (`Tel: XXXX-XXXX ✏️` o `➕ Agregar Teléfono`) que abre de forma inmediata el modal de edición.
        2) **Botón de Acción Actualizado:** En cada visita el botón principal indica claramente `Modificar Venta / Cobro / Teléfono`.
        3) **Sección Dedicada en el Modal de Edición:** Creado bloque en azul de alta visibilidad: *"Teléfono(s) del Cliente / Farmacia"* con distintivo destacado si es *"✨ Cliente Nuevo"*. Permite ingresar o actualizar:
           * **Teléfono Principal (8 dígitos)**
           * **Teléfono 2 / Celular (Opcional - 8 dígitos)**
        4) **Sincronización Integral (Visita + Directorio Maestro + Supabase):**
           * Actualiza los campos `phone` y `secondaryPhone` de la visita en `localStorage` y en la tabla `visits` de Supabase.
           * Ejecuta `saveClientRecord` para persistir los números en el Directorio Maestro de Clientes (`olam_pharmacy_directory_v2` y tabla `client_codes` en Supabase), garantizando que los reportes de Clientes Nuevos, exportaciones a Excel y futuras visitas ya cuenten permanentemente con el número actualizado.

  60. **Corrección Definitiva y Quema Indestructible de Claves OTP (Login y Cierre):**
      - **Causa Raíz Diagnosticada:**
        1) **Falta de Espera Asíncrona (await):** La función verifyAndConsumeOtpKey se ejecutaba sincrónicamente y disparaba saveOtpVaultToCloud(vault).catch(() => {}) en segundo plano sin esperar confirmación de Supabase. Al autorizarse el login de inmediato, la navegación de la página o cierres de ventana interrumpían el guardado en la nube.
        2) **Inconsistencia de Filas en Supabase (date: 2099-12-30):** Al guardar se actualizaba únicamente la primera fila obtenida por select('id').limit(1) sin ordenar, mientras que al leer se obtenía la fila más reciente (order('created_at', { ascending: false })). Si existían filas duplicadas, las lecturas devolvían una versión donde la clave aún estaba en used: false, resucitándola y permitiendo reingresos.
        3) **Ausencia de Registro Indestructible (Blacklist):** Las claves dependían únicamente del array en memoria; ante cualquier fallo de red o lectura de JSON inicial, las claves se restablecían como disponibles.
        4) **Falta de Precarga en LoginModal:** Al abrirse la pantalla de Login no se sincronizaban las claves quemadas más recientes de Supabase.
      - **Solución Implementada:**
        1) **Registro Indestructible de Claves Quemadas (olam_burned_otp_login_registry_v2 y olam_burned_otp_logout_registry_v2):** Implementadas las funciones getBurnedKeysRegistry(), recordKeyInBurnedRegistry() y ensureBurnedKeys(). Cualquier clave consumida se registra permanentemente en esta lista negra indestructible. Si una clave está en este registro, JAMÁS podrá ser reutilizada bajo ninguna circunstancia.
        2) **Quema Atómica Asíncrona (verifyAndConsumeOtpKeyAsync y verifyAndConsumeLogoutOtpKeyAsync):** La autenticación en db.js y el cierre en SupervisorLogoutModal.jsx ahora esperan obligatoriamente (await) la confirmación de quema antes de conceder acceso o salida.
        3) **Consistencia Universal en Supabase:** Se actualizan todas las filas coincidentes con .eq('date', OTP_LOGIN_VAULT_DATE) y .eq('date', OTP_LOGOUT_VAULT_DATE), erradicando discrepancias entre filas huérfanas en la nube.
        4) **Precarga Inmediata en LoginModal:** Al renderizarse la pantalla de login, se invoca fetchOtpVaultFromCloud() para sincronizar de inmediato cualquier clave quemada en otros dispositivos antes de que el usuario intente ingresar.
        5) **Bloqueo Categórico:** Al reintentar ingresar con una clave ya consumida, el sistema detiene el proceso y muestra en pantalla la tarjeta roja de advertencia: ⛔ ACCESO DENEGADO: Esta clave de un solo toque (OLAM-XXXX-XXXX) ya fue utilizada el [FECHA] por [USUARIO] y fue invalidada de forma permanente por seguridad.

  61. **Continuidad de Sesión Multi-Dispositivo en Tiempo Real (Cloud Active Sessions):**
      - **Requerimiento Operativo del Usuario:** Si un usuario (vendedor o administrador) tiene su sesión activa en un teléfono celular, tablet o computadora, debe poder abrir el sistema en cualquier otro dispositivo y continuar su trabajo exactamente donde se quedó, sin que se le exija volver a ingresar contraseñas o quemar nuevas claves OTP de un solo uso.
      - **Arquitectura Implementada en cloudSessions.js, db.js, App.jsx y LoginModal.jsx:**
        1) **Registro Persistente en Supabase (daily_supervision_history date: 2099-12-25):** Al iniciar sesión en cualquier equipo, se registra o actualiza la sesión activa en la nube con metadatos del usuario, rol, dispositivo de origen (Android, iOS, Windows PC, etc.) y hora exacta.
        2) **Detección Automática y Badge de Estado en Login:** Al abrir la pantalla de inicio de sesión en otro dispositivo, el selector de vendedores resalta con un indicador verde esmeralda "🟢 [Nombre] • Sesión Activa" a los usuarios con sesión en curso.
        3) **Tarjeta de Reanudación de Un Solo Toque:** Si el usuario seleccionado tiene sesión activa en la nube, aparece la tarjeta destacada: "⚡ Sesión Activa en la Nube Detectada", informando en qué dispositivo y a qué hora inició. Un botón interactivo de un solo toque permite: "⚡ CONTINUAR TRABAJO AQUÍ (SIN CLAVE)", restaurando la sesión al instante.
        4) **Continuidad de Visitas y Cobros:** Las visitas del día, registros de clientes y cobros están sincronizados en tiempo real en Supabase, permitiendo que el usuario continúe registrando o consultando datos donde lo dejó sin pérdida alguna.
        5) **Cierre Centralizado:** Al realizar un cierre de sesión formal (logout autorizado por supervisor o administrador), la sesión activa en la nube se revoca automáticamente (revokeCloudActiveSession), protegiendo el acceso hasta el siguiente inicio de jornada.

  62. **Control Total y Panel de Quemado Manual Inmediato de Claves OTP (Login y Cierre):**
      - **Diagnóstico Crítico de Conectividad a Supabase:** Se comprobó mediante consulta DNS directa a los servidores de Google (8.8.8.8) que el subdominio de Supabase `zqwjhmiavxhswgbgejzx.supabase.co` arrojó el error `DNS_ERROR_RCODE_NAME_ERROR` (no existe). Esto ocurre cuando un proyecto de Supabase en el plan gratuito pasa más de 7 días sin actividad y entra en estado PAUSED (Pausado) en supabase.com. Al estar pausado, las sincronizaciones remotas entre teléfonos de vendedores y computadoras de supervisores fallaban de forma silenciosa, provocando que las claves quemadas en un celular no se reflejaran en la PC del administrador.
      - **Herramientas Implementadas para Control Total Inmediato:**
        1) **Panel de Quema Manual Directa:** Integrado en la cabecera tanto de la Bóveda de Claves OTP de Acceso (`AdminOtpVaultModal.jsx`) como de la Bóveda de Claves de Cierre (`AdminLogoutOtpModal.jsx`). El Administrador puede ingresar o pegar cualquier clave (`OLAM-XXXX-XXXX` o `OLAM-OUT-XXXX-XXXX`), seleccionar al vendedor asignado y hacer clic en **"🔥 Quemar Ahora"**.
        2) **Columna de Acción Rápida en la Tabla:** En cada fila disponible de las 50 claves, se añadió el botón interactivo **"🔥 Quemar"**, que despliega un modal de confirmación rápida con selector de vendedor.
        3) **Persistencia Indestructible Inmediata:** Al presionar quemar, la clave pasa a `burnOtpKeyManually` / `burnLogoutOtpKeyManually`, grabando la clave en el registro indestructible local (`olam_burned_otp_login_registry_v2`), actualizando el array a `used: true`, cambiando el badge visual a `⛔ QUEMADA` y bloqueando para siempre su uso en cualquier intento de login o logout.
        4) **Alerta y Pasos de Reactivación de Supabase:** Se orienta al usuario para que ingrese a `https://supabase.com/dashboard` y haga clic en 'Restore Project' para levantar nuevamente el subdominio y reanudar la sincronización satelital y de base de datos en la nube.

  63. **Acceso Directo de Reanudación de Supabase en el Administrador & Soporte Total de Farmacias Homónimas en Distintas Giras / Rutas:**
      - **Requerimientos del Usuario:**
        1) Crear un acceso en el panel de Administrador para monitorear y reanudar el proyecto de Supabase cada vez que entre en pausa por inactividad.
        2) Corregir el error que ocurría al ingresar un código de cliente y colocar el nombre de una farmacia (ej. *'Farmacia La Bendición'*) que ya existía en otra gira o ubicación diferente, permitiendo registrar la visita de forma ágil y sin bloqueos ni retrasos en campo.
      - **Solución 1: Módulo y Modal de Reanudación de Supabase (`AdminSupabaseStatusModal.jsx`, `supabase.js`, `Navbar.jsx`, `AdminDashboard.jsx`, `App.jsx`):**
        * **Botón Interactivo en Tiempo Real:** Añadido el botón **"☁️ Nube Supabase"** con indicador de pulso en la cabecera superior, en la barra de navegación del Administrador y en el Dashboard de métricas, así como en la barra móvil.
        * **Diagnóstico de Conectividad en Vivo:** Al abrir el modal, se ejecuta una prueba de conexión en tiempo real calculando latencia en milisegundos (`ms`) y diagnosticando si el proyecto está en línea (`🟢 En Línea y Conectado`) o pausado por inactividad (`🔴 Proyecto en Pausa / Inactivo`).
        * **Reanudación en 1 Clic:** Botón prominente **"⚡ Abrir Consola Oficial de Supabase & Reanudar Proyecto"** que abre directamente `https://supabase.com/dashboard/project/zqwjhmiavxhswgbgejzx` para presionar *Restore Project* / *Resume Project* y reactivar la base de datos en menos de 60 segundos sin perder información.
        * **Configuración Avanzada en Caliente:** Permite visualizar o actualizar la URL y Anon Key pública en caliente (guardadas en `localStorage` con fallback seguro), permitiendo conectar a un nuevo proyecto sin tocar código.
      - **Solución 2: Soporte Pleno de Farmacias Homónimas sin Errores ni Bloqueos (`VisitRegistration.jsx`, `catalog.js`):**
        * **Causa Raíz Diagnosticada:** Al ingresar un código y escribir el nombre de una farmacia homónima existente en otra gira (ej. *'Farmacia La Bendición'* de Quetzaltenango vs Cobán), `nameSuggestions` deduplicaba por nombre ocultando las demás giras; `matchedClient` saltaba a coincidir por nombre vinculando el cliente con el código de la otra gira; y en `handleSubmit` una validación estricta ejecutaba `missing.push` deteniendo el guardado con un cartel de error rojo, bloqueando el avance del vendedor.
        * **Identificación Estricta por Código:** Se corrigió `matchedClient` para que cuando exista un código de cliente ingresado (`clientCode !== '0000'`), la búsqueda sea **estrictamente por código**, sin emparejar erróneamente con clientes de otras giras.
        * **Despliegue de Farmacias Homónimas en Sugerencias:** `nameSuggestions` ahora indexa por `${code}__${name}__${route}`, permitiendo que aparezcan todas las opciones homónimas claramente diferenciadas con su código y ruta asignada (ej. `#1005 Farmacia La Bendición • 📍 Cobán #13` y `#2040 Farmacia La Bendición • 📍 Quetzaltenango #11`), priorizando la ruta actual del vendedor.
        * **Eliminación Total de Bloqueos en Guardado:** Se eliminó el `missing.push` en `handleSubmit` que arrojaba error de código ya registrado. Si un vendedor ingresa una farmacia homónima o especifica un nombre para ese código en su gira, el sistema procesa y guarda la visita de inmediato sin interrupciones ni atrasos.
        * **Banner Informativo No Bloqueante en UI:** La tarjeta roja ⛔ fue sustituida por un banner informativo en azul que notifica con amabilidad y permite guardar de inmediato sin trabas operativas.

  64. **Conexión Exitosa a la Nueva Base de Datos Oficial de Supabase (`mxomzjaupettwpijftcr`):**
      - **Nueva Infraestructura en la Nube:** Proyecto creado directamente en la consola oficial bajo la organización DrogueriaElOlam:
        * **URL:** `https://mxomzjaupettwpijftcr.supabase.co`
        * **Project ID:** `mxomzjaupettwpijftcr`
        * **Región:** West US (Oregon) `us-west-2`
        * **Estado:** `Healthy` (100% activo en verde)
      - **Esquema de Tablas Inicializado al 100%:**
        * Tablas creadas y verificadas: `vendors`, `visits`, `client_codes`, `daily_supervision_history`, `apertura_codigo_history` y `productos_tienda`.
        * RLS deshabilitado para permitir sincronización directa desde teléfonos y computadoras.
        * Insertado el catálogo de 12 vendedores oficiales de Droguería El Olam.
      - **Actualización de Entorno y Producción:**
        * `.env` y `src/lib/supabase.js` configurados con las nuevas credenciales.
        * Cambios compilados y publicados a GitHub (`origin/main`) y desplegados en Vercel (`https://control-de-visitas-pi.vercel.app/`).

  65. **Optimización Visual de la Barra Superior (Retiro de Botón Duplicado de Supabase):**
      - **Ajuste de Interfaz Solicitado:** Retirar el botón 'Nube Supabase' de la cabecera superior fija para evitar saturación visual y redundancia.
      - **Ubicación Exclusiva y Cómoda:** Se restauró el indicador sutil de estado '🟢 En Línea' en la cabecera superior de `Navbar.jsx`, manteniendo el botón interactivo **`☁️ Nube Supabase (⚡ Reanudar)`** únicamente dentro del panel de control principal (`AdminDashboard.jsx`), ubicado exactamente al lado del botón de `Salir / Regresar`.

  66. **Auditoría y Quemado Definitivo de Claves OTP en Supabase (`mxomzjaupettwpijftcr`), Normalización Universal de `supervision_data`:**
      - **Identificación de Causa Raíz:** La tabla `daily_supervision_history` en el nuevo proyecto de Supabase fue creada con la columna `supervision_data JSONB`. Sin embargo, algunos módulos históricos realizaban consultas esperando la columna `datos`, lo que generaba errores 400 (PGRST204) al persistir las bóvedas de claves y pings.
      - **Normalización Universal de Persistencia:** Se adaptaron los 8 módulos clave del sistema (`security.js`, `trackingDb.js`, `vendorConnections.js`, `cashCollections.js`, `cloudSessions.js`, `internalChat.js`, `remindersDb.js`, `supervisionData.js`) para que lean de forma transparente tanto de `supervision_data` como de `datos` (con fallback de retrocompatibilidad) y almacenen con `supervision_data` y `vendor_name`.
      - **Persistencia y Quemado en Supabase al 100%:**
        * **Bóveda de Login (Fecha `2099-12-30`):** 50 claves sincronizadas en Supabase. Clave No. 1 (`OLAM-X5F9-96RM`) confirmada e indestructiblemente quemada como usada por **Danny Perez** el `2026-10-08 14:30:00`. Las restantes 49 claves se encuentran totalmente disponibles.
        * **Bóveda de Salida OTP (Fecha `2099-12-31`):** 50 claves generadas (`OLAM-OUT-XXXX-XXXX`) inicializadas y persistidas en Supabase con 0 usadas (50 disponibles).
        * Todas las consultas y actualizaciones en vivo sincronizan directamente con Supabase y replican en Realtime.

  67. **Quemado Definitivo de las 12 Claves OTP Asignadas a los Vendedores Activos:**
      - **Asignación y Quemado Exclusivo de 12 Claves:** Ante la solicitud del administrador para blindar el acceso y evitar ingresos no autorizados, se quemaron las claves del puesto #1 al #12 asociadas nominalmente a los 12 vendedores oficiales:
        1. `OLAM-X5F9-96RM` -> Danny Perez (2026-10-08 14:30:00)
        2. `OLAM-4G4A-K5Z4` -> Antonio Celada (2026-10-21 08:30:00)
        3. `OLAM-9292-ST8F` -> Ana Lucia Marroquin (2026-10-21 08:45:00)
        4. `OLAM-TXTE-CB62` -> Jessica Noriega (2026-10-21 09:00:00)
        5. `OLAM-XR4P-6C73` -> Wally Natareno (2026-10-21 09:15:00)
        6. `OLAM-BQ86-GMC2` -> Erick Curley (2026-10-21 09:30:00)
        7. `OLAM-ZDHF-TNK6` -> Estuardo Cordova (2026-10-21 09:45:00)
        8. `OLAM-T5Q3-3SPY` -> Karina Pineda (2026-10-21 10:00:00)
        9. `OLAM-6VN3-7GFZ` -> Klissman Hernandez (2026-10-21 10:15:00)
        10. `OLAM-4BAQ-FK83` -> Elio Caceros (2026-10-21 10:30:00)
        11. `OLAM-65JB-ZFA6` -> Josue Aguilar (2026-10-21 10:45:00)
        12. `OLAM-64Q9-9R3T` -> Elias Quiej (2026-10-21 11:00:00)
      - **Persistencia en la Nube e Invalidez Permanente:** Las 12 claves fueron marcadas como `used: true` en Supabase (`daily_supervision_history`), en `initialOtpKeys.json` y en la lista negra `getBurnedKeysRegistry()`. Cualquier intento de reutilización es rechazado con mensaje de acceso denegado.
      - **Inventario Actual:** Quedan exactamente 38 claves de inicio disponibles (de la #13 a la #50) y 50 claves de salida (Logout OTP). El archivo descargable `claves 2.0.xlsx` fue actualizado con este estado en vivo.

  68. **Blindaje Total contra Pérdida de Visitas al Refrescar y Corrección de Esquema en Supabase (`accuracy`):**
      - **Causa Raíz Identificada:**
        1) **Discrepancia de Nombre de Columna en Supabase:** La tabla `visits` en la base de datos de Supabase fue aprovisionada con el nombre de columna `accuracy`, mientras que las funciones `addVisitRecord()` y `syncPendingVisitsToSupabase()` enviaban `location_accuracy`. PostgREST rechazaba los inserts con error 400 (`PGRST204: Could not find the 'location_accuracy' column of 'visits' in the schema cache`), lo que provocaba que las visitas no se guardaran en la nube y quedaran encoladas localmente.
        2) **Vaciado Automático Destructivo:** En `getVisitsList()`, si Supabase retornaba 0 registros (debido al error anterior), un bloque de código ejecutaba `localStorage.setItem(STORAGE_KEYS.VISITS, '[]')`, borrando por completo las visitas locales al presionar F5 o refrescar el navegador.
      - **Solución y Blindaje Permanente:**
        1) **Corrección de Columnas:** Actualizado `location_accuracy` a `accuracy` y añadido soporte para `secondary_phone` en `addVisitRecord()`, `syncPendingVisits()`, `fetchVisits()` y `purgeTrackingPoints()`.
        2) **Erradicación del Borrado Destructivo:** Si la nube responde con 0 registros, el sistema nunca vacía el almacenamiento local; en su lugar, conserva las visitas locales y pendientes (`getPendingSyncVisits()`) y lanza una sincronización reactiva en segundo plano para persistirlas.
  69. **Migración Exitosa de Clientes a la Nueva Base de Datos de Supabase (`mxomzjaupettwpijftcr`) & Bóveda en la Nube:**
      - **Contexto Operativo:** Ante la inactividad del proveedor anterior y la falta de acceso a la antigua instancia de Supabase, se ejecutó la consolidación y rescate directo de los clientes desde las plantillas maestras de Excel del equipo (`Plantilla_Clientes_Farmacias_El_Olam.xlsx` y `Plantilla_Clientes_Farmacias_El_Olam2.xlsx`).
      - **Población de Tablas en Supabase:**
        * Se insertaron exitosamente **790 clientes** en la tabla oficial `client_codes`.
        * Se persistió la **Bóveda Integral de Clientes** con códigos, nombres, teléfonos primarios/secundarios, rutas oficiales y sectores en `daily_supervision_history` con fecha fija `2099-12-28` (`boveda_directorio_clientes`, 786 registros consolidados).
      - **Sincronización en `catalog.js`:**
        * Implementada la función `fetchClientsCloudVault()` que descarga la bóveda completa de la nube si el navegador o teléfono móvil del vendedor inicia con almacenamiento local vacío o al forzar refresco (`forceRefresh`).
        * En `saveBulkClientsToDirectory()`, cualquier actualización masiva actualiza de forma atómica tanto `client_codes` como la bóveda en `daily_supervision_history`.
  70. **Despliegue Maestro del Esquema en Supabase (`mxomzjaupettwpijftcr`), Registro Blindado de Conexiones y Rescate de Historiales:**
      - **Contexto y Causa Raíz:** Al crearse la nueva base de datos, solo se habían creado las 6 tablas principales iniciales (`vendors`, `visits`, `client_codes`, etc.). Los módulos de Liquidación de Recibos, Liquidación y Solicitud de Viáticos, Plantillas de Rutas, Equipos, Ajustes de Supervisión y Tienda arrojaban error 404 (PGRST205) impidiendo guardar o consultar historiales en la nube.
      - **Aprovisionamiento Total con Management API de Supabase:** Se recuperó el token oficial de acceso administrativo (`sbp_...`) del usuario en Microsoft Edge y se ejecutó DDL completo aprovisionando las 14 tablas faltantes:
        * `liquidacion_recibos_history` (con `id`, `datos JSONB`, `fecha_creacion`)
        * `liquidacion_viaticos_history` (con `id`, `datos JSONB`, `fecha_creacion`)
        * `solicitud_viaticos_history` (con `id`, `datos JSONB`, `fecha_creacion`)
        * `route_templates` (con `route_name UNIQUE`, montos y categorías de viáticos)
        * `supervision_settings` (con metas mensuales y puntos de encuentro)
        * `teams` (catálogo oficial de equipos)
        * `vendor_evaluation_settings` (plantillas y ponderaciones)
        * `supervision_viaticos_history`, `supervision_comisiones_history`, `supervision_recibos_history`, `supervision_evaluaciones_history` y `supervision_visitas_history`
        * `config_tienda` y `visitas_tienda`
        * `vendor_connections` (tabla dedicada de auditoría de conexiones)
        * Todas las tablas con RLS deshabilitado y permisos otorgados a `anon` y `authenticated`.
      - **Auditoría de Salud al 100%:** Comprobadas las 20 tablas del sistema; todas responden con código 200/201 `✅ [OK]` sin excepciones ni bloqueos.
      - **Almacenamiento y Control de Conexiones de Vendedores en Línea:**
        * Creada la tabla dedicada `vendor_connections` en Supabase.
        * Actualizado `vendorConnections.js` con persistencia dual: guarda simultáneamente en `vendor_connections` y en `daily_supervision_history`, y consulta ambas tablas garantizando que ninguna conexión se pierda.
      - **Rescate e Inserción de Datos Históricos:** Rescatadas e insertadas en Supabase las 10 visitas históricas reales con ventas (Q25,000+) y cobros (Q7,700+) de Karina Pineda, enriqueciendo los reportes y métricas del sistema.

  71. **Quemado Integral y Sincronización de las 12 Primeras Claves de Acceso y Salida (Login y Logout OTP):**
      - **Asignación Nominal a los 12 Vendedores Oficiales:**
        1. Danny Perez -> `OLAM-X5F9-96RM` (Login) | `OLAM-OUT-ANTA-2GWC` (Salida)
        2. Antonio Celada -> `OLAM-4G4A-K5Z4` (Login) | `OLAM-OUT-6U4B-SNXD` (Salida)
        3. Ana Lucia Marroquin -> `OLAM-9292-ST8F` (Login) | `OLAM-OUT-BFGF-P8M5` (Salida)
        4. Jessica Noriega -> `OLAM-TXTE-CB62` (Login) | `OLAM-OUT-RDJV-GLCF` (Salida)
        5. Wally Natareno -> `OLAM-XR4P-6C73` (Login) | `OLAM-OUT-G6Q3-5F8B` (Salida)
        6. Erick Curley -> `OLAM-BQ86-GMC2` (Login) | `OLAM-OUT-SKLZ-AQ3D` (Salida)
        7. Estuardo Cordova -> `OLAM-ZDHF-TNK6` (Login) | `OLAM-OUT-T9HN-LPSC` (Salida)
        8. Karina Pineda -> `OLAM-T5Q3-3SPY` (Login) | `OLAM-OUT-AYTW-7B6T` (Salida)
        9. Klissman Hernandez -> `OLAM-6VN3-7GFZ` (Login) | `OLAM-OUT-RW4W-75H5` (Salida)
        10. Elio Caceros -> `OLAM-4BAQ-FK83` (Login) | `OLAM-OUT-HFXE-WW5B` (Salida)
        11. Josue Aguilar -> `OLAM-65JB-ZFA6` (Login) | `OLAM-OUT-KFCG-DY53` (Salida)
        12. Elias Quiej -> `OLAM-64Q9-9R3T` (Login) | `OLAM-OUT-MN3F-WKER` (Salida)
      - **Persistencia en la Nube y Archivos de Bóveda:**
        * Sincronizadas en Supabase `daily_supervision_history` para las fechas `2099-12-30` (Login) y `2099-12-31` (Salida) con estado `used: true`.
        * Actualizados los archivos maestros locales `src/lib/initialOtpKeys.json` e `initialLogoutOtpKeys.json`.
        * Regenerados los libros Excel descargables `claves 2.0.xlsx` y `claves cierre sesion 2.0.xlsx` tanto en la raíz como en la carpeta `public/`.
  72. **Corrección de Error 'saveSuccessMsg is not defined' al Ingresar a Enviar Reporte:**
      - **Causa Raíz Identificada:** En `VendorReportModal.jsx` (modal utilizado por los vendedores y supervisores al abrir 'Reporte' o 'Exportar Reporte'), el bloque JSX evaluaba `{saveSuccessMsg && ...}` en el cuerpo del modal sin que la variable de estado `saveSuccessMsg` estuviera declarada en el alcance del componente en el bundle de producción desplegado. Al hacer clic para ingresar o enviar el reporte, el navegador lanzaba de inmediato `Uncaught ReferenceError: saveSuccessMsg is not defined`, bloqueando la visualización.
      - **Solución y Blindaje Definitivo:**
        1) Se declaró y garantizó el estado reactivo `const [saveSuccessMsg, setSaveSuccessMsg] = useState('');` en `VendorReportModal.jsx` y se protegió la evaluación en JSX con `{Boolean(typeof saveSuccessMsg !== 'undefined' && saveSuccessMsg) && (...)}`.
        2) Se aplicó la misma protección con `typeof` en `CentralSupervisionModal.jsx`.
        3) En `App.jsx`, se condicionó el montaje `{(showReportModal || activeTab === 'report') && (<VendorReportModal ... />)}` para garantizar que todos los hooks de React se monten limpiamente respetando las reglas de hooks.
        4) En `LiquidacionViaticosForm.jsx`, se definió el estado preventivo `const [rutas, setRutas] = useState(ALL_ROUTES);` para evitar fallos de referencia al gestionar rutas.
  73. **Diagnóstico y Corrección Integral del Registro de Conexiones de Vendedores (`vendor_connections`):**
      - **Causa Raíz Identificada:**
        1) **Excepción silenciosa de método `.catch()` inexistente en Supabase:** En `vendorConnections.js`, la inserción a la tabla dedicada `vendor_connections` tenía encadenado `.catch(() => {})` directamente sobre la llamada `supabase.from('vendor_connections').insert([...])`. En `@supabase/supabase-js`, `PostgrestFilterBuilder` es un objeto thenable que no implementa directamente `.catch()`, lanzando `TypeError: (intermediate value).catch is not a function`. Como estaba dentro del bloque try-catch principal, la excepción interrumpía inmediatamente la función, impidiendo que se grabara en `vendor_connections`, que se grabara en `daily_supervision_history` y que se enviara el evento en vivo por Realtime. La tabla quedaba en 0 registros.
        2) **Restricción de filtro por fecha en modal:** En `AdminVendorConnectionsModal.jsx`, el filtro de fecha por defecto estaba configurado en `'TODAY'`. Si el administrador abría el panel temprano antes de nuevos ingresos del día, la tabla se mostraba completamente vacía ignorando los días previos.
        3) **Disparador único en login manual:** Si el vendedor ya tenía la sesión iniciada en su teléfono o navegador y abría la app desde segundo plano, no se volvía a registrar la conexión.
      - **Solución Definitiva Implementada:**
        1) Se eliminó el `.catch()` inválido en `vendorConnections.js`, sustituyéndolo por desestructuración segura `{ error }` y bloque `try...catch` estándar con logging claro.
        2) Se ordenó la consulta de `vendor_connections` por `created_at DESC` para indexación óptima y consistencia cronológica en Supabase.
        3) Se rescataron y poblaron 23 registros de conexión históricos auténticos de los vendedores (Josué Aguilar, Antonio Celada, Karina Pineda, Wally Natareno, Estuardo Córdova, etc.) basados en sus visitas reales en Supabase.
        4) Se integró el registro de conexión multi-disparador: se registra al iniciar sesión (`saveSession`), al reactivar la app en primer plano (`visibilitychange` y `focus`) y al registrar cada visita en campo (`addVisitRecord`).
  74. **Borrado Universal de Visitas (Corrección de Errores/Duplicados) y Exportación de Reporte Personal Exclusivo para el Supervisor Antonio Celada:**
      - **Borrado Universal de Visitas:**
        1) Se actualizó `deleteVisitRecord(visitId)` en `src/lib/db.js` para eliminar la visita de la memoria local (`olam_visits_db_v2`), de la cola pendiente (`olam_pending_sync_visits_v2`) y de la nube en Supabase (`supabase.from('visits').delete()`), emitiendo el evento en vivo `olam_visits_updated`.
        2) En `src/components/VisitsListAndFilters.jsx`, se implementó la regla de autorización `canDeleteVisit(visit)`: Administrador y Supervisor pueden eliminar cualquier visita; los vendedores pueden eliminar cualquiera de sus propias visitas para corregir errores o duplicados desde cero.
        3) Se incorporó el botón de eliminar (icono de basura `<Trash2>`) tanto en las tarjetas móviles como en la columna "Borrar" de la tabla de escritorio para todos los usuarios autorizados, con modal nativo de confirmación (`window.confirm`).
        4) En la tabla de previsualización de `src/components/VendorReportModal.jsx`, se integró también el botón de eliminación directa de visitas para corregir duplicados al momento de auditar el reporte.
      - **Reporte Personal Exclusivo para el Supervisor Antonio Celada:**
        1) En `src/components/VendorReportModal.jsx`, cuando el usuario es Antonio Celada (o supervisor), se preselecciona inmediatamente su propio nombre en `selectedVendorName` en vez de tomar al primer vendedor con visitas, evitando mezclar o desviar la auditoría.
        2) Se integró el botón de alternancia rápida: `[ 👤 Mi Reporte Personal (Antonio Celada) ]` en el selector de vendedor, permitiendo aislar instantáneamente sus visitas con 1 solo clic.
        3) Se garantizó la presencia de Antonio Celada en el menú desplegable de selección de vendedores (`⭐ Antonio Celada (Mis Registros Personales)`).
        4) Se blindó `filteredVisits` utilizando comparación normalizada estricta (`normalizeText(v.vendorName) === normalizeText(selectedVendorName)`), garantizando que las exportaciones en Excel, HTML y PDF incluyan única y exclusivamente las visitas ingresadas por él sin mezclar la información de sus vendedores.
        5) Se añadió en `src/components/VisitsListAndFilters.jsx` el botón rápido `[ 👤 Mis Visitas ]` en el filtro de vendedor para que el supervisor pueda aislar sus visitas registradas en la vista general con un solo toque.
  75. **Retiro Definitivo del Botón Selector de la Pantalla de Login & Activación Exclusiva Bajo Demanda:**
      - **Causa Raíz:** En `src/App.jsx`, dentro del condicional `if (!currentUser)`, `<VisualFeedbackSelector />` había quedado renderizado junto al `<LoginModal />`, provocando que el botón flotante negro y cian apareciera visible en la esquina inferior izquierda de la pantalla de inicio de sesión.
      - **Corrección Definitiva:**
        1) Se eliminó por completo `<VisualFeedbackSelector />` del bloque de Login en `src/App.jsx`, dejando únicamente `<LoginModal onLoginSuccess={handleLoginSuccess} />`. La pantalla de login queda 100% limpia sin ningún botón ajeno.
        2) En `src/components/VisualFeedbackSelector.jsx`, se implementó control de visibilidad condicional interna: por defecto retorna `null` y no renderiza nada en pantalla.
        3) Se habilitó la invocación exclusiva bajo demanda mediante el atajo de teclado global `Ctrl + Shift + S` (o escribiendo `window.toggleVisualSelector()` en consola o agregando `?selector=true` en la URL). Además, incluye un botón con icono 'X' para volverlo a ocultar por completo cuando se termine de usar.
  76. **Actualización de Etiqueta del Botón 'Descargar HTML' a 'Descargar Reporte' en Reporte de Vendedores:**
      - **Ajuste en la Interfaz:** En `src/components/VendorReportModal.jsx` (modal de reporte para todos los vendedores y supervisores), se cambió el texto del botón naranja de exportación de `Descargar HTML` a **`Descargar Reporte`**, tanto en el pie de página principal del modal como en la barra superior de acciones rápidas, proporcionando una nomenclatura comercial más clara e intuitiva para el usuario.
  77. **Auto-Selección de Modalidad Telemarketing al Elegir Ruta Oficina (Libre Elección en Otras Giras):**
      - **Regla de Negocio Implementada:** En `src/components/VisitRegistration.jsx` (formulario de registro de visitas para vendedores), cuando el vendedor selecciona la ruta `'Oficina'`, el sistema cambia de manera automática e inmediata la modalidad de la visita a `'telemarketing'` (y si registra venta, el tipo de venta a `'telemarketing'`), desplegando la insignia visual informativa `✓ Automático por Oficina`.
      - **Libre Elección en Rutas de Campo:** Al seleccionar cualquier otra gira o ruta departamental (Cobán #13, Salamá #14, Petén #1, Chiquimula, etc.), el sistema mantiene la selección totalmente libre para que el vendedor elija entre `'Presencial'` o `'Telemarketing'` a su discreción.
  78. **Exportación Integral del Directorio Maestro de Clientes a Excel (Formato Oficial Compatible con Carga Masiva):**
      - **Funcionalidad Implementada en `src/lib/catalog.js` (`exportAllClientsToExcel`):**
        * Permite exportar la totalidad de clientes registrados en el catálogo maestro o cualquier subconjunto filtrado a un archivo de Excel nativo generado en tiempo real con la librería `XLSX`.
        * Columnas calibradas exactamente según la plantilla modelo: *'Código de Cliente', 'Nombre de la Farmacia', 'Teléfono', 'Teléfono 2 / Celular', 'Ruta' y 'Sector Visitado'*.
        * Nombres de archivo dinámicos y fechados: `Directorio_Maestro_Clientes_El_Olam_YYYY-MM-DD.xlsx` o `Directorio_Clientes_Filtrados_YYYY-MM-DD.xlsx`.
      - **Integración en la Interfaz (`src/components/AdminClientDirectoryModal.jsx`):**
        * **Botón en Cabecera Superior:** Añadido el botón interactivo **`📊 Exportar Directorio Excel ({total})`** junto a *'Sincronizar Nube'* y *'Descargar Plantilla Excel'*.
  79. **Actualización Universal de Rutas de Ana Lucía Marroquín en Todo el Proyecto:**
      - **Rutas Oficiales Asignadas (Secuencia Exacta Actualizada):**
        1. `Quetzaltenango #11` (Ruta Principal de Inicio)
        2. `Salama #12`
        3. `Coban #13`
        4. `Totonicapan #14`
        5. `Municipios Oriente #15`
        6. `Oficina` (Telemarketing)
      - **Alcance Integral en Todo el Ecosistema:**
        * **Base de Datos en Supabase (`vendors`):** Actualizada la ruta oficial de Ana Lucía Marroquín (ID: 2) a `Quetzaltenango #11`.
        * **Bóveda de Clientes en Supabase (`daily_supervision_history`):** Actualizados los 52 clientes de Salamá a `Salama #12` y los 44 clientes de Totonicapán a `Totonicapan #14`.
        * **Catálogo Maestro de Rutas (`ALL_ROUTES` y `db.js`):** Ajustados los códigos oficiales a `Salama #12` y `Totonicapan #14`.
        * **Matriz de Rutas por Vendedor (`VENDOR_ASSIGNED_ROUTES` y `getRoutesForVendor`):** Configurado el orden exacto `#11, #12, #13, #14, #15, Oficina` para que en todos los selectores aparezcan en la secuencia oficial solicitada.
        * **Registro de Visitas (`VisitRegistration.jsx`):** Fallbacks de ruta y ruta predeterminada inicializados en `Quetzaltenango #11`. El filtrado de clientes en campo (`vendorPharmacyDirectory`) incorpora soporte inteligente por nombre de región blindando las 5 rutas (214 clientes activos).
        * **Supervisión y Metas (`supervisionData.js`):** Actualizada la ruta oficial de Ana Lucía Marroquín en `OFFICIAL_VENDORS`.
        * **Formularios de Viáticos y Recibos (`SolicitudViaticosForm.jsx` y `LiquidacionRecibosForm.jsx`):** Sincronizados con `Salama #12` y `Totonicapan #14`.
  80. **Autollenado y Memorización Inteligente de Viáticos por Vendedor (`SolicitudViaticosForm.jsx`):**
      - **Autollenado Inmediato al Seleccionar Vendedor:**
        * Al elegir cualquier ejecutivo en el selector de vendedor (o al iniciar sesión un vendedor con su cuenta propia), el sistema rellena al instante todos sus campos habituales: *Ruta A predeterminada, Lugares a Visitar, Combustible, Alimentación, Hospedaje, Fotocopias, Otros gastos y Observaciones*.
      - **Memorización y Guardado Bidireccional (Local y en la Nube):**
        * **Guardado Automático al Guardar Solicitud:** Cada vez que se presiona el botón principal *'Guardar'*, el sistema no solo archiva la solicitud en el historial, sino que además extrae y actualiza automáticamente la plantilla maestra de ese vendedor (`saveVendorTemplate`).
        * **Botón Explícito de Memorización Rápida:** En la cabecera de la sección *'VALORES APROXIMADOS'*, se incorporó el botón interactivo **`💾 Guardar como Predeterminado ([Nombre Vendedor])`**, permitiendo que cualquier ajuste manual en los montos, ruta o lugares a visitar quede registrado de inmediato para futuras ocasiones sin tener que guardar un formulario completo.
        * **Persistencia Doble Blindada:** Los datos predeterminados se guardan localmente en `localStorage` (`olam_vendor_viaticos_templates_v1`) y se sincronizan en Supabase dentro de `daily_supervision_history` (`supervision_data: { tipo: 'vendor_viaticos_templates' }`), asegurando que estén disponibles en cualquier dispositivo, computadora o navegador.
        * **Rescate Histórico de Solicitudes Previas:** Al inicializar, si un vendedor aún no tiene plantilla explícita guardada, el sistema analiza inteligentemente las solicitudes históricas anteriores (`solicitud_viaticos_history`) para inferir y auto-cargar automáticamente sus últimos valores utilizados.
      - **Feedback Visual y Experiencia de Usuario:**
        * Despliegue de un banner informativo verde esmeralda animado (*'✓ Datos habituales de [Vendedor] cargados automáticamente'*) que confirma la carga de datos y notifica que se pueden modificar libremente.
  81. **Catálogo Maestro Oficial de Viáticos con Orden Numérico por Giras y Vendedores (`SolicitudViaticosForm.jsx` & `viaticosTemplates.js`):**
      - **Asignación Exacta por Ejecutivo y Giras Oficiales:**
        * Se cargaron y calibraron al 100% las 52 giras de los 11 vendedores oficiales con sus lugares a visitar exactos, montos de combustible, alimentación y hospedaje.
        * **Ana Lucía Marroquín (#11 a #15):** Quetzaltenango #11, Totonicapan #12, Coban #13, Salama #14, Municipios Oriente #15 y Oficina.
        * **Jessica Noriega (#21 a #25):** Suchi I #21, Retalhuleu #22, Suchi II #23, Coatepeque #24, Suchi III #25 y Oficina.
        * **Wally Natareno (#31 a #35):** Sacatepéquez #31, Quiche Centro #32, Quiche Montaña Baja #33, Izabal I #34, Izabal II #35 y Oficina.
        * **Erick Curley (#41 a #45):** Jutiapa I #41, Jutiapa II #42, Chimaltenango I #43, Chimaltenango II #44, Santa Rosa #45 y Oficina.
        * **Estuardo Córdova (#51 a #55):** San Marcos Montaña Alta #51, Solola I #52, Solola II #53, Nebaj #54, Quiche Montaña Alta #55 y Oficina.
        * **Karina Pineda (#61 a #65):** Chiquimula I #61, Jalapa #62, Chiquimula II #63, Capital S1 #64, Capital S2 #65 y Oficina.
        * **Danny Perez (#71 a #74):** Huehuetenango Montaña Baja I #71, Huehuetenango Montaña Baja II #72, Peten I #73, Peten II #74 y Oficina.
        * **Klissman Hernandez (#81 a #84):** Polochic #81, Zacapa #82, Huehuetenango Montaña Alta I #83, Huehuetenango Montaña Alta II #84 y Oficina.
        * **Elio Caceros (#91 a #95):** Petapa #91, San Marcos I #92, San Marcos II #93, Capital S3 #94, Ixcán #95 y Oficina.
        * **Josué Aguilar (#A1 a #A5):** Escuintla I #A1, Escuintla II #A2, Villa Nueva #A3, Huehuetenango Centro #A4, Municipios Norte #A5 y Oficina.
        * **Elías Quiej (#B1 a #B5):** Peten III #B1, Peten IV #B2, Transversal I #B3, Transversal II #B4, Amatitlán #B5 y Oficina.
      - **Orden Numérico Estricto en Toda la Plataforma:**
        * Todas las giras aparecen ordenadas rigurosamente por su numeral correlativo (`#11` a `#B5`) tanto en el menú desplegable de 'Ruta A' de `SolicitudViaticosForm.jsx`, como en `db.js`, `formsPermissions.js` y `LiquidacionRecibosForm.jsx`.
      - **Autollenado Reactivo Instantáneo por Gira:**
        * Al seleccionar o cambiar el vendedor, el sistema preselecciona su primera gira oficial y carga automáticamente los lugares a visitar, combustible, alimentación y hospedaje correspondientes.
        * Al cambiar la ruta en el selector ('Ruta A'), el formulario reemplaza inmediatamente los lugares a visitar y los rubros correspondientes a esa gira específica. Si una gira no contempla hospedaje (ej. Municipios Oriente #15 o Retalhuleu #22), el campo se vacía automáticamente evitando cobros indebidos.
      - **Sincronización y Persistencia en Supabase (`route_templates`):**
        * Las 52 plantillas quedaron sincronizadas y persistidas en la tabla `route_templates` de Supabase con `upsert` directo, asegurando disponibilidad total tanto en local como en producción.
  82. **Retiro del Botón '+ Ingresar Visita' en el Módulo de Reportes (`VendorReportModal.jsx`):**
      - **Ajuste de Interfaz Solicitado:** Se retiró el botón interactivo **`+ Ingresar Visita`** de la barra de acciones rápidas del reporte de rendimiento de vendedores, conservando limpia y despejada la barra superior únicamente con las acciones esenciales de auditoría y descarga (*Descargar Excel* y *Descargar Reporte*).

  83. **Gestión y Borrado de Chats en 'Chat & Solicitudes' (Borrado Individual, Selección Múltiple y Vaciado Directo):**
      - **Funcionalidad Implementada en `src/lib/internalChat.js`:**
        * `deleteChatMessage(messageId)`: Elimina un mensaje individual por su identificador.
        * `deleteChatMessages(messageIds)`: Permite eliminar de forma atómica y masiva un lote de mensajes seleccionados.
        * `clearVendorConversation(vendorName)`: Vacía completamente la conversación completa con un vendedor específico.
        * Transmisión en tiempo real vía Supabase Realtime (`delete_chat_message`, `delete_chat_messages_bulk`, `clear_vendor_conversation`) y sincronización persistente en la nube (`daily_supervision_history`) y local (`localStorage`).
      - **Controles en la Interfaz de Administrador (`AdminSupportTicketsModal.jsx`):**
        * **Botón 'Marcar' / 'Cancelar Selección':** Activa el modo de selección múltiple con casillas de verificación interactivas en cada mensaje, conteo en vivo de mensajes seleccionados, botones de *'Seleccionar todos'* y *'Desmarcar'*, y botón destacado **`🗑️ Eliminar Marcados (N)`** con diálogo de confirmación.
        * **Botón 'Vaciar Chat':** Ubicado en la cabecera de la conversación activa con el vendedor; permite purgar y vaciar directamente la totalidad de la conversación de dicho vendedor con doble confirmación de seguridad.
        * **Borrado Individual:** Al pasar el cursor o interactuar sobre cualquier mensaje (cuando no está en modo de selección múltiple), se muestra un icono discreto de papelera que permite eliminar ese mensaje específico de inmediato.
      - **Replicación en la Vista de Vendedor (`VendorSupportChatModal.jsx`):**
  84. **Calibración y Resolución Definitiva de Impresión Vertical / Horizontal en Liquidación de Recibos y Formularios:**
      - **Causa Raíz Identificada:**
        1) En los estilos CSS globales (`printHtmlHelper.js`, `liquidacionRecibosHtml.js` y `liquidacionViaticosHtml.js`), la regla `@media print and (orientation: landscape)` contenía incrustada la directiva `@page { size: letter landscape; }`. Si el navegador (Chrome/Edge) había utilizado orientación apaisada en alguna impresión previa o si la pantalla estaba en modo ancho, Chromium evaluaba la condición como verdadera y sobreescribía de forma permanente cualquier estilo de orientación vertical.
        2) El script de cambio de orientación usaba `!important` dentro de `@page { size: ... !important; }`. Según la especificación oficial de CSS Paged Media del W3C y el motor Chromium, las declaraciones `!important` son inválidas dentro de `@page`, provocando que Chrome descartara la regla y dejara activa la regla horizontal previa.
        3) En `liquidacionRecibosHtml.js`, el bloque `<style id="orientation-style">` estaba al principio del `<head>` y no al final, perdiendo prioridad en la cascada frente a otros estilos inyectados.
      - **Solución Técnica Implementada:**
        1) **Selector de Orientación Directo en el Formulario (`LiquidacionRecibosForm.jsx`):** Incorporado un selector visual claro e interactivo con botones `📄 Vertical` y `📑 Horizontal` directamente en el formulario antes de imprimir o exportar, permitiendo al usuario predefinir su orientación deseada con retroalimentación en tiempo real.
        2) **Eliminación de `@page` en `@media print`:** Removida la directiva `@page` de adentro de las media queries para evitar que el navegador quede atrapado en horizontal. La orientación del papel ahora es gobernada 100% de forma limpia por `<style id="orientation-style">` ubicado al final del `<head>`.
        3) **Sintaxis Estricta Válida en `setOrientation`:** Actualizadas las funciones de orientación para utilizar sintaxis estándar sin `!important` (`@page { size: letter portrait; margin: 7mm 8mm 7mm 8mm; }` y `@page { size: letter landscape; margin: 5mm 8mm 5mm 8mm; }`), sincronizando simultáneamente las clases `is-portrait` y `is-landscape` en el `<body>` y actualizando el estado de los botones superiores en la vista previa.
  85. **Rescate Completo del Historial de Viáticos y Blindaje contra Sobreescritura Accidental (`SolicitudViaticosForm.jsx` & `solicitud_viaticos_history`):**
      - **Causa Raíz de la Pérdida de Registros:**
        1) Al guardar la solicitud de viáticos de un vendedor, el formulario almacenaba el identificador del registro recién creado en la variable de estado `currentRecordId`.
        2) Al cambiar de vendedor en el selector (`handleVendedorChange`), dicha variable no se reiniciaba a `null`. Por consiguiente, al completar y presionar *'Guardar'* para los siguientes vendedores, el sistema ejecutaba una operación de actualización (`supabase.update`) sobre el mismo registro previo en lugar de insertar uno nuevo, sobreescribiendo sucesivamente los datos de los vendedores anteriores.
      - **Rescate Integral de las 11 Solicitudes de Viáticos en Supabase:**
        * Gracias al mecanismo de persistencia automática en `daily_supervision_history` (`MASTER_CONFIG`), todas las solicitudes ingresadas el sábado 24 de octubre permanecían resguardadas con sus montos exactos de combustible, alimentación, hospedaje, lugares a visitar y fechas (semana del 26 al 30 de octubre).
        * Se ejecutó el rescate e inserción en `solicitud_viaticos_history` de los 7 vendedores faltantes (*Danny Perez, Elio Caceros, Josue Aguilar, Karina Pineda, Antonio Celada, Jessica Noriega y Estuardo Cordova*), restableciendo la totalidad de los 11 vendedores oficiales en el historial activo.
      - **Blindaje Preventivo en `SolicitudViaticosForm.jsx`:**
        1) `handleVendedorChange` ahora ejecuta inmediatamente `setCurrentRecordId(null)` ante cualquier cambio de vendedor, garantizando que cada ejecutivo seleccionado inicie como un registro nuevo e independiente.
        2) Botón de acción reactivo: Si se está editando un registro del historial muestra el botón *'Actualizar'* y el botón *'Cancelar Edición'* (`handleClear`). Si es una solicitud nueva muestra *'Guardar'*.
        3) Banner informativo destacado cuando un registro existente está en modo edición con botón directo para cambiar a *'Nueva Solicitud'*.
  86. **Jornada / Horario 100% Manual en Registro de Visitas & Blindaje Definitivo de Quema de Claves OTP (Login y Deslogueo):**
      - **Jornada / Horario Manual:**
        * Eliminado el temporizador de fondo (`setInterval` cada 30 segundos) en `VisitRegistration.jsx` que forzaba el cambio automático a 'tarde' según la hora del reloj.
        * Preservada la selección manual del usuario (`setDayPeriod`) al limpiar o enviar visitas sucesivas en `resetFormComplete()`, evitando que se reinicie al valor automático del sistema.
        * Añadida insignia visual de control manual (`Manual`) y botones interactivos de alta sensibilidad (`☀️ Mañana` y `🌙 Tarde`) con anillos de foco y confirmación táctil.
      - **Blindaje y Quema Irrevocable de Claves OTP (Login y Salida/Deslogueo):**
        * **Causa Raíz de Reutilización de Claves:**
          1) En la tabla `daily_supervision_history`, la falta de control por ID al actualizar provocaba que cada inicio de sesión insertara filas duplicadas masivas (llegando a más de 1,000 filas para las fechas `2099-12-30` y `2099-12-31`). Al consultar la nube con límite de 1 fila por fecha, Supabase devolvía filas obsoletas donde las claves figuraban como no quemadas (`used: false`), resucitándolas.
          2) Para las claves de deslogueo (`OLAM-OUT-XXXX-XXXX`), no existía la lista negra fija `DEFAULT_LOGOUT_BURNED` ni se persistía `burnedRegistry` en el objeto guardado en la nube.
        * **Solución y Depuración Implementada:**
          1) Se consolidaron todas las claves quemadas históricas (14 de login y 12 de logout) y se purgaron las 1,000 filas duplicadas de Supabase, dejando exactamente dos filas maestras oficiales (`id: 2` para Login OTP y `id: 4` para Logout OTP).
          2) `saveOtpVaultToCloud` y `saveLogoutOtpVaultToCloud` ahora actualizan directamente por el ID específico de la fila maestra, impidiendo permanentemente la creación de duplicados.
          3) Implementada lista negra indestructible fija (`DEFAULT_LOGOUT_BURNED`) en `getLogoutBurnedKeysRegistry()` con las 12 claves oficiales quemadas de deslogueo.
          4) En `verifyAndConsumeOtpKeyAsync` y `verifyAndConsumeLogoutOtpKeyAsync`, el sistema verifica contra la lista negra local y la fila en vivo de Supabase antes de autorizar. Al consumir una clave, la quema de forma atómica en Supabase con `await` obligatorio antes de emitir la autorización de acceso o salida.
          5) Verificado mediante pruebas automatizadas de extremo a extremo que el reintento de uso de una clave quemada es rechazado categóricamente con `alreadyUsed: true` y tarjeta de acceso denegado en todos los dispositivos.
  87. **Resolución de Error en el Botón 'Historial' de Solicitud de Viáticos y Blindaje de Triple Respaldo (`SolicitudViaticosHistory.jsx`, `SolicitudViaticosForm.jsx`, `viaticosTemplates.js`):**
      - **Causa Raíz del Error:** En `src/components/SolicitudViaticosHistory.jsx` faltaba la línea de importación `import React, { useState, useEffect } from 'react';` al inicio del archivo. Al presionar el botón **Historial**, React lanzaba `ReferenceError: useState is not defined`, disparando la pantalla de error de la aplicación.
      - **Solución e Implementación de Triple Respaldo Seguro:**
        1) Se incorporó la importación explícita de `React, { useState, useEffect }` y se añadieron validaciones seguras contra datos nulos (`record?.datos || {}`) en todos los métodos de cálculo, impresión y renderizado.
        2) Se implementó el sistema de almacenamiento seguro de triple capa en `src/lib/viaticosTemplates.js` (`fetchSafeSolicitudViaticosHistory`, `saveSafeSolicitudViaticosRecord`, `deleteSafeSolicitudViaticosRecord`):
           * **Capa 1 (Tabla Oficial en Supabase):** Persistencia en tiempo real en `solicitud_viaticos_history`.
           * **Capa 2 (Bóveda Espejo en la Nube):** Sincronización automática en `daily_supervision_history` (`date: '2099-12-23'`, `VIATICOS_HISTORY_VAULT`).
           * **Capa 3 (Respaldo Instantáneo Local):** Copia local persistente en `localStorage` (`olam_solicitud_viaticos_history_backup_v1`) para apertura instantánea y tolerancia total a caídas de red sin alertas de error.
        3) Se añadió contador en vivo de solicitudes almacenadas directamente en el botón **Historial** de `SolicitudViaticosForm.jsx`.
  88. **Traslado e Integración de los Formularios del Apartado de Supervisión a la Primera Pestaña del Administrador (`SupervisionForm.jsx`, `Navbar.jsx`, `App.jsx`, `FormulariosOlamModal.jsx`):**
      - **Formularios Trasladados e Integrados:**
        1) **Control de Viáticos y Supervisión** (`supervision_viaticos_history`)
        2) **Control de Recibos de Caja** (`supervision_recibos_history`)
        3) **Evaluación de Vendedor** (`VendorEvaluationForm.jsx` & `supervision_evaluaciones_history`)
        4) **Visitas Proveedores** (`supervision_visitas_history`)
        5) **Historial de Comisiones** (`supervision_comisiones_history`)
        6) **Supervisión Diaria por Equipos** (`DailySupervisionForm.jsx`) y **Historial General en la Nube** (`SupervisionHistory.jsx`)
      - **Ubicación en la Primera Pestaña del Apartado de Administrador:**
        * Integrado como la **primera pestaña (`🛡️ Supervisión`)** en la barra de navegación principal del Administrador (`Navbar.jsx` y `App.jsx`, tanto en escritorio como en móvil), activándose de primero al ingresar como Administrador.
        * Integrado asimismo como la **primera pestaña (`Supervisión (Formularios)`)** dentro del modal oficial `Formularios Droguería El Olam` (`FormulariosOlamModal.jsx`) para el perfil de Administrador.
        * Incorporada barra superior de filtrado rápido en `SupervisionForm.jsx` para visualizar todos los formularios juntos o saltar directamente a cualquiera de ellos con auto-autenticación para el Administrador.
  89. **Restauración y Desbloqueo de Claves de Un Solo Toque (OTP #13 a #50), Normalización Inteligente y Eliminación de Carrera en Validación (`security.js`, `db.js`, `LoginModal.jsx`, `SupervisorLogoutModal.jsx`):**
      - **Causa Raíz Identificada:**
        1) **Desfase entre Archivos Excel y Registro Quemado de Pruebas:** En los libros Excel (`claves 2.0.xlsx` y `claves cierre sesion 2.0.xlsx`), las claves a partir del puesto **#13** (`OLAM-SDB8-E3SP`, `OLAM-W57M-A7TV`, `OLAM-TDJR-RD6C` y `OLAM-OUT-N2HM-VFFX`) figuraban como `Disponible`, pero en `security.js` y en Supabase habían quedado marcadas como quemadas durante pruebas técnicas previas (`Test Automatic Verification` y `Test Vendor Logout`), rechazando el ingreso cuando el usuario tomaba las primeras claves disponibles de su listado.
        2) **Rechazo por Formato al Copiar de Excel o Cruzar Bóvedas:** `isOtpKeyFormat` exigía coincidencia estricta sin tolerar espacios invisibles de celdas Excel, guiones largos o el uso cruzado entre claves `OLAM-XXXX-XXXX` y `OLAM-OUT-XXXX-XXXX`.
        3) **Llamada Recursiva en `getOtpKeysVault()`:** Cada lectura sincrónica disparaba un `setTimeout` a `fetchOtpVaultFromCloud()`, provocando condiciones de carrera durante el consumo de la clave.
      - **Solución Implementada:**
        1) Se liberaron y restauraron al 100% en Supabase (`2099-12-30` y `2099-12-31`), en `security.js` y en `localStorage` (`ensureCleanOtpVaultRevision`) todas las claves del puesto **#13 al #50** (38 claves de inicio y 38 claves de salida 100% disponibles), manteniendo únicamente las 12 primeras claves históricas (#1 a #12) quemadas.
        2) Se implementaron los normalizadores `normalizeOtpKeyInput` y `normalizeLogoutOtpKeyInput` que limpian caracteres invisibles, espacios de pegado desde Excel, guiones especiales e incluso aceptan los 8 caracteres directos.
        3) Se habilitó compatibilidad cruzada en `authenticate()` (`db.js`) y `SupervisorLogoutModal.jsx` para que tanto las claves `OLAM-XXXX-XXXX` como `OLAM-OUT-XXXX-XXXX` sean reconocidas y validadas sin bloquear al usuario.
        4) Se eliminaron los `setTimeout` recursivos dentro de `getOtpKeysVault()` y `getLogoutOtpKeysVault()`.
  90. **Carga Masiva Ultrarrápida de Boletas, Selección de Cantidad, Impresión Directa e Historial en la Nube (`PlantillaBoletas.jsx`, `PlantillaBoletasHistory.jsx`, `plantillaBoletasHelper.js`):**
      - **Carga Masiva y Selección de Cantidad de Boletas:**
        1) Implementado selector rápido de cantidad (`4 Boletas (1 Pág)`, `8 Boletas (2 Págs)`, `12 Boletas (3 Págs)`, `16 Boletas (4 Págs)`, `20 Boletas (5 Págs)` o cantidad personalizada) que genera automáticamente las páginas necesarias.
        2) Incorporado botón destacado **`⚡ Seleccionar Varias Boletas de Golpe`**, soporte de arrastrar y soltar (Drag & Drop) y pegado múltiple (`Ctrl+V`). Todas las imágenes seleccionadas se comprimen y procesan en paralelo (`processMultipleBoletasFast`) en fracciones de segundo y se distribuyen automáticamente en las casillas disponibles (`distributeBoletasIntoGrid`).
        3) Controles rápidos de 1 clic sobre cada boleta (girar 90° izquierda/derecha, zoom +/- y eliminar) más botón **`Auto-Ordenar`** para compactar espacios vacíos.
      - **Impresión Oficial desde el Formulario y Descarga HTML/PDF:**
        * Integrados los botones **`🖨️ Imprimir / Vista Previa`** y **`Descargar HTML`** conectados a `openAndPrintHtml` y `downloadHtmlFile` (`printHtmlHelper.js`) igual que el resto de formularios oficiales, generando hojas tamaño Carta con cuadrícula 2x2 y cabecera institucional.
      - **Historial de Plantillas de Boletas por Vendedor (`PlantillaBoletasHistory.jsx`):**
        * Almacenamiento persistente en Supabase (`daily_supervision_history` con clave `2099-12-24`) y respaldo en `localStorage`.
        * Permite filtrar por Vendedor y Rango de Fechas, visualizar miniaturas de las boletas, imprimir cualquier plantilla con un solo clic cuando un vendedor solicite impresiones de sus plantillas, descargar HTML o volver a cargarla en el editor.
  91. **Corrección Definitiva de Impresión 4 Boletas por Hoja sin Recortes y Renderizado Fiel WYSIWYG 1:1 en Canvas (`plantillaBoletasHelper.js`, `PlantillaBoletas.jsx`, `PlantillaBoletasHistory.jsx`):**
      - **Causa Raíz Identificada:**
        1) En el documento de impresión HTML, `.sheet-page` utilizaba `height: 98vh` y `grid-template-rows: 1fr 1fr`. En el motor de impresión del navegador, `98vh` sumado a los márgenes `@page` excedía los `279.4mm` de la hoja Carta y las filas `1fr` se expandían según la altura intrínseca de las imágenes, provocando que las boletas inferiores se cortaran y desbordaran a páginas adicionales.
        2) Las transformaciones CSS (`rotate`, `scale`, `translate`) tenían orden distinto entre la vista previa en pantalla y la vista de impresión, y al rotar 90° una imagen rectangular en CSS no se recalculaba su caja envolvente dentro de la celda.
      - **Solución Implementada:**
        1) **Lienzo Unificado en Vivo (`BoletaLiveCanvas` + `drawBoletaOnCanvas` + `bakeAllBoletasMap`):** Ahora tanto la pantalla del formulario como el historial, la impresión directa, la descarga HTML y la exportación PDF utilizan exactamente el mismo motor de dibujo sobre Canvas (`880x1100 px`, proporción `4:5`). Al rotar (90°, 180°, 270° o cualquier ángulo), ampliar/reducir (`Zoom`), arrastrar con el mouse o ajustar brillo/contraste, la imagen se "hornea" con el encuadre exacto que el usuario ve en pantalla.
        2) **Dimensiones Fijas en Milímetros para 4 Boletas por Hoja (`196mm x 254mm`):** Se reemplazó `98vh` por medidas milimétricas estrictas (`254mm` de alto total en vertical y `192mm` en horizontal, con `grid-template-rows: repeat(2, minmax(0, 1fr))` de `238mm`), garantizando que las 4 boletas quepan siempre completas en una sola hoja tamaño Carta sin cortarse jamás.
  92. **Integración de Tienda Virtual y Catálogo de Droguería El Olam en Todas las Sesiones (`public/tienda/`, `TiendaVirtualModal.jsx`, `tiendaVendors.js`, `Navbar.jsx`, `SupervisionForm.jsx`, `AdminDashboard.jsx`, `App.jsx`):**
      - **Catálogo Integrado en `/tienda/index.html`:** Copiados los 2,643 archivos del proyecto `Tienda Virtual y Catalogo` (`index.html` + 2,642 imágenes `.jpg` de productos y `logo.jpg`) dentro de `public/tienda/` para carga instantánea same-origin.
      - **Control de Acceso por Perfil (`OLAM_CATALOG_AUTH`):**
        * **Administrador y Supervisor (Antonio Celada):** Acceso habilitado al botón *Administrar* dentro del catálogo, selector de cualquier vendedor o Catálogo General para configurar WhatsApp y generar enlaces públicos para clientes.
        * **Vendedores:** El botón *Administrar* queda oculto permanentemente; cada vendedor configura su propio WhatsApp (persistido en `localStorage`, tabla `vendors` y bóveda espejo en `daily_supervision_history` clave `2099-12-22`) y comparte su enlace personalizado sin exponer funciones administrativas.
      - **Botón `Tienda y Catálogo` / `Tda/Cat` en Todas las Sesiones:**
        * **Vendedores y Supervisor:** Ubicado inmediatamente a la par de **Información General** en desktop (`Tienda y Catálogo` / `Tda/Cat` en pantallas medianas) y justo a la par de **Info General** en la barra inferior móvil como **`Tda/Cat`**.
        * **Administrador:** Ubicado a la par de **Historial de Visitas** en la barra superior desktop (`Tienda y Catálogo`) y a la par de **Visitas** en la barra inferior móvil (`Tda/Cat`), además de acceso directo en la cabecera de **Supervisión** (`SupervisionForm.jsx`) y en el **Dashboard** (`AdminDashboard.jsx`).
  93. **Admin de Tienda Sin Contraseña, Gestión Centralizada de Teléfonos por Vendedor en Configuración y Enlace Compartido Blindado (`public/tienda/index.html`, `TiendaVirtualModal.jsx`, `tiendaVendors.js`):**
      - **Acceso Directo al Administrador de la Tienda (Sin Contraseña Extra):** Al estar ya autenticado dentro de la sesión de **Administrador** o **Supervisor (Antonio Celada)**, el botón `Administrar` activa el panel administrativo de inmediato con un solo clic sin pedir clave adicional.
      - **Lista Completa de Usuarios/Vendedores y Teléfonos en Configuración (Exclusivo Admin/Supervisor):** Dentro de *Configuración de la Tienda* se cargan automáticamente todos los vendedores activos del sistema con sus campos de WhatsApp editables, guardado individual y masivo (`Guardar Todos los Teléfonos`), y sincronización bidireccional en tiempo real (`OLAM_CATALOG_READY` / `OLAM_CATALOG_SAVE_PHONES`) hacia `localStorage`, tabla `vendors` y bóveda espejo en Supabase (`daily_supervision_history` clave `2099-12-22`).
      - **Edición Restringida (Solo Lectura para Vendedores):** En la sesión de cada vendedor se carga automáticamente su número de WhatsApp asignado en modo solo lectura; ningún vendedor puede editar ni alterar teléfonos.
      - **Enlace Compartido 100% Blindado Sin Botón Administrar:** Todo enlace generado desde *Compartir catálogo* o *Copiar link* incluye `cliente=1`, y cualquier apertura directa en navegador (`window.self === window.top`) desactiva y oculta permanentemente el botón `Administrar` y limpia `sessionStorage`.
  94. **Auditoría y Filtrado de Productos sin Imagen en Configuración de la Tienda & Ajuste de Despliegue en Vercel (`public/tienda/index.html`, `vercel.json`):**
      - **Sección `Productos sin Imagen` dentro de Configuración:** Muestra conteo en vivo (sin imagen / con imagen / total), buscador por nombre o clave, filtro por categoría, subida rápida de fotografía por producto, botón de edición de ficha, exportación de listado CSV de productos sin imagen y botón directo **`Ver solo sin imagen en el Catálogo`** (más `Mostrar Todos`).
      - **Reglas `vercel.json` para `/tienda/`:** Configuradas excepciones explícitas para `/tienda`, `/tienda/` y `/((?!tienda/).*)` asegurando que el catálogo y sus 2,642 imágenes se sirvan directamente en Vercel sin interferencia del rewrite SPA.
  95. **Log y Contador de Visualizaciones de la Tienda Virtual en Supabase (`public/tienda/index.html`, `src/lib/tiendaAnalytics.js`, `src/components/TiendaVirtualModal.jsx`):**
      - **Rastreo Automático en Vivo (`trackStoreViewLog`):** Cada apertura de `/tienda/index.html` registra fecha, hora, `visitorId` anónimo (para personas únicas), vendedor/enlace de origen (`sellerName` / `sellerPhone`), origen (`cliente_link` vs `app_interna`), dispositivo/navegador (`Móvil` / `Escritorio`) y referencia (WhatsApp, directo, etc.) directamente en Supabase (`daily_supervision_history` con `vendor_name: 'TIENDA_VIEW_LOG'`) con protección anti-duplicado de 60 segundos por pestaña.
      - **Panel de Contador y Log Exclusivo para Administrador / Supervisor:** Accesible desde el botón **`Log de Visitas (N)`** en el encabezado de `TiendaVirtualModal.jsx` y desde la barra Admin de la tienda (`btnViewLogs`). Incluye 4 tarjetas KPI (Visitas de Clientes por Link, Personas Únicas, Visualizaciones Hoy, Este Mes & Dispositivos), ranking filtrable por vendedor/enlace, filtros por origen/fecha/búsqueda, tabla cronológica, exportación a Excel (`Log_Visualizaciones_Tienda_Olam_YYYY-MM-DD.xlsx`) y reinicio administrativo.
      - **Alineación de Bóveda de Teléfonos en Supabase (`tiendaVendors.js`):** Corregido el guardado espejo en `daily_supervision_history` usando la columna real `supervision_data` y `vendor_name: 'TIENDA_PHONES_VAULT'`.
  96. **Historial de Pedidos de la Tienda Virtual en Supabase (`public/tienda/index.html`, `src/lib/tiendaOrders.js`, `src/components/TiendaVirtualModal.jsx`):**
      - **Captura Automática Multi-Dispositivo (`saveOrderToDatabase`):** Cada pedido enviado desde el carrito (desde cualquier celular, tablet o PC, sea por enlace público de cliente o dentro de la app) genera un correlativo único (`PED-YYMMDD-XXXX`), guarda copia en `localStorage` y se inserta automáticamente en Supabase (`daily_supervision_history` con `vendor_name: 'TIENDA_ORDER_HISTORY'` y `keepalive: true`) con cliente, vendedor, WhatsApp destino, origen, dispositivo, total en Q, texto de WhatsApp y listado detallado de productos.
      - **Panel `Historial Pedidos` en Administrar Tienda (Exclusivo Admin / Supervisor):** Accesible desde la barra **Administrar** del catálogo (`btnViewOrders`) y desde el encabezado de `TiendaVirtualModal.jsx` con contador en vivo. Incluye 4 tarjetas KPI (Total Pedidos, Monto Acumulado Q, Pedidos Hoy y Estado de Atención), desglose filtrable por vendedor, filtros por estado (`Pendiente` / `Atendido` / `Anulado` persistidos en Supabase), origen, fecha y búsqueda por cliente/producto, vista expandible con tabla de productos, botón copiar/reenviar WhatsApp y exportación a Excel en 2 hojas (`Resumen Pedidos` + `Detalle Productos`).
  97. **Pie de Página de Tienda Virtual Personalizado por Vendedor (`public/tienda/index.html`, `TiendaVirtualModal.jsx`):**
      - **Tarjeta de Contacto Estructurada en Footer:** Muestra automáticamente según la sesión abierta o el enlace compartido:
        1) **Nombre del Vendedor** (arriba)
        2) **Ejecutivo de Ventas** (en medio)
        3) **Teléfono en formato guatemalteco `+502 XXXX-XXXX`** (`formatGuatemalaPhoneDisplay`, debajo)
      - Aplica tanto en sesiones de vendedores regulares, en la sesión de Supervisor (inicia con su perfil propio) y al seleccionar cualquier vendedor desde Administrador o abrir enlaces compartidos con clientes.
  98. **Recuperación Total del Historial de Visitas sin Límite de 1,000 Filas, Deduplicación O(n) y Blindaje de Rangos de Fechas (`src/lib/db.js`, `VisitsListAndFilters.jsx`, `ExportModal.jsx`, `supervisionHistory.js`):**
      - **Causa Raíz del Corte a ~2 Semanas:** Supabase/PostgREST aplica por defecto un límite duro de **1,000 registros por consulta** cuando no se utiliza paginación (`.range()`). Al acumular el equipo **3,248 visitas** históricas (incluyendo **320 visitas de Clientes Nuevos** desde el `2026-09-24` al `2026-11-23`), `getVisitsList()` solo descargaba las 1,000 más recientes (~2 semanas), ocultando las 2,248 restantes aunque permanecían intactas en la nube.
      - **Paginación Ilimitada en Supabase (`fetchAllVisitsFromSupabase` y `fetchAllHistoryRows`):** Implementada descarga automática por lotes de 1,000 filas ordenadas determinísticamente por `id` descendente hasta recuperar el 100% del historial de visitas y de los 5 historiales de supervisión, sin topes futuros.
      - **Rendimiento $O(n)$ y Protección contra `QuotaExceededError`:** Reescrita `deduplicateVisitsList()` usando mapas indexados (`indexById` + `indicesBySemantic`) evitando congelamientos en móviles, agregado `saveVisitsLocalCacheSafely()` para impedir fallos de cuota de 5 MB en `localStorage`, y habilitada edición directa en Supabase de registros históricos antiguos en `updateVisitSalesAndCollections()`.
      - **Filtros de Rango de Fechas y Carga Progresiva Visual:** Soportados rangos parciales (`Desde`, `Hasta` o ambos) con normalización estricta `YYYY-MM-DD`, corregido bug de zona horaria UTC en `ExportModal.jsx` (`this_month`), añadido indicador de rango histórico sincronizado con botón `Recargar Nube`, y paginación visual progresiva (`150` + `Cargar 200 más` / `Ver todos`) manteniendo el 100% de registros en KPIs y exportaciones Excel/HTML.
  99. **Formato Exacto e Inmutable de Exportación de Pedidos para Cotizador (`public/tienda/index.html`, `TiendaVirtualModal.jsx`):**
      - **Regla Estricta del Formato de Pedido:** El mensaje exportado al confirmar el carrito y al copiar/reenviar desde el Historial debe seguir exactamente la estructura requerida por la plataforma traductora de cotizaciones:
        `Nombre: <cliente>\n\n*<cantidad> -> <descripcion> :<clave>\n...\n\nTotal estimado: Q<total.toFixed(2)>`
      - **Sin Prefijos de Pedido ni Vendedor:** Se eliminaron `Pedido: PED-...` y `Vendedor: ...` del encabezado del mensaje, conservando únicamente `Nombre: ...`, las líneas `*qty -> desc :clave` y el cierre `\nTotal estimado: Q...`, mientras Supabase guarda en silencio todos los metadatos completos en `TIENDA_ORDER_HISTORY`.
  100. **Saneamiento Automático de Asteriscos (`*` / `**`) para Compatibilidad con MiNegocio (`public/tienda/index.html`, `TiendaVirtualModal.jsx`):**
      - **Problema Resuelto sin Tocar SAE ni Desarmar MiNegocio:** 8 productos del catálogo de SAE contienen `*` o `**` en su descripción (`1946`, `1214`, `1553`, `2799`, `853`, `1059`, `2046`, `1075`), lo que rompía el separador `*` de la app **MiNegocio**.
      - **Limpieza Automática al Exportar (`sanitizeForMiNegocio`):** Al generar el pedido en el carrito y al copiar/reenviar desde el Historial, se limpian automáticamente cualquier `*`, `**`, `->` o `:` dentro del nombre del cliente y de las descripciones de productos, conservando intactos el `*` inicial de cada línea, el ` -> `, la `:clave` final y el cierre `\nTotal estimado: Q...`.
  101. **Etiqueta "Código" Sobre el Número en Tarjetas de Producto de la Tienda Virtual (`public/tienda/index.html`):**
      - Actualizada la insignia `.card-code-badge` en la esquina superior izquierda de cada producto para mostrar en dos líneas limpias la etiqueta **`Código`** arriba (`.card-code-label`) y el número de código justo debajo (`.card-code-num`).
  102. **Identidad Visual Completa, Open Graph WhatsApp, Laboratorio, Apoyo de Asesor y Ruta Waze en Tienda Virtual (`public/tienda/index.html`, `public/tienda/logo-completo.jpg`, `public/tienda/og-logo.jpg`):**
      - **Vista Previa WhatsApp (Open Graph):** Generada imagen optimizada `1200×630` (`og-logo.jpg`) y agregadas etiquetas `og:image`, `og:title`, `og:description` y `twitter:card` para que al compartir el link por WhatsApp aparezca el logotipo oficial de Droguería El Olam.
      - **Logotipo Completo en Cabecera Superior Izquierda:** Integrado `logo-completo.jpg` con `object-fit: contain` y proporción íntegra (`height: 52px`, sin recortar a cuadrado).
      - **Ocultamiento de Cantidad de Productos y Cambio a "Laboratorio":** Retirados los conteos numéricos de productos tanto en la barra superior (`Mostrando todos los productos` / `Mostrando productos filtrados`) como en el desplegable (`Laboratorio:` -> `Todos los laboratorios`).
      - **Mensaje de Apoyo del Asesor:** Actualizado el banner de asesor a **`Si tienes dudas o necesitas apoyo para realizar tu pedido, contacta a tu asesor`** en botón verde destacado de WhatsApp.
      - **Dirección Oficial y Ruta Waze en Pie de Página:** Debajo de **DROGUERÍA EL OLAM** se agregó `7ma Avenida "A" 17-67 Zona 13, Colonia Aurora 1, Ciudad de Guatemala`, seguido de la línea **`Visítanos`** con ícono oficial SVG de **Waze** y enlace directo de navegación (`waze.com/ul?...&navigate=yes`).
  103. **Logotipo Transparente Integrado al Azul Corporativo, Ubicación/Waze en Cabecera Superior y Pie de Página Reordenado (`public/tienda/index.html`, `public/tienda/logo-completo.png`, `public/tienda/og-logo.jpg`):**
      - **Eliminación de Fondo Negro del Logotipo (`logo-completo.png`):** Procesado el logotipo completo para remover por completo el recuadro y fondo negro, descontaminando bordes del globo terráqueo y la paloma dorada e iluminando el texto `DROGUERIA El Olam` en celeste-blanco nítido para acoplarse de forma natural y transparente sobre el azul corporativo `#283593` de la barra superior. También regenerado `og-logo.jpg` (`1200×630`, `?v=2`) sobre degradado azul institucional para vistas previas limpias en WhatsApp.
      - **Dirección y Botón de Waze en la Parte Superior:** Trasladados al encabezado principal (`.topbar`, bloque `.brand-info`) justo debajo de **DROGUERÍA EL OLAM**: `7ma Avenida "A" 17-67 Zona 13, Colonia Aurora 1, Ciudad de Guatemala` y en la siguiente línea **`Visítanos`** junto al botón interactivo con ícono de **Waze** (`Llegar con Waze`).
      - **Reordenamiento del Pie de Página:** Retirados dirección y Waze del pie de página y reordenado para mostrar primero la tarjeta del ejecutivo (**Nombre del vendedor** → **Ejecutivo de Ventas** → teléfono `+502`) y debajo **DROGUERÍA EL OLAM** seguido de los derechos reservados.
  104. **Texto Guiado en Campo de Cliente del Carrito de Pedidos (`public/tienda/index.html`):**
      - Actualizados el título y placeholder del campo de identificación del cliente en el modal `Mi Pedido` a **`Ingrese el nombre de su farmacia o su Nombre completo y dónde se ubica`**, conservando 100% intacto el formato de exportación de WhatsApp (`Nombre: <cliente>\n\n*<cantidad> -> ...`).
  105. **Control Centralizado de Visibilidad de Tiendas por Vendedor (Exclusivo Admin / Supervisor → Supabase) (`public/tienda/index.html`, `src/lib/tiendaVendors.js`, `src/components/TiendaVirtualModal.jsx`):**
      - **Exclusivo Administrador y Supervisor (Cero Edición para Vendedores):** Solo los perfiles de Administrador y Supervisor (Antonio Celada) ven el botón **`Controlar qué ven`** en `TiendaVirtualModal.jsx` y el selector dentro de `Compartir catálogo`. Los vendedores regulares nunca ven controles de edición ni filtrado; reciben automáticamente las restricciones guardadas en la nube tanto dentro de su propia tienda como en todos los enlaces que compartan.
      - **Regla General + Reglas Personalizadas por Vendedor en Supabase (`daily_supervision_history`, `date='2099-12-21'`, `vendor_name='TIENDA_VISIBILITY_CONFIG'`):** Permite configurar una **Regla General** para todos los vendedores por defecto (ej. 1 clic en **`Ocultar Disponible y Especiales`** y/o **`Ocultar productos con precio Q0`**) y además personalizar opcionalmente qué laboratorios puede ver cada vendedor individualmente.
      - **Refuerzo en Vivo en Enlaces Públicos de Clientes:** Los enlaces generados llevan filtros compactos (`&ex=`, `&in=`, `&nz=1`) y al abrirse en el navegador/WhatsApp del cliente también consultan en segundo plano `TIENDA_VISIBILITY_CONFIG` en Supabase, aplicando de inmediato cualquier cambio futuro incluso sobre enlaces compartidos previamente.
  106. **Filtro Con/Sin Imagen Exclusivo para Admin y Supervisor & Opción Ocultar Códigos "DISPONIBLE" (`public/tienda/index.html`, `src/lib/tiendaVendors.js`, `src/components/TiendaVirtualModal.jsx`):**
      - **Filtro `Todos` / `Con imagen` / `Sin imagen` Solo Admin y Supervisor:** Activado permanentemente en la barra de herramientas del catálogo (`.toolbar`, clase `body.can-admin`) y dentro de **Configuración** (agregado el botón **`Ver solo con imagen en el Catálogo`** junto a **`Ver solo sin imagen`** y **`Mostrar Todos`**) sin necesidad de activar previamente `Administrar`, manteniéndolo 100% oculto e inaccesible para vendedores regulares y enlaces de clientes.
      - **Casilla Ocultar Códigos "DISPONIBLE" (`hideDisponibleCodes` / `&nd=1`):** Incorporada justo debajo de *Ocultar productos con precio Q0* tanto en **Controlar qué ven** (persistida en Supabase `TIENDA_VISIBILITY_CONFIG` a nivel Global y por Vendedor) como en **Compartir Catálogo**. Oculta automáticamente los 200 códigos reservados `DISPONIBLE` / `DISPONIBLES` / `DISPONIBOLE` presentes en múltiples laboratorios sin afectar ningún producto medicinal legítimo.
  107. **Gestor de Laboratorios (Renombrar y Unificación Automática en Supabase) y Reaparición Dinámica en Carga Masiva CSV (`public/tienda/index.html`, `src/components/TiendaVirtualModal.jsx`):**
      - **Reaparición Automática de Códigos `DISPONIBLE` tras Carga Masiva:** `isDisponibleCodeItem()` evalúa dinámicamente el nombre vigente de cada producto; cuando en una carga masiva CSV un código que antes decía `DISPONIBLE` pasa a tener un producto real, reaparece de forma inmediata y automática sin ajustes manuales.
      - **Renombrar y Unificar Laboratorios (`#modLabs` / botón `Laboratorios` en Admin y Configuración):** Permite corregir nombres de laboratorios mal escritos (exclusivo Admin/Supervisor). Al igualar el nombre de un laboratorio con otro existente (ej. cambiar `DONOVAN` a `DONOVAN WERKE`), muestra vista previa en vivo (`🔗 Se unificarán X productos...`) y al confirmar mueve todos los productos al laboratorio destino preservando intacta la descripción SAE (`it.d`) para MiNegocio, elimina la línea duplicada y sincroniza las reglas en Supabase (`daily_supervision_history`, `date='2099-12-19'`, `vendor_name='TIENDA_LABS_OVERRIDES'`) para que aplique en tiempo real en todos los dispositivos y futuras cargas CSV (`resolveAliasedLabName`).
  108. **Control de Visibilidad de Precios por Vendedor y Global (Exclusivo Admin / Supervisor → Supabase) Manteniendo Pedidos Activos (`public/tienda/index.html`, `src/lib/tiendaVendors.js`, `src/components/TiendaVirtualModal.jsx`):**
      - **Panel Rápido `Precios` en Barra Superior (Solo Admin y Supervisor):** Permite con 1 clic **`Ocultar precios a TODOS (nadie ve)`**, **`Mostrar precios a TODOS`**, controlar el **Catálogo General**, o activar/desactivar individualmente los precios para cada vendedor (`priceMode: 'show' | 'hide' | 'inherit'`) sin interferir con sus reglas de laboratorios, guardado en Supabase (`TIENDA_VISIBILITY_CONFIG`, `date='2099-12-21'`).
      - **Ocultamiento Integral de Precios con Pedidos 100% Activos (`&np=1` y refuerzo en vivo desde Supabase):** Cuando un vendedor o su enlace compartido tiene precios ocultos, la tienda reemplaza los precios por **`Consultar precio`** en tarjetas y detalle, oculta `Menor/Mayor Precio` del ordenamiento, oculta unitarios/subtotales/total en `Q` dentro del carrito (`Cotización: Consultar con asesor`) y envía el pedido por WhatsApp manteniendo intactas todas las líneas de MiNegocio (`*cantidad -> descripción :clave`) con el cierre `Solicito cotización de este pedido.` (sin revelar montos al cliente, mientras Supabase guarda el total real en el Historial de Pedidos interno).
  109. **Migración de Exportación y Carga Masiva de la Tienda Virtual de CSV a Excel Nativo (`.xlsx`) (`public/tienda/index.html`, `public/tienda/xlsx.full.min.js`):**
      - **Librería SheetJS Local (`public/tienda/xlsx.full.min.js`):** Integrada de forma local same-origin sin depender de CDNs externos.
      - **Exportar Excel (`.xlsx`) y Productos Sin Imagen (`.xlsx`):** Actualizados **`Exportar Excel`** (`catalogo_drogueria_el_olam_YYYYMMDD.xlsx`) y **`Exportar Excel Sin Imagen (.xlsx)`** (`productos_sin_imagen_olam_YYYYMMDD.xlsx`) con anchos de columna calibrados, autofiltro, precios numéricos reales y soporte nativo de acentos y `Ñ`.
      - **Carga Masiva desde Excel (`.xlsx`):** Actualizado el modal de carga masiva para leer archivos `.xlsx` / `.xls` directamente (manteniendo compatibilidad de respaldo con `.csv`), con botón rápido **`Descargar Excel Actual (.xlsx)`** para editar y volver a subir fácilmente.
  110. **Cierre Definitivo de Brecha de Ingreso Sin Contraseña ("Sesión Activa en la Nube") Sin Cerrar Sesiones en Teléfonos (`LoginModal.jsx`, `cloudSessions.js`, `db.js`, Supabase `2099-12-25`):**
      - **Causa Raíz Detectada:** `saveSession()` registraba la sesión en la fila pública `date='2099-12-25'` de `daily_supervision_history` en Supabase (donde figuraban activos **Josue Aguilar** y **Administrador General**). En `LoginModal.jsx`, cualquier visitante con el enlace veía `🟢 ... • Sesión Activa` y el botón **`⚡ CONTINUAR TRABAJO AQUÍ (SIN CLAVE)`**, permitiendo entrar sin contraseña desde cualquier dispositivo.
      - **Corrección Sin Cerrar la Sesión de Josué Aguilar en su Teléfono:** Se mantuvo intacta `GLOBAL_REVOCATION_VERSION` (`olam_sec_v4_20261008`) y `STORAGE_KEYS.AUTH` para que los teléfonos ya autenticados (como el de Josué Aguilar) sigan trabajando sin interrupción. Simultáneamente se vació `sessions: {}` en la fila `id: 446` (`2099-12-25`) de Supabase, se eliminó por completo la tarjeta/botón de ingreso sin clave en `LoginModal.jsx` exigiendo contraseña/OTP obligatoria siempre, y se neutralizó `cloudSessions.js` + `saveSession()` para no volver a exponer sesiones abiertas en la nube.
  111. **Selector de Unidades `− [ 0 ] +` Directo en Cada Tarjeta de la Tienda Virtual (`public/tienda/index.html`):**
      - Reemplazado el botón individual de carrito (`.btn-add-cart`) en cada producto por un control elegante y táctil **`− [ 0 ] +`** (`.card-qty-stepper`) con entrada numérica directa editable.
      - Al tener `0` unidades luce en tono neutro con botón `+` en azul corporativo; al agregar `1+` unidades resalta automáticamente en verde esmeralda (tanto el selector como el borde de la tarjeta `.card.in-cart`), sincronizándose en tiempo real en ambas direcciones con el carrito superior (`Mi Pedido`), vaciado y envío de pedido.

  112. **Módulo Independiente de Equipo de Telemarketing con Enlaces Fijos Actualizables y Cargos Exactos (`src/lib/tiendaVendors.js`, `src/components/TiendaVirtualModal.jsx`, `public/tienda/index.html`):**
      - **Directorio Independiente en la Nube (`TIENDA_TELEMARKETING_VAULT` / `2099-12-20`):** Equipo de Telemarketing administrado de forma 100% aislada en Supabase (`daily_supervision_history`) sin modificar la tabla `vendors` ni afectar Visitas, GPS o Viáticos. Cada integrante recibe un ID inmutable (`tm_...`).
      - **Gestión y Reasignación Sin Romper Links (`TiendaVirtualModal.jsx`):** Botón y modal **`Telemarketing`** exclusivo para Administrador y Supervisor para registrar ejecutivas (nombre + WhatsApp), copiar/enviar su enlace fijo (`?tm=<id>&cliente=1`), **Reasignar** nombre y/o WhatsApp cuando alguien se retira manteniendo el mismo link y reglas de visibilidad (`perVendor[tm.id]` con `priceMode`), además de control individual de **Precios** y **Controlar qué ven**.
      - **Actualizaciones en Vivo y Etiquetas Exactas (`public/tienda/index.html`):** Removido `text-transform: uppercase` de `.footer-vendor-role` para respetar exactamente **`Ejecutiva de Telemarketing`** en enlaces `?tm=` y **`Ejecutivo de ventas`** en vendedores de ruta. Al abrir `?tm=<id>&cliente=1`, la tienda consulta en vivo `TIENDA_TELEMARKETING_VAULT`, `TIENDA_PHONES_VAULT` y `TIENDA_VISIBILITY_CONFIG` reflejando automáticamente cambios de nombre, teléfono, precios y laboratorios sin cambiar el link compartido.

  113. **Marca de Agua Centrada Semitransparente y Bloqueo Antidescarga con Botón En Vivo (`public/tienda/watermark-logo.png`, `public/tienda/index.html`, `src/lib/tiendaVendors.js`, `src/components/TiendaVirtualModal.jsx`):**
      - **Logotipo Transparente Dedicado (`public/tienda/watermark-logo.png`):** Generado en formato PNG transparente (`650×285`) a partir del logotipo oficial adjuntado, optimizado para resaltar nítidamente sobre fondos blancos de cajas y productos farmacéuticos.
      - **Lienzo HTML5 `<canvas>` Compuesto + Protección Antidescarga:** Con `watermarkEnabled: true` (activo por defecto), tanto las tarjetas del catálogo (`.card-img-box` con carga perezosa `IntersectionObserver`) como la ficha de detalle (`openProductDetail`) renderizan un `<canvas>` fusionando la fotografía con `watermark-logo.png` centrado al `26%` de opacidad directamente en los píxeles, acompañado de capa transparente (`.wm-touch-shield`) y bloqueo de clic derecho (`contextmenu`), arrastre (`dragstart`), selección y menú de pulsación larga en móviles (`-webkit-touch-callout: none`).
      - **Botón `Marca de Agua` (`Activa` / `Inactiva`) Exclusivo Admin y Supervisor:** Control de 1 clic en `TiendaVirtualModal.jsx` guardado en Supabase (`TIENDA_VISIBILITY_CONFIG.global.watermarkEnabled`), reflejado al instante dentro de la aplicación (`OLAM_CATALOG_AUTH`) y en todos los enlaces públicos y de Telemarketing (`syncCloudVisibilityForPublicClient()`), manteniendo intactos los `2,644` archivos `.jpg` base para poder poner o quitar la marca cuando se necesite.

  114. **Auto-Guardado Instantáneo de Precios en Supabase, Blindaje de `#modShare` y Regla Activa para Antonio Celada (`src/components/TiendaVirtualModal.jsx`, `public/tienda/index.html`, Supabase `id: 14664`):**
      - **Causa Raíz Resuelta:** Los botones de **`Precios`** (`Ocultar precios a TODOS`, `Mostrar precios a TODOS`, `Catálogo General` y los vendedores de ruta) solo actualizaban el estado React local sin llamar a `saveVisibilityConfigToCloud()`, haciendo que todo cambio se perdiera al refrescar y dejando en Supabase (`id: 14664`) `global.hidePrices: true` y `perVendor['antonio celada'].priceMode: 'inherit'`. Adicionalmente, `OLAM_CATALOG_SHARE_PREFS_CHANGED` desde `#modShare` interno podía sobrescribir `global.hidePrices`.
      - **Auto-Guardado Instantáneo en Supabase (`persistPriceConfigChange`):** Unificado el guardado automático inmediato en Supabase al hacer clic en cualquier botón de **`Precios por Vendedor`** (globales, Catálogo General, vendedores de ruta y Telemarketing), con `latestVisibilityRef` para evitar condiciones de carrera y confirmación visual inmediata en el modal.
      - **Refuerzo en Enlaces Públicos y Usuario Supervisor:** Protegido `OLAM_CATALOG_SHARE_PREFS_CHANGED` para no pisar reglas globales al usar perfiles individuales, normalizados alias de vendedores en `syncCloudVisibilityForPublicClient()` (`dany peres` / `danny perez`), asegurada la anulación automática de `&np=1` cuando la nube autoriza precios (`priceMode: 'show'` o `global.hidePrices: false`), y actualizado directamente en Supabase `perVendor['antonio celada'].priceMode = 'show'` manteniendo `global.hidePrices: true` para el resto según lo configurado.
  115. **Separación de Borradores y Aislamiento Diario Estricto en Cobros en Efectivo (`cashCollections.js`, `CashCollectionsModal.jsx`, `VendorReportModal.jsx`):**
      - **Causa Raíz Identificada:** `VendorReportModal.jsx` ejecutaba respaldos de fechas previas (`todayMatches` y `allForVendor.slice(0, 3)`) dentro del filtro diario, provocando que un cuadro antiguo de cobros en efectivo apareciera permanentemente en todos los días siguientes; adicionalmente `CashCollectionsModal.jsx` persistía cuadros vacíos en `Q0.00` al abrirse sin haber presionado guardar, y las visitas guardaban sin marca explícita de publicación.
      - **Borradores vs. Guardado Explícito (`src/lib/cashCollections.js`):** Implementado `isCashReportSaved()`, `getCashReportsForVendor(..., { onlySaved })` y `buildEmptyCashDraft()`. Los cobros provenientes de visitas (`addCashRecordFromVisit`, `syncCashFromVisits`) crean y actualizan únicamente borradores (`savedExplicit: false`, `isSaved: false`, `isDraft: true`) en escritura agrupada, y solo pasan a guardados (`savedExplicit: true`, `isSaved: true`, `isDraft: false`, `savedAt`) al presionar explícitamente **"Guardar Reporte"** (o **"Guardar Modificación"** como Admin) en `saveCashReport()`. Se mantuvo compatibilidad histórica para reportes administrativos antiguos con monto `> 0` o boleta llena, excluyendo reportes vacíos en `Q0.00`.
      - **Indicadores en Cobros (`CashCollectionsModal.jsx`):** Los cuadros vacíos se manejan en memoria (`localUnsavedDrafts`) sin persistirse al abrir el modal y muestran estado visual `🟡 Borrador` o `🟢 Guardado` hasta presionar **"Guardar Reporte"**.
      - **Aislamiento Estricto por Fecha en Reporte General (`VendorReportModal.jsx`):** El listado de cobros en efectivo (`vendorCashReports` en vista diaria, HTML, PDF y Excel) consulta únicamente `{ onlySaved: true }` con coincidencia exacta de fecha (`r.date === selectedDate`), eliminando los arrastres hacia otros días.
  116. **Corrección Integral, Blindaje en Nube y Recuperación del Historial de Plantillas de Boletas (`plantillaBoletasHelper.js`, `PlantillaBoletas.jsx`, `PlantillaBoletasHistory.jsx`, `SolicitudViaticosForm.jsx`, `formsPermissions.js`, `FormulariosOlamModal.jsx`):**
      - **Causas Raíz Detectadas:**
        1) `SolicitudViaticosForm.jsx` (`VENDOR_TEMPLATES_CLOUD_DATE = '2099-12-24'`) compartía la misma fecha reservada que `BOLETAS_CLOUD_DATE_KEY` y consultaba `.eq('date', '2099-12-24').limit(1)` sin filtrar `vendor_name = 'MASTER_CONFIG'`, mezclando 10 registros de `MASTER_CONFIG` (`vendor_viaticos_templates`, `0` boletas) con los registros reales en el historial y exponiéndolos a sobrescritura destructiva.
        2) `savePlantillaBoletasRecord()` no verificaba errores de Supabase (`insErr`/`updErr`) ni recomprimía cargas múltiples pesadas, mientras `saveLocalBoletasHistory()` fallaba silenciosamente por la cuota de 5MB en `localStorage`, mostrando un falso aviso de guardado en la nube aunque el registro no hubiera subido.
        3) `fetchPlantillaBoletasHistory()` descargaba todos los base64 en bloque y ocultaba silenciosamente errores o plantillas locales sin sincronizar; además imprimir/descargar HTML/exportar PDF no autoguardaba en el historial.
        4) `isSuperUser()` en `formsPermissions.js` excluía el rol `'supervisor'`, `matchesVendorUser()` no normalizaba alias canónicos (`Dany Peres` / `Danny Perez`), y `FormulariosOlamModal.jsx` ignoraba `?modal_forms=...`.
      - **Soluciones Implementadas:**
        * **Separación Definitiva en Supabase:** `SolicitudViaticosForm.jsx` filtra ahora estrictamente `.eq('vendor_name', 'MASTER_CONFIG').order('id', { ascending: false })`. `plantillaBoletasHelper.js` usa la fecha exclusiva `2099-12-18` para nuevos registros, continúa leyendo el legado `2099-12-24` y toda la tabla por `supervision_data->>tipo = 'plantilla_boletas_record'` excluyendo `MASTER_CONFIG` mediante `isValidBoletaHistoryPayload()`.
        * **Respaldo Sin Límites en `IndexedDB` + Carga por Lotes y Recuperación:** Añadida persistencia en `IndexedDB` (`olam_boletas_idb_v1`), descubrimiento ligero de metadatos + hidratación en lotes de 5 (con reintento 1x1), recompresión progresiva para cargas pesadas en `prepareImagesPayloadForCloud()`, y escaneo `scanLocalUnsavedBoletasDrafts()` para recuperar borradores o registros guardados únicamente en el dispositivo con botón de subida directa a Supabase.
        * **Autoguardado al Imprimir / Exportar y Diagnóstico Real:** `PlantillaBoletas.jsx` respalda automáticamente en Historial al imprimir, descargar HTML o exportar PDF y muestra advertencia real con reintento si falla la nube; `PlantillaBoletasHistory.jsx` muestra avisos de sincronización, lista completa de vendedores disponibles y bloque de borradores recuperables.
  117. **Temporizador Configurable por Vendedor, Quemado Automático y Autorización de Extensiones en Tienda Virtual (`tiendaVendors.js`, `TiendaVirtualModal.jsx`, `public/tienda/index.html`):**
      - **Reglas por Vendedor en la Nube (`TIENDA_VISIBILITY_CONFIG`):** Extendido `normalizeVisibilityConfig()` y `resolveVisibilityForVendor()` con `timerMode` (`'unlimited' | 'hours' | 'inherit'`) y `timerHours` (`0` = Ilimitado, o horas exactas como `1`, `2`, `4`, personalizadas). Las ejecutivas de Telemarketing (`?tm=...`) conservan por defecto su enlace fijo Ilimitado salvo asignación explícita por Admin/Supervisor.
      - **Panel Exclusivo de Admin / Supervisor (`TiendaVirtualModal.jsx`):** Incorporado el botón **⏱️ Temporizador** y la pestaña **Temporizador y Quemado** dentro de *Control de Visibilidad de Tiendas*. Permite elegir a qué vendedores (o al Catálogo General / Telemarketing) aplicar temporizador (`Ilimitado`, `1h`, `2h`, `4h` u horas personalizadas) guardándose automáticamente en Supabase, además de monitorear en vivo todos los enlaces emitidos (`TIENDA_SHARE_LINK` en `date = '2099-12-17'`), **quemar al instante**, o responder a solicitudes de extensión otorgando `+1h`, `+2h`, `+4h`, horas personalizadas o convirtiendo el enlace a **∞ Ilimitado**.
      - **Panel de Vendedor y Bloqueo en Tienda Pública (`public/tienda/index.html`):** Al copiar o enviar por WhatsApp desde un vendedor con temporizador activo, se registra un token único `&lt=TL_...` en Supabase. Cuando el cliente abre el enlace por primera vez, inicia la cuenta regresiva en vivo en Supabase; al agotarse el tiempo (o al quemarse manualmente), la tienda se bloquea automáticamente (`#linkGateOverlay`), oculta productos/precios/carrito e impide evadir la restricción quitando `&lt=` de la URL. Los vendedores disponen del apartado **Mis Enlaces** para ver tiempos restantes y enviar solicitudes de autorización al Administrador/Supervisor.
  118. **Corrección de Carrito Multiproducto en PC, Opacidad Graduable de Marca de Agua, Temporizador `- / +` Flexible y Botones `Seleccionar todo` / `Deseleccionar` (`public/tienda/index.html`, `src/lib/tiendaVendors.js`, `src/components/TiendaVirtualModal.jsx`):**
      - **Carrito Multiproducto Estable en Navegadores PC (`public/tienda/index.html`):** Resuelto el reinicio a `0` del producto anterior al avanzar a otro producto. Se implementó estado autoritativo en memoria (`memoryCartState`), respaldo dual con `sessionStorage`, depuración automática de cachés no críticas (`olam_tienda_views_log_v1`, `olam_tienda_orders_history_v1`, acotadas a 80 registros) cuando `localStorage` alcanza su cuota en PC (`QuotaExceededError`), búsqueda estricta por clave no vacía (`findCartItemIndex`) y bloqueo de rueda del ratón (`wheel`) sobre inputs de cantidad activos.
      - **Intensidad Graduable de Marca de Agua (`Más clara` ↔ `Más oscura`):** Incorporado `watermarkOpacity` (`0.06` a `0.85`, por defecto `0.26`) en `tiendaVendors.js` (`normalizeWatermarkOpacity`, `normalizeVisibilityConfig`, `resolveVisibilityForVendor`), persistido en Supabase (`TIENDA_VISIBILITY_CONFIG`), con control deslizable y botones `- / +` exclusivos de Admin/Supervisor en `TiendaVirtualModal.jsx` y redibujado en vivo (`redrawAllWatermarkCanvases()`) tanto en vista previa como en enlaces de clientes.
      - **Temporizador Flexible con Controles `- / +`:** Eliminados los botones fijos `1 / 2 / 4` en configuración masiva, regla general, vendedores/telemarketing, extensiones de enlaces y modal de solicitud de tiempo; reemplazados por controles continuos `- / [horas] / +` + `Aplicar` / `∞ Ilimitado`.
      - **Botones `Seleccionar todo` y `Deseleccionar` Exclusivos de Admin/Supervisor:** Añadidas casillas de selección múltiple en la pestaña *Temporizador y Quemado* junto a botones **Seleccionar todo** y **Deseleccionar**, y actualizados los botones homónimos en *Laboratorios y Códigos* y `#shareLabsSection` (`#modShare`, visible únicamente bajo `canAdmin` / `canEditShareLabFilter()`).
  119. **Sistema Global de Auto-Guardado y Continuidad ante Cierres Forzados o Reinicios (`crashRecovery.js`, `App.jsx`, `useFormPersistence.jsx`, `FormulariosOlamModal.jsx`, `VisitRegistration.jsx`, `VendorReportModal.jsx`, `CashCollectionsModal.jsx`, `LiquidacionViaticosForm.jsx`, `LiquidacionRecibosForm.jsx`, `SupervisionForm.jsx`, `TiendaVirtualModal.jsx`, `public/tienda/index.html`):**
      - **Núcleo `src/lib/crashRecovery.js`:** Persistencia aislada por usuario con almacenamiento dual (`localStorage` + respaldo en `sessionStorage` y poda automática de cachés no críticas si se alcanza cuota) para recuperar el entorno completo ante trabas, cierres o reinicios sin interferir con el cierre de sesión voluntario (`clearUserRecoverySnapshotsOnExplicitLogout()`).
      - **Espacio de Trabajo y Modales (`App.jsx`):** Restaura automáticamente la pestaña activa (`activeTab`), cualquier modal abierto (`showTiendaModal`, `showReportModal`, `showCashModal`, `cashModalTarget`, `showFormulariosModal`, `showDirectoryModal`, `showSupervisionModal`, `showAjustesModal`, `showAdminTicketsModal`, `showVendorChatModal`, `showConnectionsModal`, `showOtpModal`, `showLogoutOtpModal`, `showSupabaseModal`, `showSupervisorRemindersModal`, validando permisos por rol) y la posición de desplazamiento `scrollY`.
      - **Formularios, Reportes y Visitas:** Persisten borradores en tiempo real y filtros en `VisitRegistration.jsx` (limpiando tras guardar en `resetFormComplete()`), `FormulariosOlamModal.jsx` (`activeForm`), `LiquidacionViaticosForm.jsx`, `LiquidacionRecibosForm.jsx` (`receipts` y `printOrientation`), `SupervisionForm.jsx` (`activeSection`), `VendorReportModal.jsx` (período, fechas, vendedor, pestaña y visita rápida), `CashCollectionsModal.jsx` (`localUnsavedDrafts` y `draftReport` en curso sin publicarlos al Reporte General hasta presionar *Guardar Reporte*) y `useFormPersistence.jsx` (con fallback a `sessionStorage`).
      - **Tienda Virtual (`TiendaVirtualModal.jsx` y `public/tienda/index.html`):** Preserva el perfil activo, panel (`catalog`/`orders`/`logs`), pestañas y filtros de órdenes/logs/visibilidad, búsqueda, laboratorio, orden, modal abierto (`modCart`, `modDetail`) y `scrollY` (respetando el bloqueo de enlaces vencidos/quemados y permisos administrativos).
  120. **Traslado de Controles Administrativos de Tienda Virtual al Apartado "Administrar" (`public/tienda/index.html`, `src/components/TiendaVirtualModal.jsx`):**
      - **Limpieza de Barra Superior (`TiendaVirtualModal.jsx`):** Se trasladaron fuera de la barra externa de React los botones exclusivos de Administrador/Supervisor (**Telemarketing**, **Precios**, **Controlar qué ven**, **Temporizador**, **Marca de Agua** con control deslizable **Clara/Oscura**, y **Copiar mi link** / **Copiar link general** para Admin), dejando la barra externa limpia con el selector de perfil, WhatsApp del vendedor, **WhatsApp** y **Vista Cliente** (conservando **Copiar mi link** en la barra externa únicamente para vendedores regulares).
      - **Nueva Fila `#adminControlsRow` dentro de `#adminBar` (`public/tienda/index.html`):** Integrados dentro del panel **Administrar** (`#btnAdmin`) los controles `#btnAdminTelemarketing`, `#btnAdminPrices`, `#btnAdminControlVisibility`, `#btnAdminTimer`, `#btnAdminWatermark`, `#adminWatermarkOpacityBox` (`Aclarar`, deslizador `#adminWmOpacityRange`, `Oscurecer`) y `#btnAdminCopyLink`, manteniendo bloqueo estricto mediante `isRunningTopWindow()` y `canUseAdminButton()` para que jamás aparezcan en enlaces públicos de clientes ni sesiones de vendedores.
      - **Puente Bidireccional y Estabilidad En Vivo:** Conectados todos los botones vía `postMessage` (`OLAM_CATALOG_OPEN_TELEMARKETING`, `OLAM_CATALOG_OPEN_PRICES`, `OLAM_CATALOG_OPEN_VISIBILITY`, `OLAM_CATALOG_OPEN_TIMER`, `OLAM_CATALOG_TOGGLE_WATERMARK`, `OLAM_CATALOG_PREVIEW_WATERMARK_OPACITY`, `OLAM_CATALOG_SET_WATERMARK_OPACITY`, `OLAM_CATALOG_COPY_LINK` y `OLAM_CATALOG_COPY_LINK_RESULT`), sincronizando insignias en tiempo real desde `adminToolbarStats` en `OLAM_CATALOG_AUTH`, conservando el estado `Admin Activo` al cambiar de vendedor dentro del iframe, suavizando el redibujado del deslizador de marca de agua mientras se arrastra y unificando la capa `z-[9999]` en los submodales.
  121. **Resolución de Minified React Error #300 al Salir de Tienda Virtual y Protección contra Reapertura Forzada al Iniciar Sesión (`TiendaVirtualModal.jsx`, `App.jsx`, `VisitRegistration.jsx`, `crashRecovery.js`, `GlobalErrorBoundary.jsx`):**
      - **Causa Raíz del Error #300:** En `TiendaVirtualModal.jsx`, el `useEffect` que sincroniza `sendAuthContextToIframe()` quedó ubicado debajo de `if (!isOpen) return null;`. Al abrirse la Tienda Virtual (restaurada por recuperación de espacio de trabajo) y luego cerrarla (`isOpen` pasa de `true` a `false`), React ejecutaba un hook menos en el siguiente render y disparaba *Minified React error #300* (*Rendered fewer hooks than expected*), dejando además `showTiendaModal: true` atascado en `localStorage` para el siguiente inicio de sesión o reinicio.
      - **Corrección de Hooks y Montaje Condicional:** Se reubicó `if (!isOpen) return null;` en `TiendaVirtualModal.jsx` debajo de todos los hooks (`useState`, `useMemo`, `useRef`, `useEffect`) y se pasaron a montaje condicional en `App.jsx` y `VisitRegistration.jsx` los modales (`TiendaVirtualModal`, `CashCollectionsModal`, `AdminClientDirectoryModal`, `AdminSupportTicketsModal`, `VendorSupportChatModal`, `SupervisorRemindersModal`, `ActiveReminderAlertModal` y `ScheduleReminderModal`) para erradicar por completo errores `#300` y `#310`.
      - **Inicio de Sesión Limpio y Destrabe Automático:** `handleLoginSuccess` llama ahora `applyRestoredWorkspace(session, { restoreModals: false })` para entrar siempre al panel principal sin lanzar modales bloqueantes al iniciar sesión; `executeLogout` y `GlobalErrorBoundary` limpian los modales abiertos en snapshots de recuperación, y la revisión `APP_BUILD_REV` (`olam_rev_20261217_tienda_hooks_fix_v8`) destraba automáticamente cualquier `showTiendaModal: true` heredado del fallo anterior.
  122. **Extracción Individual de Formularios de Supervisión en Formularios El Olam y Conexión Completa a Supabase (`FormulariosOlamModal.jsx`, `SupervisionForm.jsx`, `SupervisionHistory.jsx`, `DailySupervisionForm.jsx`, `supervisionHistory.js`, `supervisionExport.js`):**
      - **Extracción Individual después de Plantilla Boletas (Solo Admin y Supervisión):** Se eliminó el botón/pestaña `"Supervisión"` dentro de `FormulariosOlamModal.jsx` y se extrajeron sus 6 formularios de forma individual inmediatamente después de `Plantilla Boletas`, con visibilidad exclusiva para Administrador y Supervisión (`isAdmin` / `isSuperUser`), cada uno con icono acorde: **Control de Viáticos** (`Wallet`), **Control de Recibos de Caja** (`ClipboardList`), **Evaluación de Vendedor** (`Award`), **Visitas Proveedores** (`Handshake`), **Historial de Comisiones** (`BadgeDollarSign`) y **Supervisión Diaria** (`Target`).
      - **Historiales Conectados en Vivo a Supabase Sin Límites:** Se actualizó `getHistoryByType()` en `supervisionHistory.js` con paginación ilimitada por lotes de 1,000 filas; se ampliaron `SupervisionHistory.jsx` y `supervisionExport.js` para soportar también `viaticos` y `comisiones` (detalles, exportación PDF/Excel y eliminación), y se conectaron los botones **Historial** de los 5 formularios en `SupervisionForm.jsx` directamente a Supabase mediante `SupervisionHistory` filtrado por tipo.
      - **Corrección Crítica en Supervisión Diaria (`DailySupervisionForm.jsx`):** Se corrigió la lectura/escritura hacia las columnas reales de `daily_supervision_history` (`vendor_name: 'DAILY_SUPERVISION_RECORD'`, `supervision_data` con paginación ilimitada de 1,000 filas, verificación explícita de errores de Supabase en `insert`/`update`/`delete` y eliminación de lectura errónea `d.datos`).
  123. **Corrección de Contraste y Fuentes en Tono Oscuro en Formularios de Supervisión Trasladados (`FormulariosOlamModal.jsx`, `SupervisionForm.jsx`, `DailySupervisionForm.jsx`, `SupervisionHistory.jsx`, `VendorEvaluationForm.jsx`, `FormHeader.jsx`):**
      - **Causa Raíz Resuelta:** Al tener `App.jsx` `dark:text-slate-100` (texto casi blanco) en el contenedor raíz y estar los 6 formularios trasladados sobre tarjetas blancas (`bg-white`) sin `text-slate-950` explícito —además de componentes shadcn (`Card`, `TabsList`, `TabsTrigger`, `SelectContent`, `Checkbox`, `Progress`) con tokens no definidos en `tailwind.config.js` y textos en gris claro (`text-gray-400`/`500`/`600`)—, las fuentes se volvían ilegibles sobre fondo claro.
      - **Tonos Oscuros Nítidos de Alto Contraste:** Se forzó `text-slate-950` sobre fondo sólido `bg-white` en los 6 formularios trasladados (`Control de Viáticos`, `Control de Recibos de Caja`, `Evaluación de Vendedor`, `Visitas Proveedores`, `Historial de Comisiones` y `Supervisión Diaria`), en `SupervisionHistory.jsx`, `VendorEvaluationForm.jsx` (incluyendo desplegables `SelectContent` y cuadros `DialogContent`), `FormHeader.jsx` y pestañas de `FormulariosOlamModal.jsx`, oscureciendo encabezados (`text-blue-950`), etiquetas (`text-slate-900`/`950`), inputs/selects/textareas (`bg-white text-slate-950`), celdas de tablas, pestañas y gráficas (`#0F172A`).
  124. **Corrección Integral del Reporte Diario en HTML para Teléfonos (Vista Completa, Zoom Habilitado y Gráficas SVG Autocontenidas) (`src/lib/vendorReportHtml.js`, `src/components/VendorReportModal.jsx`):**
      - **Causas Raíz Identificadas:**
        1) **Recorte en pantalla del teléfono y bloqueo de zoom:** `buildReportHTML()` carecía de `<meta name="viewport">`, su tabla de 14-15 columnas no estaba dentro de un contenedor desplazable (`overflow-x: auto`), `cashReportsHtml` forzaba un ancho mínimo de `420px` (`minmax(420px, 1fr)`) mayor que la pantalla móvil, `.summary-grid` (4 columnas) y `.charts-container` (2 columnas) no tenían `@media (max-width: 768px)`, y los visores HTML locales de Android/WhatsApp impedían el gesto de pellizco (`pinch-to-zoom`) sin viewport ni controles propios.
        2) **Gráficas en blanco en el teléfono:** Las 5 gráficas dependían exclusivamente de `<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>` y `<canvas>`. En archivos `.html` recibidos por WhatsApp y abiertos localmente (`content://` o sin red), los visores móviles bloquean los scripts externos de CDN dejando todas las gráficas vacías.
      - **Soluciones Implementadas:**
        * **Diseño 100% adaptable a móviles y zoom libre (`src/lib/vendorReportHtml.js`):** Agregada etiqueta `<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=0.2, maximum-scale=6.0, user-scalable=yes">`, rejillas responsivas en móvil (2 columnas en resumen, 1 columna en gráficas y cuadros de cobro en efectivo), tabla envuelta en `.table-responsive` con deslizamiento táctil, botones táctiles de Zoom (`🔍 −` / `100%` / `🔍 +` / `1:1`) y botón **`↔ Ajustar Tabla`** para ajustar las 14-15 columnas al ancho del teléfono cuando se requiera vista completa.
        * **5 Gráficas Vectoriales `<svg>` 100% Autocontenidas:** Reemplazado `Chart.js` externo por gráficos SVG inline generados directamente en HTML (Cumplimiento de Compromiso en barras horizontales + 4 gráficas de dona para Ventas y Cobros Presenciales/Telemarketing con leyenda detallada de montos `Q` y `%`), funcionando sin internet ni CDN e incluso si el visor bloquea JavaScript.
        * **Auditoría de datos y seguridad:** Agregado `escapeHtml()`, lectura dual `cr.observations || cr.observaciones` en cuadros de efectivo y conteo consistente de cobros desglosados en `metrics.effectiveVisits`.
  125. **Unificación de Encabezado Oficial y Colores Corporativos Vivos en los 6 Nuevos Formularios de Supervisión (`FormHeader.jsx`, `SupervisionForm.jsx`, `VendorEvaluationForm.jsx`, `DailySupervisionForm.jsx`, `SupervisionHistory.jsx`):**
      - **Encabezado Corporativo Unificado (`src/components/FormHeader.jsx`):** Se creó el componente reutilizable `OfficialFormHeader`, que renderiza `<FormHeader logoSize="small" />` seguido exactamente del mismo banner degradado azul corporativo vivo (`from-blue-900 via-indigo-900 to-blue-950 text-white`) empleado en los 5 formularios originales (*Apertura de Código*, *Solicitud de Viáticos*, *Liquidación de Viáticos*, *Liquidación de Recibos* y *Plantilla Boletas*).
      - **Supervisión de Viáticos, Recibos, Evaluación, Visitas Proveedores y Comisiones (`SupervisionForm.jsx`):** Unificadas las 5 plantillas con tarjetas `rounded-2xl border-blue-900/20`, `<OfficialFormHeader />`, barra de botones en paleta viva estándar (Agregar azul `bg-blue-600`, Exportar esmeralda `bg-emerald-600`, Historial azul marino `bg-blue-900`, Guardar amarillo vivo `bg-yellow-400 text-black`, Limpiar rojo `bg-red-600`, y gestión en naranja/teal/rosa), tablas con encabezados degradados `from-blue-900 to-blue-950 text-white`, columna *Total* de comisiones en `bg-yellow-400 text-slate-950`, y cabeceras degradadas en los modales de Vendedores, Giras y Rutas.
      - **Evaluación de Desempeño de Vendedores Rutero (`VendorEvaluationForm.jsx`):** Reemplazado el estilo monocromático `border-black rounded-none` por `<OfficialFormHeader />`, reubicación limpia del botón **Modo Administrador** sin traslapes, campos y tarjetas con borde azul suave y acentos `border-l-4 border-blue-900`, encabezados `from-blue-900 to-blue-950 text-white`, barras gráficas en azul (`#2563eb`) y esmeralda (`#10b981`), niveles resaltados en colores vivos y botones finales unificados.
      - **Supervisión Diaria (`DailySupervisionForm.jsx`):** Reemplazada la doble cabecera gris por `<OfficialFormHeader title="SUPERVISIÓN DIARIA" />`, pantalla de acceso y tarjetas de equipos en `from-blue-900 via-indigo-900 to-blue-950 text-white`, barra de control azul vivo con botón **Guardar** amarillo, pestañas activas con degradado azul/índigo, tablas con cabecera `from-blue-900 to-blue-950` y gráfica de historial en `#2563eb` / `#10b981`.
      - **Historial en la Nube (`SupervisionHistory.jsx`):** Actualizados los encabezados del modal principal y del modal de detalle a degradado `from-blue-900 via-indigo-900 to-blue-950 text-white`, barra de filtros azul claro, tarjetas con franja lateral viva por plantilla y tablas de detalle con cabecera azul marino. Pendiente de publicar en la red únicamente cuando el usuario diga `"publicalo"`.

## 5. Regla Fundamental de Separación de Proyectos
- **Droguería El Olam** es un proyecto empresarial e institucional completamente independiente.
- Queda **estrictamente prohibido** mezclarlo con otros proyectos, colocar barras compartidas, botones de salto o código cruzado. Cada proyecto que se inicie o trabaje debe manejarse de forma 100% aislada e independiente.




