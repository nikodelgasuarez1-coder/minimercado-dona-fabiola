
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

            await auth.signInWithEmailAndPassword(correo, password);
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
    "reportes.html"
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
