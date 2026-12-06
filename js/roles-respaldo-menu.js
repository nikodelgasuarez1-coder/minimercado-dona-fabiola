(() => {
  const auth = firebase.auth();
  const db = firebase.firestore();

  const pagina = location.pathname.split("/").pop() || "index.html";

  const paginasEmpleado = [
    "dashboard.html",
    "productos.html",
    "inventario.html"
  ];

  const paginasPrivadas = [
    "dashboard.html",
    "productos.html",
    "inventario.html",
    "ventas.html",
    "reportes.html",
    "usuarios.html",
    "movimientos.html",
    "proveedores.html",
    "compras.html"
  ];

  const enlaces = {
    administrador: [
      ["dashboard.html","Inicio","⌂"],
      ["productos.html","Productos","▦"],
      ["inventario.html","Inventario","▤"],
      ["ventas.html","Ventas","$"],
      ["compras.html","Compras","＋"],
      ["reportes.html","Reportes","▥"],
      ["movimientos.html","Movimientos","↕"],
      ["proveedores.html","Proveedores","♧"],
      ["usuarios.html","Usuarios","♙"]
    ],
    empleado: [
      ["dashboard.html","Mi panel","⌂"],
      ["productos.html","Consultar productos","▦"],
      ["inventario.html","Consultar existencias","▤"]
    ],
    usuario: [
      ["dashboard.html","Mi panel","⌂"],
      ["productos.html","Consultar productos","▦"],
      ["inventario.html","Consultar existencias","▤"]
    ]
  };

  function crearMenu(rol, usuario) {
    const sidebar = document.querySelector(".sidebar");
    if (!sidebar) return;

    sidebar.innerHTML = `
      <div class="logo">🛒 Doña Fabiola</div>
      <div class="rol-sesion">
        <span class="rol-avatar">${rol === "administrador" ? "A" : "E"}</span>
        <div>
          <strong>${rol === "administrador" ? "Administrador" : "Empleado"}</strong>
          <small>${usuario.email || ""}</small>
        </div>
      </div>
      <p class="menu-etiqueta">MENÚ PRINCIPAL</p>
      <nav class="menu-rol">
        ${enlaces[rol].map(([url,nombre,icono]) => `
          <a href="${url}" class="${pagina === url ? "activo" : ""}">
            <span>${icono}</span>${nombre}
          </a>
        `).join("")}
      </nav>
      <a href="#" id="cerrarSesion" class="salir-rol">
        <span>↪</span>Cerrar sesión
      </a>
    `;

    // Eliminar cualquier enlace administrativo del menú de consulta.
    if (rol !== "administrador") {
      const limpiarVentas = () => {
        sidebar.querySelectorAll("a").forEach(enlace => {
          const texto = (enlace.textContent || "").toLowerCase().trim();
          const destino = (enlace.getAttribute("href") || "").toLowerCase();

          if (
            destino.includes("ventas") ||
            texto.includes("registrar ventas") ||
            texto.includes("registrar venta") ||
            texto === "ventas"
          ) {
            enlace.remove();
          }
        });
      };

      limpiarVentas();

      // También lo elimina si otro script intenta volver a insertarlo.
      const observadorMenu = new MutationObserver(limpiarVentas);
      observadorMenu.observe(sidebar, { childList: true, subtree: true });
    }

    const salir = document.getElementById("cerrarSesion");
    salir.addEventListener("click", async e => {
      e.preventDefault();
      await auth.signOut();
      location.replace("login.html");
    });
  }

  function aplicarEstilos() {
    if (document.getElementById("estilosRoles")) return;

    const style = document.createElement("style");
    style.id = "estilosRoles";
    style.textContent = `
      .sidebar{background:linear-gradient(180deg,#123d2c,#176b45)!important;color:white}
      .sidebar .logo{font-size:22px;font-weight:800;padding:12px 8px 24px}
      .rol-sesion{display:flex;align-items:center;gap:12px;padding:14px 10px;margin:8px 0 22px;background:#ffffff16;border-radius:12px}
      .rol-avatar{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#d6f5df;color:#14532d;font-weight:800}
      .rol-sesion strong,.rol-sesion small{display:block}
      .rol-sesion small{font-size:11px;opacity:.8;max-width:155px;overflow-wrap:anywhere;margin-top:4px}
      .menu-etiqueta{font-size:10px;letter-spacing:1.5px;opacity:.65;margin:10px}
      .menu-rol{display:grid;gap:7px}
      .sidebar .menu-rol a,.sidebar .salir-rol{display:flex;align-items:center;gap:12px;padding:12px;border-radius:9px;color:#fff;text-decoration:none;transition:.2s}
      .sidebar .menu-rol a:hover,.sidebar .menu-rol a.activo{background:#ffffff22;transform:translateX(3px)}
      .sidebar .menu-rol a span,.sidebar .salir-rol span{width:20px;text-align:center;font-size:18px}
      .sidebar .salir-rol{margin-top:25px;color:#ffe0df}
      .rol-bienvenida{padding:24px;border-radius:16px;background:linear-gradient(120deg,#164e36,#23845b);color:white;margin-bottom:22px}
      .rol-bienvenida h1{margin:0 0 8px;font-size:26px}
      .rol-bienvenida p{margin:0;opacity:.85}
      .rol-tarjetas{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px;margin:20px 0}
      .rol-tarjeta{background:white;padding:22px;border-radius:15px;box-shadow:0 5px 20px #0000000c;border:1px solid #edf0ed}
      .rol-tarjeta span{font-size:13px;color:#66736b}
      .rol-tarjeta strong{display:block;font-size:28px;margin-top:12px;color:#164e36}
      .rol-nota{padding:15px;border-radius:12px;background:#edf7f0;color:#24543a}
      .rol-tabla{width:100%;border-collapse:collapse}
      .rol-tabla th,.rol-tabla td{padding:12px;border-bottom:1px solid #e8eee9;text-align:left}
      @media(max-width:760px){.rol-bienvenida h1{font-size:22px}}
    `;
    style.textContent += `
      body:has(.rol-sesion) .sidebar a[href*="ventas"],
      body:has(.rol-sesion) .sidebar a[href*="compras"],
      body:has(.rol-sesion) .sidebar a[href*="reportes"],
      body:has(.rol-sesion) .sidebar a[href*="usuarios"],
      body:has(.rol-sesion) .sidebar a[href*="movimientos"],
      body:has(.rol-sesion) .sidebar a[href*="proveedores"] {
        display: none !important;
      }
    `;

    document.head.appendChild(style);
  }


  async function panelEmpleado(usuario) {
    const main = document.querySelector(".contenido");
    if (!main) return;

    const panel = document.createElement("section");
    panel.id = "panelEmpleado";
    panel.innerHTML = `
      <section class="rol-bienvenida">
        <h1>¡Bienvenido a tu espacio de trabajo!</h1>
        <p>Consulta el catálogo de productos y las existencias disponibles.</p>
      </section>
      <section class="rol-tarjetas">
        <article class="rol-tarjeta"><span>Productos disponibles</span><strong id="rolProductos">—</strong></article>
        <article class="rol-tarjeta"><span>Productos con poco stock</span><strong id="rolStockBajo">—</strong></article>
        <article class="rol-tarjeta"><span>Ventas registradas por ti</span><strong id="rolMisVentas">—</strong></article>
      </section>
      <section class="panel">
        <h2>Actividad reciente</h2>
        <div style="overflow-x:auto">
          <table class="rol-tabla">
            <thead><tr><th>Fecha</th><th>Total</th><th>Estado</th></tr></thead>
            <tbody id="rolTablaVentas"><tr><td colspan="3">Consultando actividad...</td></tr></tbody>
          </table>
        </div>
      </section>
      <p class="rol-nota">Tu cuenta tiene permisos de consulta. Puedes revisar productos y existencias, pero no realizar operaciones.</p>
    `;

    const encabezado = main.querySelector(".encabezado");
    if (encabezado) encabezado.after(panel);
    else main.prepend(panel);

    main.querySelectorAll(":scope > section, :scope > .resumen-grid").forEach(elemento => {
      if (elemento !== panel) elemento.style.display = "none";
    });

    // Ocultar también los accesos rápidos administrativos.
    main.querySelectorAll('a[href="ventas.html"], a[href="compras.html"], a[href="reportes.html"], a[href="usuarios.html"], a[href="movimientos.html"], a[href="proveedores.html"]').forEach(elemento => {
      elemento.style.display = "none";
    });

    const formato = n => "$" + Number(n || 0).toLocaleString("es-CO");

    db.collection("productos").onSnapshot(snap => {
      const lista = snap.docs.map(d => d.data()).filter(p => p.activo !== false);
      document.getElementById("rolProductos").textContent = lista.length;
      document.getElementById("rolStockBajo").textContent =
        lista.filter(p => Number(p.stock || 0) <= Number(p.stockMinimo || 0)).length;
    });

    db.collection("ventas").where("usuarioId","==",usuario.uid).limit(50)
      .onSnapshot(snap => {
        const ventas = snap.docs.map(d => d.data()).sort((a,b) => {
          const fa = a.fecha?.toDate ? a.fecha.toDate().getTime() : 0;
          const fb = b.fecha?.toDate ? b.fecha.toDate().getTime() : 0;
          return fb-fa;
        });

        document.getElementById("rolMisVentas").textContent = ventas.length;
        const cuerpo = document.getElementById("rolTablaVentas");

        if (!ventas.length) {
          cuerpo.innerHTML = '<tr><td colspan="3">Aún no tienes ventas registradas.</td></tr>';
          return;
        }

        cuerpo.innerHTML = "";
        ventas.slice(0,8).forEach(v => {
          const fila = document.createElement("tr");
          const fecha = v.fecha?.toDate ? v.fecha.toDate().toLocaleString("es-CO") : "Pendiente";
          [fecha,formato(v.total),v.estado || "Sin estado"].forEach(valor => {
            const td = document.createElement("td");
            td.textContent = valor;
            fila.appendChild(td);
          });
          cuerpo.appendChild(fila);
        });
      }, error => {
        document.getElementById("rolTablaVentas").innerHTML =
          `<tr><td colspan="3">No se pudo consultar tu historial: ${error.message}</td></tr>`;
      });
  }

  auth.onAuthStateChanged(async usuario => {
    if (!usuario) {
      if (paginasPrivadas.includes(pagina)) location.replace("login.html");
      return;
    }

    if (!paginasPrivadas.includes(pagina)) return;

    try {
      const perfilSnap = await db.collection("usuarios").doc(usuario.uid).get();

      if (!perfilSnap.exists || perfilSnap.data().activo !== true) {
        await auth.signOut();
        location.replace("login.html");
        return;
      }

      const rol = perfilSnap.data().rol;
      if (!["administrador","empleado","usuario"].includes(rol)) {
        await auth.signOut();
        location.replace("login.html");
        return;
      }

      if (rol !== "administrador" && !paginasEmpleado.includes(pagina)) {
        location.replace("dashboard.html");
        return;
      }

      aplicarEstilos();
      crearMenu(rol,usuario);

      if (rol !== "administrador") {
        // Ocultar accesos administrativos y de registro de ventas.
        document.querySelectorAll(
          'a[href*="ventas"], a[href*="compras"], a[href*="reportes"], a[href*="usuarios"], a[href*="movimientos"], a[href*="proveedores"]'
        ).forEach(elemento => elemento.remove());

        document.querySelectorAll("button, a").forEach(elemento => {
          const texto = (elemento.textContent || "").toLowerCase();
          if (
            texto.includes("registrar venta") ||
            texto.includes("nueva venta") ||
            texto.includes("realizar venta")
          ) {
            elemento.remove();
          }
        });
      }

      if (pagina === "dashboard.html" && rol !== "administrador") {
        await panelEmpleado(usuario);
      }

      if (pagina === "dashboard.html" && rol === "administrador") {
        const titulo = document.querySelector(".encabezado h1");
        if (titulo) titulo.textContent = "Panel de administración";
      }

      if (pagina === "productos.html" && rol !== "administrador") {
        const formulario = document.getElementById("formProducto");
        if (formulario) formulario.style.display = "none";
        const tabla = document.getElementById("tablaProductos");
        if (tabla) {
          const ocultarAcciones = document.createElement("style");
          ocultarAcciones.textContent =
            "#tablaProductos th:last-child,#tablaProductos td:last-child{display:none!important}";
          document.head.appendChild(ocultarAcciones);
        }
      }

    } catch (error) {
      console.error("Error verificando permisos:",error);
      document.body.innerHTML =
        "<main style='padding:40px;font-family:Arial'><h2>No se pudieron verificar tus permisos</h2><p>Actualiza la página o contacta al administrador.</p></main>";
    }
  });
})();
