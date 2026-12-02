/* Editor de textos visible únicamente para la cuenta root. */
(function () {
  const EMAIL_ADMIN = "arielriquelme08@gmail.com";
  const firebaseConfig = {
    apiKey: "AIzaSyARy4wUAsw-_kUR70GyorGFtnb8B1Y801M",
    authDomain: "nostalgia-coleccionable.firebaseapp.com",
    projectId: "nostalgia-coleccionable",
    storageBucket: "nostalgia-coleccionable.firebasestorage.app",
    messagingSenderId: "971467965546",
    appId: "1:971467965546:web:14470274e9affe6fdc291d"
  };

  if (typeof firebase === "undefined") return;
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);

  const auth = firebase.auth();
  const db = firebase.firestore();
  const pagina = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  const elementosEditables = "h1,h2,h3,p,button,label,li,span,strong,a";
  const selectoresExcluidos = ".editor-root-ui,.decoracion-navidad,.luces-navidad,.luz-navidad,.arbol-navidad,.chimenea-navidad,.estrella-navidad,.bolas-arbol,.tronco-arbol,.llama-interna,.chispa-fuego,script,style";
  const selectoresNombreProducto = ".modal-detalle-producto h2,.nombre-opcion";
  const selectoresProducto = `${selectoresNombreProducto},.vista-producto-comprable img`;
  let elementos = [];
  let textosOriginales = new Map();
  let textosGuardados = {};
  let nombresProductoGuardados = {};
  const elementosProcesados = new WeakSet();
  let editando = false;
  let guardando = false;
  let observador = null;

  function crearRuta(elemento) {
    if (elemento.id) return `id:${elemento.id}`;
    const partes = [];
    let actual = elemento;
    while (actual && actual !== document.body) {
      let indice = 1;
      let hermano = actual;
      while ((hermano = hermano.previousElementSibling)) {
        if (hermano.tagName === actual.tagName) indice += 1;
      }
      partes.unshift(`${actual.tagName.toLowerCase()}:nth-of-type(${indice})`);
      actual = actual.parentElement;
    }
    return `ruta:${partes.join(">")}`;
  }

  function obtenerElementosEditables() {
    return Array.from(document.querySelectorAll(elementosEditables)).filter((elemento) => {
      if (elemento.closest(selectoresExcluidos)) return false;
      if (elemento.children.length > 0) return false;
      const texto = elemento.textContent.trim();
      return texto.length > 0 && texto.length <= 500;
    });
  }

  function aplicarNombreProductoGuardado(elemento) {
    if (!elemento.matches(selectoresNombreProducto)) return;
    const actual = elemento.textContent.trim();
    const nuevo = nombresProductoGuardados[actual];
    if (typeof nuevo === "string" && nuevo && nuevo !== actual) elemento.textContent = nuevo;
  }

  function aplicarMetadataImagen(elemento) {
    const actual = elemento.getAttribute("alt") || "";
    const nuevo = nombresProductoGuardados[actual];
    if (typeof nuevo !== "string" || !nuevo || nuevo === actual) return;
    elemento.alt = nuevo;
    if (elemento.title === actual) elemento.title = nuevo;
    if (elemento.getAttribute("aria-label") === actual) elemento.setAttribute("aria-label", nuevo);
  }

  function aplicarTextosGuardados(textos) {
    textosGuardados = textos || {};
    obtenerElementosEditables().forEach((elemento) => {
      elementosProcesados.add(elemento);
      const valor = textosGuardados[crearRuta(elemento)];
      if (typeof valor === "string") {
        if (elemento.textContent !== valor) elemento.textContent = valor;
      } else {
        aplicarNombreProductoGuardado(elemento);
      }
    });
    document.querySelectorAll(".vista-producto-comprable img").forEach(aplicarMetadataImagen);
  }

  function incorporarElementosEditables() {
    obtenerElementosEditables().forEach((elemento) => {
      if (elementos.includes(elemento)) return;
      elementos.push(elemento);
      if (editando) {
        textosOriginales.set(elemento, elemento.textContent);
        elemento.contentEditable = "true";
        elemento.classList.add("editor-texto-activo");
      }
    });
  }

  function procesarElementoNuevo(elemento) {
    if (elementosProcesados.has(elemento)) return;
    if (elemento.closest(selectoresExcluidos) || elemento.children.length > 0) return;
    const texto = elemento.textContent.trim();
    if (!texto || texto.length > 500) return;

    elementosProcesados.add(elemento);
    const valorGuardado = textosGuardados[crearRuta(elemento)];
    if (!editando && typeof valorGuardado === "string") {
      if (elemento.textContent !== valorGuardado) elemento.textContent = valorGuardado;
    } else if (!editando) {
      aplicarNombreProductoGuardado(elemento);
    }

    if (!elementos.includes(elemento)) {
      elementos.push(elemento);
      if (editando) {
        textosOriginales.set(elemento, elemento.textContent);
        elemento.contentEditable = "true";
        elemento.classList.add("editor-texto-activo");
      }
    }
  }

  function procesarNodosAgregados(mutaciones) {
    mutaciones.forEach((mutacion) => {
      mutacion.addedNodes.forEach((nodo) => {
        if (nodo.nodeType !== 1) return;
        if (nodo.matches(elementosEditables)) procesarElementoNuevo(nodo);
        nodo.querySelectorAll(elementosEditables).forEach(procesarElementoNuevo);
        if (nodo.matches(".vista-producto-comprable img")) aplicarMetadataImagen(nodo);
        nodo.querySelectorAll(".vista-producto-comprable img").forEach(aplicarMetadataImagen);
      });
    });
  }

  function cargarTextosGuardados() {
    db.collection("contenidoSitio").doc(pagina).get().then((documento) => {
      if (!documento.exists) return;
      const datos = documento.data() || {};
      nombresProductoGuardados = datos.nombresProducto || {};
      aplicarTextosGuardados(datos.textos || {});
    }).catch((error) => console.error("Error al cargar textos del sitio:", error.message));
  }

  function crearInterfaz() {
    const interfaz = document.createElement("div");
    interfaz.className = "editor-root-ui";
    interfaz.innerHTML = `
      <button type="button" class="boton-editor-root" aria-label="Editar textos del sitio" title="Editar textos">⚙</button>
      <section class="panel-editor-root oculto" aria-label="Editor de textos">
        <h2>Editar textos</h2>
        <p class="texto-ayuda">Haz clic en los textos marcados y modifícalos directamente.</p>
        <div class="acciones-editor-root">
          <button type="button" class="guardar-editor-root">Guardar cambios</button>
          <button type="button" class="cancelar-editor-root">Cancelar</button>
        </div>
        <p class="estado-editor-root" aria-live="polite"></p>
      </section>`;
    document.body.appendChild(interfaz);
    return interfaz;
  }

  function actualizarEstado(interfaz, mensaje) {
    interfaz.querySelector(".estado-editor-root").textContent = mensaje;
  }

  function activarEdicion(interfaz) {
    if (observador) observador.disconnect();
    incorporarElementosEditables();
    textosOriginales = new Map(elementos.map((elemento) => [elemento, elemento.textContent]));
    elementos.forEach((elemento) => {
      elemento.contentEditable = "true";
      elemento.classList.add("editor-texto-activo");
    });
    editando = true;
    interfaz.classList.add("editor-root-en-edicion");
    actualizarEstado(interfaz, `${elementos.length} textos disponibles para editar.`);
  }

  function cerrarEdicion(interfaz, restaurar) {
    elementos.forEach((elemento) => {
      if (restaurar && textosOriginales.has(elemento)) elemento.textContent = textosOriginales.get(elemento);
      elemento.contentEditable = "false";
      elemento.classList.remove("editor-texto-activo");
    });
    editando = false;
    interfaz.classList.remove("editor-root-en-edicion");
    if (observador) observador.observe(document.body, { childList: true, subtree: true });
  }

  function sincronizarCambioDeNombre(anterior, nuevo) {
    if (!anterior || !nuevo || anterior === nuevo) return;
    nombresProductoGuardados[anterior] = nuevo;
    document.querySelectorAll(selectoresProducto).forEach((elemento) => {
      if (elemento.tagName === "IMG") {
        if (elemento.alt === anterior) elemento.alt = nuevo;
        if (elemento.title === anterior) elemento.title = nuevo;
        if (elemento.getAttribute("aria-label") === anterior) elemento.setAttribute("aria-label", nuevo);
      } else if (elemento.textContent.trim() === anterior) {
        elemento.textContent = nuevo;
      }
    });
  }

  function sincronizarNombreModalConTarjeta() {
    document.querySelectorAll(".modal-detalle-producto").forEach((modal) => {
      const indice = modal.dataset.indiceOpcion;
      if (!/^\d+$/.test(indice || "")) return;
      const titulo = modal.querySelector(".detalle-producto-info h2");
      const nombreTarjeta = document.querySelector(`.tarjeta-opcion[data-indice-opcion="${indice}"] .nombre-opcion`);
      const nombre = titulo ? titulo.textContent.trim() : "";
      if (nombreTarjeta && nombre && nombreTarjeta.textContent.trim() !== nombre) {
        nombreTarjeta.textContent = nombre;
      }
    });
  }

  function guardarEdicion(interfaz) {
    if (guardando) return;
    const usuario = auth.currentUser;
    if (!usuario || usuario.email !== EMAIL_ADMIN) {
      actualizarEstado(interfaz, "La sesión de administrador expiró. Recarga e inicia sesión nuevamente.");
      return;
    }

    guardando = true;
    actualizarEstado(interfaz, "Guardando...");
    let escritura;
    let nombresNuevos = { ...nombresProductoGuardados };
    let textos = {};
    let cambiosProducto = [];
    try {
      incorporarElementosEditables();
      sincronizarNombreModalConTarjeta();
      cambiosProducto = elementos
        .filter((elemento) => elemento.matches(selectoresNombreProducto))
        .map((elemento) => ({ anterior: textosOriginales.get(elemento), nuevo: elemento.textContent.trim() }))
        .filter((cambio) => cambio.anterior && cambio.nuevo && cambio.anterior !== cambio.nuevo);
      cambiosProducto.forEach(({ anterior, nuevo }) => {
        Object.keys(nombresNuevos).forEach((nombreBase) => {
          if (nombresNuevos[nombreBase] === anterior) nombresNuevos[nombreBase] = nuevo;
        });
        nombresNuevos[anterior] = nuevo;
      });
      elementos.forEach((elemento) => {
        textos[crearRuta(elemento)] = elemento.textContent.trim();
      });

      escritura = db.collection("contenidoSitio").doc(pagina).set({
        textos,
        nombresProducto: nombresNuevos,
        actualizadoEn: firebase.firestore.FieldValue.serverTimestamp(),
        actualizadoPor: usuario.uid
      }, { merge: true });
    } catch (error) {
      guardando = false;
      actualizarEstado(interfaz, "No se pudo iniciar el guardado. Recarga la página e inténtalo otra vez.");
      console.error("Error al iniciar el guardado de textos:", error);
      return;
    }

    let temporizador;
    const limite = new Promise((_, rechazar) => {
      temporizador = setTimeout(() => rechazar(new Error("timeout")), 12000);
    });

    Promise.race([Promise.resolve(escritura), limite]).then(() => {
      textosGuardados = textos;
      nombresProductoGuardados = nombresNuevos;
      cambiosProducto.forEach(({ anterior, nuevo }) => sincronizarCambioDeNombre(anterior, nuevo));
      cerrarEdicion(interfaz, false);
      actualizarEstado(interfaz, "Cambios guardados.");
    }).catch((error) => {
      actualizarEstado(interfaz, error.message === "timeout"
        ? "La conexión tardó demasiado. Revisa tu internet e inténtalo otra vez."
        : "No se pudieron guardar los cambios.");
      console.error("Error al guardar textos del sitio:", error);
    }).finally(() => {
      clearTimeout(temporizador);
      guardando = false;
    });
  }

  function iniciarParaRoot() {
    if (document.querySelector(".editor-root-ui")) return;
    const interfaz = crearInterfaz();
    const boton = interfaz.querySelector(".boton-editor-root");
    const panel = interfaz.querySelector(".panel-editor-root");
    boton.addEventListener("click", () => {
      panel.classList.toggle("oculto");
      if (!editando && !panel.classList.contains("oculto")) activarEdicion(interfaz);
    });
    interfaz.querySelector(".guardar-editor-root").addEventListener("click", () => guardarEdicion(interfaz));
    interfaz.querySelector(".cancelar-editor-root").addEventListener("click", () => cerrarEdicion(interfaz, true));
  }

  cargarTextosGuardados();
  observador = new MutationObserver(procesarNodosAgregados);
  observador.observe(document.body, { childList: true, subtree: true });
  auth.onAuthStateChanged((usuario) => {
    if (usuario && usuario.email === EMAIL_ADMIN) iniciarParaRoot();
  });
})();
