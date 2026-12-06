
// AUTENTICACION
const formulario = document.getElementById("formLogin");
const botonRegistro = document.getElementById("btnRegistro");
const mensajeLogin = document.getElementById("mensaje");

if (formulario) {
    formulario.addEventListener("submit", async (e) => {
        e.preventDefault();

        try {
            const correo = document.getElementById("correo").value;
            const password = document.getElementById("password").value;

            const credencial = await auth.signInWithEmailAndPassword(correo, password);

            const perfil = await db.collection("usuarios")
                .doc(credencial.user.uid).get();

            if (!perfil.exists || perfil.data().activo !== true) {
                await auth.signOut();
                throw new Error("Tu cuenta está desactivada o no tiene un perfil autorizado.");
            }

            window.location.href = "dashboard.html";

        } catch (error) {
            mensajeLogin.textContent = "Error: " + error.message;
        }
    });
}

if (botonRegistro) {
    botonRegistro.addEventListener("click", async () => {
        const correo = document.getElementById("correo").value;
        const password = document.getElementById("password").value;

        if (!correo || password.length < 6) {
            mensajeLogin.textContent =
                "Ingresa un correo y una contraseña de mínimo 6 caracteres.";
            return;
        }

        try {
            await auth.createUserWithEmailAndPassword(correo, password);
            window.location.href = "dashboard.html";
        } catch (error) {
            mensajeLogin.textContent = "Error: " + error.message;
        }
    });
}

// CERRAR SESION
const cerrarSesion = document.getElementById("cerrarSesion");

if (cerrarSesion) {
    cerrarSesion.addEventListener("click", async (e) => {
        e.preventDefault();
        await auth.signOut();
        window.location.href = "login.html";
    });
}

// CONTROL DE SESION EN PAGINAS PRIVADAS
const paginaPrivada = [
    "dashboard.html",
    "productos.html",
    "inventario.html",
    "ventas.html",
    "reportes.html",
    "usuarios.html",
    "movimientos.html",
    "proveedores.html"
].some(pagina => window.location.pathname.endsWith("/" + pagina));

if (paginaPrivada) {
    auth.onAuthStateChanged(usuario => {
        if (!usuario) {
            window.location.replace("login.html");
        }
    });
}

// GESTION DE PRODUCTOS
const formProducto = document.getElementById("formProducto");

if (formProducto) {
    const coleccion = db.collection("productos");
    const tabla = document.getElementById("tablaProductos");
    const mensaje = document.getElementById("mensaje");
    const buscar = document.getElementById("buscar");

    let productos = [];
    let editando = null;

    function mostrarProductos() {
        const filtro = buscar.value.toLowerCase();

        const filtrados = productos.filter(p =>
            (p.nombre || "").toLowerCase().includes(filtro) ||
            (p.categoria || "").toLowerCase().includes(filtro)
        );

        tabla.innerHTML = "";

        if (filtrados.length === 0) {
            tabla.innerHTML =
                '<tr><td colspan="6">No hay productos registrados.</td></tr>';
            return;
        }

        filtrados.forEach(p => {
            const fila = document.createElement("tr");

            const valores = [
                p.nombre || "",
                p.categoria || "",
                "$" + Number(p.precio || 0).toLocaleString("es-CO"),
                p.stock ?? 0,
                Number(p.stock || 0) <= Number(p.stockMinimo || 0)
                    ? "Stock bajo"
                    : "Disponible"
            ];

            valores.forEach(valor => {
                const celda = document.createElement("td");
                celda.textContent = valor;
                fila.appendChild(celda);
            });

            const acciones = document.createElement("td");

            const editar = document.createElement("button");
            editar.textContent = "Editar";
            editar.addEventListener("click", () => editarProducto(p));

            const eliminar = document.createElement("button");
            eliminar.textContent = "Eliminar";
            eliminar.style.background = "#b42318";
            eliminar.addEventListener("click", () => eliminarProducto(p.id));

            acciones.append(editar, eliminar);
            fila.appendChild(acciones);
            tabla.appendChild(fila);
        });
    }

    function editarProducto(p) {
        editando = p.id;

        document.getElementById("productoId").value = p.id;
        document.getElementById("nombre").value = p.nombre || "";
        document.getElementById("categoria").value = p.categoria || "";
        document.getElementById("precio").value = p.precio || 0;
        document.getElementById("stock").value = p.stock || 0;
        document.getElementById("stockMinimo").value = p.stockMinimo || 0;

        document.getElementById("tituloFormulario").textContent =
            "Editar producto";

        document.getElementById("btnGuardar").textContent =
            "Actualizar producto";

        document.getElementById("btnCancelar").hidden = false;
        window.scrollTo(0, 0);
    }

    function limpiarFormulario() {
        formProducto.reset();
        editando = null;

        document.getElementById("productoId").value = "";
        document.getElementById("tituloFormulario").textContent =
            "Registrar producto";

        document.getElementById("btnGuardar").textContent =
            "Guardar producto";

        document.getElementById("btnCancelar").hidden = true;
    }

    formProducto.addEventListener("submit", async (e) => {
        e.preventDefault();

        const datos = {
            nombre: document.getElementById("nombre").value.trim(),
            categoria: document.getElementById("categoria").value.trim(),
            precio: Number(document.getElementById("precio").value),
            stock: Number(document.getElementById("stock").value),
            stockMinimo: Number(document.getElementById("stockMinimo").value),
            activo: true,
            actualizadoEn: firebase.firestore.FieldValue.serverTimestamp()
        };

        if (
            !datos.nombre ||
            !datos.categoria ||
            !Number.isFinite(datos.precio) ||
            datos.precio <= 0 ||
            !Number.isInteger(datos.stock) ||
            datos.stock < 0 ||
            !Number.isInteger(datos.stockMinimo) ||
            datos.stockMinimo < 0
        ) {
            mensaje.textContent = "Revisa los datos ingresados.";
            return;
        }

        try {
            if (editando) {
                await coleccion.doc(editando).update(datos);
                mensaje.textContent = "Producto actualizado correctamente.";
            } else {
                datos.creadoEn =
                    firebase.firestore.FieldValue.serverTimestamp();

                await coleccion.add(datos);
                mensaje.textContent = "Producto registrado correctamente.";
            }

            limpiarFormulario();

        } catch (error) {
            mensaje.textContent = "Error al guardar: " + error.message;
        }
    });

    async function eliminarProducto(id) {
        if (!confirm("¿Deseas eliminar este producto?")) return;

        try {
            await coleccion.doc(id).delete();
            mensaje.textContent = "Producto eliminado correctamente.";
        } catch (error) {
            mensaje.textContent = "Error al eliminar: " + error.message;
        }
    }

    document.getElementById("btnCancelar").addEventListener(
        "click", limpiarFormulario
    );

    buscar.addEventListener("input", mostrarProductos);

    coleccion.onSnapshot(snapshot => {
        productos = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        mostrarProductos();

    }, error => {
        mensaje.textContent = "Error al consultar productos: " + error.message;
    });
}

