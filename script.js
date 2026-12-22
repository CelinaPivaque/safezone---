
document.addEventListener("DOMContentLoaded", async function () {

    // ==========================================
    // 1. CONEXIÓN CON SUPABASE
    // ==========================================


    const SUPABASE_URL = "https://lgbymzslscuxspjihrag.supabase.co";

    // Pega aquí tu misma clave PUBLICABLE de Supabase.
    // No uses una clave secreta ni service_role.
    const SUPABASE_KEY = "sb_publishable_ME8pAyE_PV9QD7qm_irYGQ_ZvHLB1dp";

    const ID_ADMINISTRADOR = "999874df-b47d-457b-aac3-580e04f491cd";

    const supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );


    // ==========================================
    // 2. ELEMENTOS DEL HTML
    // ==========================================

    const paginaPublica = document.getElementById("paginaPublica");
    const pantallaLogin = document.getElementById("pantallaLogin");
    const panelAdministrador = document.getElementById("panelAdministrador");

    const btnMostrarLogin = document.getElementById("btnMostrarLogin");
    const btnVolver = document.getElementById("btnVolver");
    const btnSalir = document.getElementById("btnSalir");

    const formulario = document.getElementById("formReporte");
    const formularioLogin = document.getElementById("formLogin");

    const mensaje = document.getElementById("mensaje");
    const mensajeLogin = document.getElementById("mensajeLogin");

    const tablaReportes = document.getElementById("tablaReportes");

    let reportes = [];


    // ==========================================
    // 3. FUNCIONES GENERALES
    // ==========================================

    function fechaActual() {
        const hoy = new Date();

        const anio = hoy.getFullYear();
        const mes = String(hoy.getMonth() + 1).padStart(2, "0");
        const dia = String(hoy.getDate()).padStart(2, "0");

        return `${anio}-${mes}-${dia}`;
    }

    function formatearFecha(fecha) {
        if (!fecha) return "Pendiente";

        const partes = fecha.split("-");

        if (partes.length !== 3) return fecha;

        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    function mostrarPublica() {
        paginaPublica.hidden = false;
        pantallaLogin.hidden = true;
        panelAdministrador.hidden = true;
    }

    function mostrarLogin() {
        paginaPublica.hidden = true;
        pantallaLogin.hidden = false;
        panelAdministrador.hidden = true;
    }

    function mostrarPanel() {
        paginaPublica.hidden = true;
        pantallaLogin.hidden = true;
        panelAdministrador.hidden = false;
    }

    function mostrarMensaje(elemento, texto, tipo = "error") {
        if (!elemento) return;

        elemento.textContent = texto;
        elemento.style.color =
            tipo === "exito" ? "#16803c" : "#c0392b";
    }

    function limpiarMensaje(elemento) {
        if (elemento) {
            elemento.textContent = "";
        }
    }


    // ==========================================
    // 4. NAVEGACIÓN ENTRE PANTALLAS
    // ==========================================

    btnMostrarLogin.addEventListener("click", function () {
        limpiarMensaje(mensajeLogin);
        mostrarLogin();
    });

    btnVolver.addEventListener("click", function () {
        limpiarMensaje(mensajeLogin);
        mostrarPublica();
    });


    // ==========================================
    // 5. FECHA AUTOMÁTICA DEL FORMULARIO
    // ==========================================

    const campoFecha = document.getElementById("fecha");

    if (campoFecha) {
        campoFecha.value = fechaActual();
    }


    // ==========================================
    // 6. REGISTRAR REPORTES EN SUPABASE
    // ==========================================

    formulario.addEventListener("submit", async function (evento) {

        evento.preventDefault();

        const botonEnviar = formulario.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        if (botonEnviar) {
            botonEnviar.disabled = true;
        }

        mostrarMensaje(mensaje, "Registrando reporte...");

        const archivoFotografia =
            document.getElementById("fotografia").files[0];

        const nuevoReporte = {

            codigo: "SZ-" + Date.now(),

            responsable:
                document.getElementById("responsable").value.trim(),

            curso:
                document.getElementById("curso").value,

            area:
                document.getElementById("area").value,

            tipo:
                document.getElementById("tipo").value,

            ubicacion:
                document.getElementById("ubicacion").value.trim(),

            fecha_registro:
                campoFecha.value || fechaActual(),

            prioridad:
                document.getElementById("prioridad").value,

            descripcion:
                document.getElementById("descripcion").value.trim(),

            fotografia:
                archivoFotografia
                    ? archivoFotografia.name
                    : "Sin fotografía",

            estado: "Pendiente",

            fecha_solucion: null
        };

        try {

            const { error } = await supabaseClient
                .from("reportes")
                .insert([nuevoReporte]);

            if (error) {
                throw error;
            }

            mostrarMensaje(
                mensaje,
                "¡Reporte registrado correctamente!",
                "exito"
            );

            formulario.reset();

            campoFecha.value = fechaActual();

        } catch (error) {

            console.error("Error al registrar:", error);

            mostrarMensaje(
                mensaje,
                "No se pudo registrar el reporte. Verifica tu conexión e inténtalo nuevamente."
            );

        } finally {

            if (botonEnviar) {
                botonEnviar.disabled = false;
            }
        }
    });


    // ==========================================
    // 7. INICIAR SESIÓN DEL ADMINISTRADOR
    // ==========================================

    formularioLogin.addEventListener("submit", async function (evento) {

        evento.preventDefault();

        limpiarMensaje(mensajeLogin);

        const correo = document.getElementById("usuarioAdmin").value.trim();
        const clave = document.getElementById("claveAdmin").value;

        mostrarMensaje(mensajeLogin, "Verificando acceso...");

        const botonLogin = formularioLogin.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        if (botonLogin) {
            botonLogin.disabled = true;
        }

        try {

            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: correo,
                password: clave
            });

            if (error) {
                throw error;
            }

            if (data.user.id !== ID_ADMINISTRADOR) {

                await supabaseClient.auth.signOut();

                mostrarMensaje(
                    mensajeLogin,
                    "Esta cuenta no tiene permisos de administrador."
                );

                return;
            }

            formularioLogin.reset();

            mostrarPanel();

            await cargarReportes();

        } catch (error) {

            console.error("Error de inicio de sesión:", error);

            mostrarMensaje(
                mensajeLogin,
                "Correo o contraseña incorrectos. Inténtalo nuevamente."
            );

        } finally {

            if (botonLogin) {
                botonLogin.disabled = false;
            }
        }
    });


    // ==========================================
    // 8. CERRAR SESIÓN
    // ==========================================

    btnSalir.addEventListener("click", async function () {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("No se pudo cerrar la sesión.");
            return;
        }

        reportes = [];

        mostrarPublica();
    });


    // ==========================================
    // 9. CARGAR REPORTES DESDE SUPABASE
    // ==========================================

    async function cargarReportes() {

        try {

            const { data, error } = await supabaseClient
                .from("reportes")
                .select("*")
                .order("creado_en", { ascending: false });

            if (error) {
                throw error;
            }

            reportes = data || [];

            mostrarReportes();
            actualizarEstadisticas();

        } catch (error) {

            console.error("Error al cargar reportes:", error);

            alert(
                "No se pudieron cargar los reportes. Verifica la conexión con Supabase."
            );
        }
    }


    // ==========================================
    // 10. MOSTRAR REPORTES EN LA TABLA
    // ==========================================

    function mostrarReportes() {

        if (!tablaReportes) return;

        let cuerpoTabla = tablaReportes.querySelector("tbody");

        if (!cuerpoTabla) {
            cuerpoTabla = document.createElement("tbody");
            tablaReportes.appendChild(cuerpoTabla);
        }

        cuerpoTabla.replaceChildren();

        if (reportes.length === 0) {

            const fila = document.createElement("tr");
            const celda = document.createElement("td");

            celda.colSpan = 11;
            celda.textContent = "No existen reportes registrados.";

            fila.appendChild(celda);
            cuerpoTabla.appendChild(fila);

            return;
        }

        reportes.forEach(function (reporte) {

            const fila = document.createElement("tr");

            function agregarCelda(valor) {

                const celda = document.createElement("td");

                celda.textContent =
                    valor !== null && valor !== undefined && valor !== ""
                        ? valor
                        : "—";

                fila.appendChild(celda);
            }

            agregarCelda(reporte.codigo);
            agregarCelda(reporte.responsable);
            agregarCelda(reporte.curso);
            agregarCelda(reporte.area);
            agregarCelda(reporte.tipo);
            agregarCelda(reporte.ubicacion);
            agregarCelda(reporte.prioridad);
            agregarCelda(formatearFecha(reporte.fecha_registro));
            agregarCelda(formatearFecha(reporte.fecha_solucion));

            // Estado del reporte
            const celdaEstado = document.createElement("td");

            celdaEstado.textContent = reporte.estado || "Pendiente";

            fila.appendChild(celdaEstado);

            // Selector para actualizar el estado
            const celdaActualizar = document.createElement("td");

            const selector = document.createElement("select");

            const estados = [
                "Pendiente",
                "En revisión",
                "Solucionado"
            ];

            estados.forEach(function (estado) {

                const opcion = document.createElement("option");

                opcion.value = estado;
                opcion.textContent = estado;

                selector.appendChild(opcion);
            });

            selector.value = reporte.estado || "Pendiente";

            selector.addEventListener("change", async function () {

                await actualizarEstado(
                    reporte.id,
                    selector.value
                );

            });

            celdaActualizar.appendChild(selector);
            fila.appendChild(celdaActualizar);

            cuerpoTabla.appendChild(fila);
        });
    }


    // ==========================================
    // 11. ACTUALIZAR ESTADO DEL REPORTE
    // ==========================================

    async function actualizarEstado(id, nuevoEstado) {

        try {

            const reporteActual = reportes.find(
                reporte => reporte.id === id
            );

            let fechaSolucion = null;

            if (nuevoEstado === "Solucionado") {

                fechaSolucion =
                    reporteActual.fecha_solucion || fechaActual();
            }

            const { error } = await supabaseClient
                .from("reportes")
                .update({
                    estado: nuevoEstado,
                    fecha_solucion: fechaSolucion
                })
                .eq("id", id);

            if (error) {
                throw error;
            }

            alert("Estado actualizado correctamente.");

            await cargarReportes();

        } catch (error) {

            console.error("Error al actualizar:", error);

            alert(
                "No se pudo actualizar el estado. Verifica los permisos de administrador."
            );

            await cargarReportes();
        }
    }


    // ==========================================
    // 12. ACTUALIZAR ESTADÍSTICAS
    // ==========================================

    function actualizarEstadisticas() {

        const total = reportes.length;

        const pendientes = reportes.filter(
            reporte => reporte.estado === "Pendiente"
        ).length;

        const revision = reportes.filter(
            reporte =>
                reporte.estado === "En revisión" ||
                reporte.estado === "Revision" ||
                reporte.estado === "Revisión"
        ).length;

        const solucionados = reportes.filter(
            reporte => reporte.estado === "Solucionado"
        ).length;

        document.getElementById("total").textContent = total;
        document.getElementById("pendientes").textContent = pendientes;
        document.getElementById("revision").textContent = revision;
        document.getElementById("solucionados").textContent = solucionados;

        const porcentajePendiente =
            total > 0 ? (pendientes / total) * 100 : 0;

        const porcentajeRevision =
            total > 0 ? (revision / total) * 100 : 0;

        const porcentajeSolucionado =
            total > 0 ? (solucionados / total) * 100 : 0;

        document.getElementById("barraPendiente").style.width =
            porcentajePendiente + "%";

        document.getElementById("barraRevision").style.width =
            porcentajeRevision + "%";

        document.getElementById("barraSolucionado").style.width =
            porcentajeSolucionado + "%";

        document.getElementById("porcentajePendiente").textContent =
            Math.round(porcentajePendiente) + "%";

        document.getElementById("porcentajeRevision").textContent =
            Math.round(porcentajeRevision) + "%";

        document.getElementById("porcentajeSolucionado").textContent =
            Math.round(porcentajeSolucionado) + "%";
    }


    // ==========================================
    // 13. VERIFICAR SESIÓN AL ABRIR LA PÁGINA
    // ==========================================

    const { data: sesionData, error: errorSesion } =
        await supabaseClient.auth.getSession();

    if (errorSesion) {
        console.error("Error al verificar sesión:", errorSesion);
        mostrarPublica();
        return;
    }

    const usuarioActual = sesionData.session?.user;

    if (usuarioActual && usuarioActual.id === ID_ADMINISTRADOR) {

        mostrarPanel();

        await cargarReportes();

    } else {

        if (usuarioActual) {
            await supabaseClient.auth.signOut();
        }

        mostrarPublica();
    }

});