// MODULO DE INVENTARIO
const tablaInventario = document.getElementById("tablaInventario");

if (tablaInventario) {
    const buscarInventario = document.getElementById("buscarInventario");
    let listaInventario = [];

    function mostrarInventario() {
        const filtro = buscarInventario.value.toLowerCase();

        const filtrados = listaInventario.filter(p =>
            (p.nombre || "").toLowerCase().includes(filtro) ||
            (p.categoria || "").toLowerCase().includes(filtro)
        );

        tablaInventario.innerHTML = "";

        filtrados.forEach(p => {
            const fila = document.createElement("tr");
            const stock = Number(p.stock || 0);
            const minimo = Number(p.stockMinimo || 0);

            let estado = "Disponible";

            if (stock === 0) {
                estado = "Agotado";
            } else if (stock <= minimo) {
                estado = "Stock bajo";
            }

            [p.nombre, p.categoria, stock, minimo, estado].forEach(valor => {
                const celda = document.createElement("td");
                celda.textContent = valor ?? "";
                fila.appendChild(celda);
            });

            tablaInventario.appendChild(fila);
        });

        if (filtrados.length === 0) {
            tablaInventario.innerHTML =
                '<tr><td colspan="5">No se encontraron productos.</td></tr>';
        }

        document.getElementById("totalProductos").textContent =
            listaInventario.length;

        document.getElementById("stockBajo").textContent =
            listaInventario.filter(p =>
                Number(p.stock || 0) > 0 &&
                Number(p.stock || 0) <= Number(p.stockMinimo || 0)
            ).length;

        document.getElementById("agotados").textContent =
            listaInventario.filter(p => Number(p.stock || 0) === 0).length;
    }

    buscarInventario.addEventListener("input", mostrarInventario);

    db.collection("productos").onSnapshot(snapshot => {
        listaInventario = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        mostrarInventario();

    }, error => {
        document.getElementById("mensajeInventario").textContent =
            "Error al consultar inventario: " + error.message;
    });
}

// ======================================
// MODULO DE VENTAS
// ======================================

const selectorVenta = document.getElementById("productoVenta");

if (selectorVenta) {

    const cantidadVenta = document.getElementById("cantidadVenta");
    const botonAgregar = document.getElementById("agregarProductoVenta");
    const botonRegistrar = document.getElementById("registrarVenta");
    const tablaCarrito = document.getElementById("carritoVenta");
    const totalVenta = document.getElementById("totalVenta");
    const mensajeVenta = document.getElementById("mensajeVenta");

    let productosVenta = [];
    let carrito = [];

    function mostrarMensaje(texto) {
        mensajeVenta.textContent = texto;
    }

    function cargarSelector() {
        selectorVenta.innerHTML = '<option value="">Selecciona un producto</option>';

        productosVenta
            .filter(p => p.activo !== false)
            .forEach(p => {
                const opcion = document.createElement("option");
                opcion.value = p.id;
                opcion.textContent =
                    `${p.nombre} - $${Number(p.precio).toLocaleString("es-CO")} (Stock: ${p.stock})`;
                selectorVenta.appendChild(opcion);
            });
    }

    function mostrarCarrito() {
        tablaCarrito.innerHTML = "";
        let total = 0;

        if (carrito.length === 0) {
            tablaCarrito.innerHTML =
                '<tr><td colspan="5">No hay productos agregados.</td></tr>';
        }

        carrito.forEach((item, indice) => {
            const subtotal = item.precio * item.cantidad;
            total += subtotal;

            const fila = document.createElement("tr");

            [
                item.nombre,
                "$" + item.precio.toLocaleString("es-CO"),
                item.cantidad,
                "$" + subtotal.toLocaleString("es-CO")
            ].forEach(valor => {
                const celda = document.createElement("td");
                celda.textContent = valor;
                fila.appendChild(celda);
            });

            const celdaAccion = document.createElement("td");
            const boton = document.createElement("button");

            boton.textContent = "Quitar";
            boton.type = "button";

            boton.addEventListener("click", () => {
                carrito.splice(indice, 1);
                mostrarCarrito();
            });

            celdaAccion.appendChild(boton);
            fila.appendChild(celdaAccion);
            tablaCarrito.appendChild(fila);
        });

        totalVenta.textContent =
            "Total: $" + total.toLocaleString("es-CO");
    }

    db.collection("productos").onSnapshot(snapshot => {
        productosVenta = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        cargarSelector();

    }, error => {
        mostrarMensaje("Error cargando productos: " + error.message);
    });

    botonAgregar.addEventListener("click", () => {
        const id = selectorVenta.value;
        const cantidad = Number(cantidadVenta.value);

        if (!id) {
            mostrarMensaje("Selecciona un producto.");
            return;
        }

        if (!Number.isInteger(cantidad) || cantidad < 1) {
            mostrarMensaje("Ingresa una cantidad válida.");
            return;
        }

        const producto = productosVenta.find(p => p.id === id);

        if (!producto) {
            mostrarMensaje("El producto no existe.");
            return;
        }

        const existente = carrito.find(p => p.id === id);
        const cantidadFinal = cantidad + (existente ? existente.cantidad : 0);

        if (cantidadFinal > Number(producto.stock || 0)) {
            mostrarMensaje("No hay suficientes existencias.");
            return;
        }

        if (existente) {
            existente.cantidad += cantidad;
        } else {
            carrito.push({
                id: producto.id,
                nombre: producto.nombre,
                precio: Number(producto.precio),
                cantidad: cantidad
            });
        }

        mostrarCarrito();
        mostrarMensaje("Producto agregado correctamente.");
        cantidadVenta.value = 1;
    });

    botonRegistrar.addEventListener("click", async () => {

        if (carrito.length === 0) {
            mostrarMensaje("Agrega productos antes de registrar la venta.");
            return;
        }

        botonRegistrar.disabled = true;
        mostrarMensaje("Registrando venta...");

        try {
            const ventaRef = db.collection("ventas").doc();

            await db.runTransaction(async transaction => {

                const referencias = carrito.map(item =>
                    db.collection("productos").doc(item.id)
                );

                const documentos = await Promise.all(
                    referencias.map(ref => transaction.get(ref))
                );

                let total = 0;
                const detalle = [];

                documentos.forEach((doc, indice) => {
                    if (!doc.exists) {
                        throw new Error("Un producto ya no existe.");
                    }

                    const producto = doc.data();
                    const cantidad = carrito[indice].cantidad;
                    const stockActual = Number(producto.stock || 0);

                    if (stockActual < cantidad) {
                        throw new Error(
                            "Stock insuficiente para " + producto.nombre
                        );
                    }

                    const precio = Number(producto.precio);
                    const subtotal = precio * cantidad;

                    total += subtotal;

                    detalle.push({
                        productoId: doc.id,
                        nombre: producto.nombre,
                        precio: precio,
                        cantidad: cantidad,
                        subtotal: subtotal
                    });
                });

                documentos.forEach((doc, indice) => {
                    const stockActual = Number(doc.data().stock || 0);
                    transaction.update(referencias[indice], {
                        stock: stockActual - carrito[indice].cantidad
                    });
                });

                transaction.set(ventaRef, {
                    items: detalle,
                    subtotal: total,
                    total: total,
                    fecha: firebase.firestore.FieldValue.serverTimestamp(),
                    usuario: auth.currentUser ? auth.currentUser.email : "No identificado",
                    usuarioId: auth.currentUser ? auth.currentUser.uid : null,
                    estado: "Completada"
                });
            });

            carrito = [];
            mostrarCarrito();
            mostrarMensaje("¡Venta registrada correctamente!");

        } catch (error) {
            mostrarMensaje("No se pudo registrar la venta: " + error.message);
        } finally {
            botonRegistrar.disabled = false;
        }
    });

    mostrarCarrito();
}

// ======================================
// DASHBOARD DINAMICO - FIRESTORE
// ======================================

(function iniciarDashboard() {

    const elementoVentasHoy = document.getElementById("ventasHoy");

    if (!elementoVentasHoy) return;

    const dinero = valor =>
        "$" + Number(valor || 0).toLocaleString("es-CO");

    const fechaActual = new Date();

    document.getElementById("fechaDashboard").textContent =
        fechaActual.toLocaleDateString("es-CO", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    function actualizarEstado(texto) {
        document.getElementById("estadoDashboard").textContent = texto;
    }

    auth.onAuthStateChanged(usuario => {

        if (!usuario) {
            window.location.href = "login.html";
            return;
        }

        actualizarEstado("Conectado como: " + usuario.email);

        // ESCUCHAR PRODUCTOS
        db.collection("productos").onSnapshot(snapshot => {

            const productos = snapshot.docs.map(doc => doc.data());

            const agotados = productos.filter(p =>
                Number(p.stock || 0) === 0
            ).length;

            const bajos = productos.filter(p =>
                Number(p.stock || 0) > 0 &&
                Number(p.stock || 0) <= Number(p.stockMinimo || 0)
            ).length;

            document.getElementById("totalProductosDashboard").textContent =
                productos.length;

            document.getElementById("productosAgotadosDashboard").textContent =
                agotados;

            document.getElementById("productosBajosDashboard").textContent =
                bajos;

            document.getElementById("resumenInventarioDashboard").textContent =
                `Hay ${productos.length} productos registrados, ${agotados} agotados y ${bajos} con stock bajo.`;

        }, error => {
            actualizarEstado("Error consultando productos: " + error.message);
        });

        // ESCUCHAR VENTAS
        db.collection("ventas").onSnapshot(snapshot => {

            const ventas = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            const ahora = new Date();

            const ventasValidas = ventas.filter(v =>
                v.estado === "Completada" && v.fecha &&
                typeof v.fecha.toDate === "function"
            );

            const ventasHoy = ventasValidas.filter(v => {
                const fecha = v.fecha.toDate();

                return fecha.getDate() === ahora.getDate() &&
                    fecha.getMonth() === ahora.getMonth() &&
                    fecha.getFullYear() === ahora.getFullYear();
            });

            const ventasMes = ventasValidas.filter(v => {
                const fecha = v.fecha.toDate();

                return fecha.getMonth() === ahora.getMonth() &&
                    fecha.getFullYear() === ahora.getFullYear();
            });

            const ingresosHoy = ventasHoy.reduce(
                (suma, venta) => suma + Number(venta.total || 0), 0
            );

            const ingresosMes = ventasMes.reduce(
                (suma, venta) => suma + Number(venta.total || 0), 0
            );

            document.getElementById("ventasHoy").textContent =
                ventasHoy.length;

            document.getElementById("ingresosHoy").textContent =
                dinero(ingresosHoy);

            document.getElementById("ventasMes").textContent =
                ventasMes.length;

            document.getElementById("ingresosMes").textContent =
                dinero(ingresosMes);

            // TABLA DE ULTIMAS VENTAS
            const tabla = document.getElementById("tablaUltimasVentas");
            tabla.innerHTML = "";

            ventasValidas
                .sort((a, b) =>
                    b.fecha.toDate().getTime() -
                    a.fecha.toDate().getTime()
                )
                .slice(0, 5)
                .forEach(venta => {

                    const fila = document.createElement("tr");

                    const fecha = venta.fecha.toDate()
                        .toLocaleString("es-CO");

                    const cantidadProductos = (venta.items || []).reduce(
                        (suma, item) => suma + Number(item.cantidad || 0), 0
                    );

                    [
                        fecha,
                        venta.usuario || "Sin usuario",
                        cantidadProductos,
                        dinero(venta.total),
                        venta.estado || "Sin estado"
                    ].forEach(valor => {
                        const celda = document.createElement("td");
                        celda.textContent = valor;
                        fila.appendChild(celda);
                    });

                    tabla.appendChild(fila);
                });

            if (ventasValidas.length === 0) {
                tabla.innerHTML =
                    '<tr><td colspan="5">Todavía no hay ventas registradas.</td></tr>';
            }

        }, error => {
            actualizarEstado("Error consultando ventas: " + error.message);
        });

    });

})();

// ======================================
// MODULO DE REPORTES Y ESTADISTICAS
// ======================================

(function iniciarReportes() {

    const elementoVentas = document.getElementById("reporteVentas");

    if (!elementoVentas) return;

    const dinero = valor =>
        "$" + Number(valor || 0).toLocaleString("es-CO");

    const fechaActual = new Date();

    document.getElementById("fechaReporte").textContent =
        fechaActual.toLocaleDateString("es-CO", {
            month: "long",
            year: "numeric"
        });

    auth.onAuthStateChanged(usuario => {

        if (!usuario) {
            window.location.href = "login.html";
            return;
        }

        db.collection("ventas").onSnapshot(snapshot => {

            const ventas = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            const ventasValidas = ventas.filter(v =>
                v.estado === "Completada" &&
                v.fecha &&
                typeof v.fecha.toDate === "function"
            );

            const ahora = new Date();

            const ventasMes = ventasValidas.filter(v => {
                const fecha = v.fecha.toDate();

                return fecha.getMonth() === ahora.getMonth() &&
                    fecha.getFullYear() === ahora.getFullYear();
            });

            const ingresos = ventasMes.reduce(
                (suma, v) => suma + Number(v.total || 0), 0
            );

            const unidades = ventasMes.reduce(
                (suma, v) => suma + (v.items || []).reduce(
                    (total, item) => total + Number(item.cantidad || 0), 0
                ), 0
            );

            const promedio = ventasMes.length
                ? ingresos / ventasMes.length
                : 0;

            document.getElementById("reporteVentas").textContent =
                ventasMes.length;

            document.getElementById("reporteIngresos").textContent =
                dinero(ingresos);

            document.getElementById("reportePromedio").textContent =
                dinero(promedio);

            document.getElementById("reporteUnidades").textContent =
                unidades;

            // PRODUCTOS MAS VENDIDOS
            const resumenProductos = {};

            ventasMes.forEach(venta => {
                (venta.items || []).forEach(item => {

                    const nombre = item.nombre || "Producto sin nombre";

                    if (!resumenProductos[nombre]) {
                        resumenProductos[nombre] = {
                            cantidad: 0,
                            ingresos: 0
                        };
                    }

                    resumenProductos[nombre].cantidad +=
                        Number(item.cantidad || 0);

                    resumenProductos[nombre].ingresos +=
                        Number(item.subtotal || 0);
                });
            });

            const productosOrdenados = Object.entries(resumenProductos)
                .sort((a, b) => b[1].cantidad - a[1].cantidad)
                .slice(0, 10);

            const tablaProductos =
                document.getElementById("tablaProductosVendidos");

            tablaProductos.innerHTML = "";

            productosOrdenados.forEach(([nombre, datos]) => {
                const fila = document.createElement("tr");

                [
                    nombre,
                    datos.cantidad,
                    dinero(datos.ingresos)
                ].forEach(valor => {
                    const celda = document.createElement("td");
                    celda.textContent = valor;
                    fila.appendChild(celda);
                });

                tablaProductos.appendChild(fila);
            });

            if (!productosOrdenados.length) {
                tablaProductos.innerHTML =
                    '<tr><td colspan="3">No hay productos vendidos este mes.</td></tr>';
            }

            // GRAFICA DE LOS ULTIMOS SIETE DIAS
            const grafica = document.getElementById("graficaIngresos");
            grafica.innerHTML = "";

            const dias = [];

            for (let i = 6; i >= 0; i--) {
                const fecha = new Date(ahora);
                fecha.setDate(ahora.getDate() - i);
                fecha.setHours(0, 0, 0, 0);

                const siguiente = new Date(fecha);
                siguiente.setDate(fecha.getDate() + 1);

                const total = ventasValidas
                    .filter(v => {
                        const fechaVenta = v.fecha.toDate();
                        return fechaVenta >= fecha && fechaVenta < siguiente;
                    })
                    .reduce((suma, v) => suma + Number(v.total || 0), 0);

                dias.push({
                    nombre: fecha.toLocaleDateString("es-CO", {
                        weekday: "short",
                        day: "numeric"
                    }),
                    total
                });
            }

            const maximo = Math.max(...dias.map(d => d.total), 1);

            dias.forEach(dia => {
                const fila = document.createElement("div");
                fila.className = "fila-grafica";

                const nombre = document.createElement("span");
                nombre.textContent = dia.nombre;

                const fondo = document.createElement("div");
                fondo.className = "barra-fondo";

                const barra = document.createElement("div");
                barra.className = "barra-valor";
                barra.style.width =
                    (dia.total / maximo * 100) + "%";

                fondo.appendChild(barra);

                const valor = document.createElement("strong");
                valor.textContent = dinero(dia.total);

                fila.append(nombre, fondo, valor);
                grafica.appendChild(fila);
            });

            // HISTORIAL RECIENTE
            const tablaHistorial =
                document.getElementById("tablaHistorialReportes");

            tablaHistorial.innerHTML = "";

            ventasValidas
                .sort((a, b) =>
                    b.fecha.toDate().getTime() -
                    a.fecha.toDate().getTime()
                )
                .slice(0, 10)
                .forEach(venta => {

                    const fila = document.createElement("tr");

                    const fecha = venta.fecha.toDate()
                        .toLocaleString("es-CO");

                    [
                        fecha,
                        venta.usuario || "Sin usuario",
                        dinero(venta.total),
                        venta.estado
                    ].forEach(valor => {
                        const celda = document.createElement("td");
                        celda.textContent = valor;
                        fila.appendChild(celda);
                    });

                    tablaHistorial.appendChild(fila);
                });

            if (!ventasValidas.length) {
                tablaHistorial.innerHTML =
                    '<tr><td colspan="4">Todavía no hay ventas registradas.</td></tr>';
            }

            document.getElementById("estadoReporte").textContent =
                "Información actualizada desde Firebase.";

        }, error => {
            document.getElementById("estadoReporte").textContent =
                "Error al consultar ventas: " + error.message;
        });

    });

})();

// ======================================
// ADMINISTRACION DE USUARIOS
// ======================================

const formularioUsuario = document.getElementById("formUsuario");

if (formularioUsuario) {

    const mensaje = document.getElementById("mensajeUsuarios");
    const tabla = document.getElementById("tablaUsuarios");
    const boton = formularioUsuario.querySelector('button[type="submit"]');

    // Segunda instancia para crear empleados sin cerrar la sesión del administrador
    const appRegistro = firebase.initializeApp(
        firebaseConfig,
        "registroEmpleados"
    );

    const authRegistro = appRegistro.auth();

    function mostrarMensajeUsuario(texto) {
        mensaje.textContent = texto;
    }

    auth.onAuthStateChanged(async usuario => {

        if (!usuario) {
            window.location.href = "login.html";
            return;
        }

        try {
            const perfil = await db.collection("usuarios")
                .doc(usuario.uid).get();

            if (!perfil.exists ||
                perfil.data().rol !== "administrador" ||
                perfil.data().activo !== true) {

                mostrarMensajeUsuario(
                    "Acceso denegado. Solo el administrador puede gestionar usuarios."
                );

                formularioUsuario.style.display = "none";
                tabla.innerHTML =
                    '<tr><td colspan="4">Sin permisos para consultar usuarios.</td></tr>';

                return;
            }

            formularioUsuario.style.display = "block";

            // Consultar usuarios registrados
            db.collection("usuarios").onSnapshot(snapshot => {

                tabla.innerHTML = "";

                snapshot.forEach(doc => {
                    const u = doc.data();
                    const fila = document.createElement("tr");

                    [
                        u.nombre || "Sin nombre",
                        u.correo || "",
                        u.rol || "",
                        u.activo === true ? "Activo" : "Inactivo"
                    ].forEach(valor => {
                        const celda = document.createElement("td");
                        celda.textContent = valor;
                        fila.appendChild(celda);
                    });

                    const celdaAccion = document.createElement("td");

                    if (u.rol === "empleado") {
                        const botonEstado = document.createElement("button");
                        botonEstado.type = "button";
                        botonEstado.textContent =
                            u.activo === true ? "Desactivar" : "Activar";

                        botonEstado.addEventListener("click", async () => {
                            const nuevoEstado = u.activo !== true;

                            const confirmacion = confirm(
                                `¿Deseas ${nuevoEstado ? "activar" : "desactivar"} a ${u.nombre || u.correo}?`
                            );

                            if (!confirmacion) return;

                            botonEstado.disabled = true;

                            try {
                                await db.collection("usuarios")
                                    .doc(doc.id)
                                    .update({ activo: nuevoEstado });

                                mostrarMensajeUsuario(
                                    `Empleado ${nuevoEstado ? "activado" : "desactivado"} correctamente.`
                                );
                            } catch (error) {
                                mostrarMensajeUsuario(
                                    "No se pudo cambiar el estado: " + error.message
                                );
                                botonEstado.disabled = false;
                            }
                        });

                        celdaAccion.appendChild(botonEstado);
                    } else {
                        celdaAccion.textContent = "Cuenta protegida";
                    }

                    fila.appendChild(celdaAccion);
                    tabla.appendChild(fila);
                });

                if (snapshot.empty) {
                    tabla.innerHTML =
                        '<tr><td colspan="4">No hay usuarios registrados.</td></tr>';
                }

            }, error => {
                mostrarMensajeUsuario(
                    "Error consultando usuarios: " + error.message
                );
            });

        } catch (error) {
            mostrarMensajeUsuario(
                "No se pudo verificar el administrador: " + error.message
            );
        }
    });

    formularioUsuario.addEventListener("submit", async e => {
        e.preventDefault();

        const usuarioActual = auth.currentUser;

        if (!usuarioActual) {
            mostrarMensajeUsuario("Debes iniciar sesión.");
            return;
        }

        const nombre = document.getElementById("nombreUsuario").value.trim();
        const correo = document.getElementById("correoUsuario").value.trim();
        const password = document.getElementById("passwordUsuario").value;

        if (!nombre || !correo || password.length < 6) {
            mostrarMensajeUsuario("Completa los datos correctamente.");
            return;
        }

        boton.disabled = true;
        mostrarMensajeUsuario("Registrando empleado...");

        let nuevoUsuario = null;

        try {
            const perfilAdmin = await db.collection("usuarios")
                .doc(usuarioActual.uid).get();

            if (!perfilAdmin.exists ||
                perfilAdmin.data().rol !== "administrador" ||
                perfilAdmin.data().activo !== true) {
                throw new Error("No tienes permisos de administrador.");
            }

            // Crear cuenta en Firebase Authentication
            const resultado = await authRegistro
                .createUserWithEmailAndPassword(correo, password);

            nuevoUsuario = resultado.user;

            // Guardar perfil usando la sesión del administrador principal
            await db.collection("usuarios")
                .doc(nuevoUsuario.uid)
                .set({
                    nombre: nombre,
                    correo: correo,
                    rol: "empleado",
                    activo: true,
                    fechaRegistro:
                        firebase.firestore.FieldValue.serverTimestamp()
                });

            await authRegistro.signOut();

            formularioUsuario.reset();

            mostrarMensajeUsuario(
                "Empleado registrado correctamente."
            );

        } catch (error) {

            if (nuevoUsuario) {
                mostrarMensajeUsuario(
                    "La cuenta fue creada, pero no se pudo guardar el perfil: " +
                    error.message
                );
            } else {
                mostrarMensajeUsuario(
                    "Error al registrar empleado: " + error.message
                );
            }

            try {
                await authRegistro.signOut();
            } catch (e) {}

        } finally {
            boton.disabled = false;
        }
    });
}

// ======================================
// MOVIMIENTOS DE INVENTARIO
// ======================================

const formularioMovimiento = document.getElementById("formMovimiento");

if (formularioMovimiento) {
    const selector = document.getElementById("productoMovimiento");
    const tipo = document.getElementById("tipoMovimiento");
    const cantidad = document.getElementById("cantidadMovimiento");
    const motivo = document.getElementById("motivoMovimiento");
    const mensaje = document.getElementById("mensajeMovimiento");
    const tabla = document.getElementById("tablaMovimientos");
    const boton = formularioMovimiento.querySelector('button[type="submit"]');

    let productosMovimiento = [];

    auth.onAuthStateChanged(async usuario => {
        if (!usuario) {
            window.location.href = "login.html";
            return;
        }

        try {
            const perfil = await db.collection("usuarios")
                .doc(usuario.uid).get();

            if (!perfil.exists ||
                perfil.data().rol !== "administrador" ||
                perfil.data().activo !== true) {
                formularioMovimiento.style.display = "none";
                mensaje.textContent =
                    "Acceso restringido: solo el administrador puede registrar movimientos.";
                return;
            }

            db.collection("productos").onSnapshot(snapshot => {
                productosMovimiento = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                selector.innerHTML = '<option value="">Selecciona un producto</option>';

                productosMovimiento.forEach(producto => {
                    const opcion = document.createElement("option");
                    opcion.value = producto.id;
                    opcion.textContent =
                        `${producto.nombre} — Stock: ${producto.stock}`;
                    selector.appendChild(opcion);
                });
            });

            db.collection("movimientos")
                .orderBy("fecha", "desc")
                .limit(100)
                .onSnapshot(snapshot => {
                    tabla.innerHTML = "";

                    if (snapshot.empty) {
                        tabla.innerHTML =
                            '<tr><td colspan="8">Todavía no hay movimientos registrados.</td></tr>';
                        return;
                    }

                    snapshot.forEach(doc => {
                        const m = doc.data();
                        const fecha = m.fecha && m.fecha.toDate
                            ? m.fecha.toDate().toLocaleString("es-CO")
                            : "Pendiente";

                        const fila = document.createElement("tr");

                        [
                            fecha,
                            m.productoNombre || "",
                            m.tipo || "",
                            m.cantidad ?? "",
                            m.stockAnterior ?? "",
                            m.stockNuevo ?? "",
                            m.usuario || "",
                            m.motivo || ""
                        ].forEach(valor => {
                            const celda = document.createElement("td");
                            celda.textContent = valor;
                            fila.appendChild(celda);
                        });

                        tabla.appendChild(fila);
                    });
                }, error => {
                    mensaje.textContent =
                        "Error consultando historial: " + error.message;
                });

        } catch (error) {
            mensaje.textContent = "Error verificando permisos: " + error.message;
        }
    });

    formularioMovimiento.addEventListener("submit", async e => {
        e.preventDefault();

        const usuario = auth.currentUser;
        const productoId = selector.value;
        const unidades = Number(cantidad.value);
        const tipoSeleccionado = tipo.value;
        const motivoTexto = motivo.value.trim();

        if (!usuario || !productoId || !Number.isInteger(unidades) ||
            unidades <= 0 || !motivoTexto) {
            mensaje.textContent = "Completa todos los campos correctamente.";
            return;
        }

        boton.disabled = true;
        mensaje.textContent = "Registrando movimiento...";

        try {
            const perfil = await db.collection("usuarios")
                .doc(usuario.uid).get();

            if (!perfil.exists ||
                perfil.data().rol !== "administrador" ||
                perfil.data().activo !== true) {
                throw new Error("No tienes permisos para registrar movimientos.");
            }

            const referencia = db.collection("productos").doc(productoId);
            const movimientoRef = db.collection("movimientos").doc();

            await db.runTransaction(async transaction => {
                const documento = await transaction.get(referencia);

                if (!documento.exists) {
                    throw new Error("El producto ya no existe.");
                }

                const producto = documento.data();
                const anterior = Number(producto.stock) || 0;
                let nuevoStock = anterior;

                if (tipoSeleccionado === "entrada") {
                    nuevoStock = anterior + unidades;
                } else if (tipoSeleccionado === "salida") {
                    nuevoStock = anterior - unidades;

                    if (nuevoStock < 0) {
                        throw new Error("No hay existencias suficientes.");
                    }
                } else if (tipoSeleccionado === "ajuste") {
                    nuevoStock = unidades;
                } else {
                    throw new Error("Tipo de movimiento no válido.");
                }

                transaction.update(referencia, { stock: nuevoStock });

                transaction.set(movimientoRef, {
                    productoId: productoId,
                    productoNombre: producto.nombre || "Producto",
                    tipo: tipoSeleccionado,
                    cantidad: unidades,
                    stockAnterior: anterior,
                    stockNuevo: nuevoStock,
                    motivo: motivoTexto,
                    usuario: usuario.email || "Usuario",
                    usuarioId: usuario.uid,
                    fecha: firebase.firestore.FieldValue.serverTimestamp()
                });
            });

            formularioMovimiento.reset();
            mensaje.textContent = "Movimiento registrado correctamente.";

        } catch (error) {
            mensaje.textContent = "No se pudo registrar: " + error.message;
        } finally {
            boton.disabled = false;
        }
    });
}

// ======================================
// GESTION DE PROVEEDORES
// ======================================

const formularioProveedor = document.getElementById("formProveedor");

if (formularioProveedor) {
    const mensaje = document.getElementById("mensajeProveedores");
    const tabla = document.getElementById("tablaProveedores");
    const boton = formularioProveedor.querySelector('button[type="submit"]');

    let proveedorEditando = null;

    function mensajeProveedor(texto) {
        mensaje.textContent = texto;
    }

    auth.onAuthStateChanged(async usuario => {
        if (!usuario) {
            window.location.href = "login.html";
            return;
        }

        try {
            const perfil = await db.collection("usuarios")
                .doc(usuario.uid).get();

            if (!perfil.exists ||
                perfil.data().rol !== "administrador" ||
                perfil.data().activo !== true) {
                formularioProveedor.style.display = "none";
                mensajeProveedor("Acceso exclusivo para administradores.");
                return;
            }

            db.collection("proveedores").orderBy("nombre").onSnapshot(
                snapshot => {
                    tabla.innerHTML = "";

                    if (snapshot.empty) {
                        tabla.innerHTML =
                            '<tr><td colspan="7">No hay proveedores registrados.</td></tr>';
                        return;
                    }

                    snapshot.forEach(documento => {
                        const p = documento.data();
                        const fila = document.createElement("tr");

                        [
                            p.nombre,
                            p.nit,
                            p.telefono,
                            p.correo || "",
                            p.direccion || "",
                            p.contacto || ""
                        ].forEach(valor => {
                            const celda = document.createElement("td");
                            celda.textContent = valor || "";
                            fila.appendChild(celda);
                        });

                        const acciones = document.createElement("td");

                        const editar = document.createElement("button");
                        editar.type = "button";
                        editar.textContent = "Editar";
                        editar.addEventListener("click", () => {
                            proveedorEditando = documento.id;
                            document.getElementById("nombreProveedor").value = p.nombre || "";
                            document.getElementById("nitProveedor").value = p.nit || "";
                            document.getElementById("telefonoProveedor").value = p.telefono || "";
                            document.getElementById("correoProveedor").value = p.correo || "";
                            document.getElementById("direccionProveedor").value = p.direccion || "";
                            document.getElementById("contactoProveedor").value = p.contacto || "";
                            boton.textContent = "Actualizar proveedor";
                            window.scrollTo({ top: 0, behavior: "smooth" });
                        });

                        const eliminar = document.createElement("button");
                        eliminar.type = "button";
                        eliminar.textContent = "Eliminar";
                        eliminar.addEventListener("click", async () => {
                            if (!confirm(`¿Eliminar al proveedor ${p.nombre}?`)) return;

                            try {
                                await db.collection("proveedores")
                                    .doc(documento.id).delete();
                                mensajeProveedor("Proveedor eliminado.");
                            } catch (error) {
                                mensajeProveedor("Error: " + error.message);
                            }
                        });

                        acciones.append(editar, eliminar);
                        fila.appendChild(acciones);
                        tabla.appendChild(fila);
                    });
                },
                error => mensajeProveedor("Error consultando proveedores: " + error.message)
            );

        } catch (error) {
            mensajeProveedor("No se pudo verificar el administrador: " + error.message);
        }
    });

    formularioProveedor.addEventListener("submit", async e => {
        e.preventDefault();

        const usuario = auth.currentUser;
        if (!usuario) return;

        boton.disabled = true;

        try {
            const perfil = await db.collection("usuarios")
                .doc(usuario.uid).get();

            if (!perfil.exists ||
                perfil.data().rol !== "administrador" ||
                perfil.data().activo !== true) {
                throw new Error("No tienes permisos de administrador.");
            }

            const datos = {
                nombre: document.getElementById("nombreProveedor").value.trim(),
                nit: document.getElementById("nitProveedor").value.trim(),
                telefono: document.getElementById("telefonoProveedor").value.trim(),
                correo: document.getElementById("correoProveedor").value.trim(),
                direccion: document.getElementById("direccionProveedor").value.trim(),
                contacto: document.getElementById("contactoProveedor").value.trim(),
                actualizadoEn: firebase.firestore.FieldValue.serverTimestamp()
            };

            if (!datos.nombre || !datos.nit || !datos.telefono) {
                throw new Error("Nombre, identificación y teléfono son obligatorios.");
            }

            const duplicado = await db.collection("proveedores")
                .where("nit", "==", datos.nit).get();

            if (duplicado.docs.some(d => d.id !== proveedorEditando)) {
                throw new Error("Ya existe un proveedor con esa identificación.");
            }

            if (proveedorEditando) {
                await db.collection("proveedores")
                    .doc(proveedorEditando).update(datos);
                mensajeProveedor("Proveedor actualizado correctamente.");
            } else {
                datos.creadoEn = firebase.firestore.FieldValue.serverTimestamp();
                datos.creadoPor = usuario.uid;
                await db.collection("proveedores").add(datos);
                mensajeProveedor("Proveedor registrado correctamente.");
            }

            proveedorEditando = null;
            formularioProveedor.reset();
            boton.textContent = "Guardar proveedor";

        } catch (error) {
            mensajeProveedor("No se pudo guardar: " + error.message);
        } finally {
            boton.disabled = false;
        }
    });
}
