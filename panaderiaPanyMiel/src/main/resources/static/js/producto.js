// ==================== GESTIÓN INICIO / CIERRE DE SESIÓN ====================
document.addEventListener("DOMContentLoaded", () => {
    const loginBtn = document.getElementById("login-btn");
    const logoutBtn = document.getElementById("logout-btn");

    // Verificar si está logueado (variable viene del JSP)
    const estaLogueado = typeof usuarioLogueado !== 'undefined' && usuarioLogueado === "true";

    if (estaLogueado) {
        if (loginBtn) loginBtn.style.display = "none";
        if (logoutBtn) logoutBtn.style.display = "block";
    } else {
        if (loginBtn) loginBtn.style.display = "block";
        if (logoutBtn) logoutBtn.style.display = "none";
    }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            window.location.href = "/auth/logout";
        });
    }

    // Inicializar funcionalidades
    inicializarFiltros();
    inicializarCarrito();
    inicializarModal();
    cargarCarritoDesdeServidor(); // 🔥 CAMBIADO: cargar desde servidor
});

// ==================== MENSAJE AL AGREGAR ====================
function mostrarMensaje(mensaje) {
    const mensajeDiv = document.getElementById('mensaje-carrito');
    if (!mensajeDiv) {
        console.warn('No se encontró el elemento #mensaje-carrito');
        return;
    }
    
    mensajeDiv.textContent = mensaje;
    mensajeDiv.style.display = 'block';
    mensajeDiv.style.opacity = '1';

    setTimeout(() => {
        mensajeDiv.style.opacity = '0';
        setTimeout(() => {
            mensajeDiv.style.display = 'none';
        }, 300);
    }, 2500);
}

// ==================== FILTROS Y BÚSQUEDA ====================
function inicializarFiltros() {
    const filtroBtns = document.querySelectorAll('.filtro-btn');
    const cajas = document.querySelectorAll('.box');
    const buscarInput = document.getElementById('buscarProducto');

    function aplicarFiltro(cat) {
        // Remover clase activa de todos los botones
        filtroBtns.forEach(b => b.classList.remove('activo'));
        
        // Agregar clase activa al botón clickeado
        const btnActivo = Array.from(filtroBtns).find(b => b.dataset.categoria === cat);
        if (btnActivo) btnActivo.classList.add('activo');

        const textoBusqueda = buscarInput ? buscarInput.value.trim().toLowerCase() : '';
        
        let productosVisibles = 0;

        cajas.forEach(box => {
            const categoria = (box.dataset.categoria || '').toLowerCase().trim();
            const nombre = (box.dataset.nombre || box.querySelector('h3')?.textContent || '').toLowerCase();
            const descripcion = (box.querySelector('p')?.textContent || '').toLowerCase();

            // 🔥 CORRECCIÓN: Normalizar todo a minúsculas
            const filtroNormalizado = cat.toLowerCase().trim();
            const categoriaNormalizada = categoria.toLowerCase().trim();
            
            // Debug
            console.log('Comparando:', {
                filtro: filtroNormalizado,
                categoria: categoriaNormalizada,
                coincide: filtroNormalizado === 'todos' || categoriaNormalizada === filtroNormalizado
            });

            const coincideCategoria = (filtroNormalizado === 'todos') || (categoriaNormalizada === filtroNormalizado);
            const coincideTexto = !textoBusqueda || nombre.includes(textoBusqueda) || descripcion.includes(textoBusqueda);

            if (coincideCategoria && coincideTexto) {
                box.style.display = 'inline-block'; // 🔥 CAMBIADO de '' a 'inline-block'
                productosVisibles++;
            } else {
                box.style.display = 'none';
            }
        });

        console.log('✅ Filtro aplicado:', cat, '| Productos visibles:', productosVisibles);
    }

    filtroBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            aplicarFiltro(btn.dataset.categoria);
        });
    });

    if (buscarInput) {
        buscarInput.addEventListener('input', () => {
            const activo = document.querySelector('.filtro-btn.activo')?.dataset.categoria || 'todos';
            aplicarFiltro(activo);
        });
    }

    // Aplicar filtro inicial
    aplicarFiltro('todos');
}

// ==================== CARRITO ====================
let carritoItems = [];

function inicializarCarrito() {
    const imgCarrito = document.getElementById('img-carrito');
    const carritoDiv = document.getElementById('carrito');
    const vaciarCarritoBtn = document.getElementById('vaciar-carrito');
    const comprarAhoraBtn = document.getElementById('comprar-ahora');
    const elementos1 = document.getElementById('lista-1');

    // Toggle del carrito
    if (imgCarrito && carritoDiv) {
        imgCarrito.addEventListener('click', () => {
            carritoDiv.style.display = carritoDiv.style.display === 'block' ? 'none' : 'block';
        });

        // Cerrar al hacer clic fuera
        document.addEventListener('click', (e) => {
            if (!carritoDiv.contains(e.target) && e.target !== imgCarrito) {
                carritoDiv.style.display = 'none';
            }
        });
    }

    // Vaciar carrito
    if (vaciarCarritoBtn) {
        vaciarCarritoBtn.addEventListener('click', vaciarCarrito);
    }

    // Ir a comprar
    if (comprarAhoraBtn) {
        comprarAhoraBtn.addEventListener('click', () => {
            const estaLogueado = typeof usuarioLogueado !== 'undefined' && usuarioLogueado === "true";

            if (estaLogueado) {
                window.location.href = "/resumencompra";
            } else {
                alert("Debes iniciar sesión para realizar una compra");
                window.location.href = "/login";
            }
        });
    }

    // Agregar productos al carrito
    if (elementos1) {
        elementos1.addEventListener('click', (e) => {
            if (e.target.classList.contains('agregar-carrito')) {
                e.preventDefault();
                const box = e.target.closest('.box');
                agregarAlCarrito(box);
            }
        });
    }

    // Eliminar del carrito
    if (carritoDiv) {
        carritoDiv.addEventListener('click', (e) => {
            if (e.target.classList.contains('borrar')) {
                e.preventDefault();
                const id = e.target.dataset.id;
                eliminarDelCarrito(id);
            }
        });
    }
}

// 🔥 FUNCIÓN CORREGIDA: Agregar al carrito con servidor
async function agregarAlCarrito(box) {
    const idProducto = parseInt(box.dataset.id);
    const nombre = box.dataset.nombre || box.querySelector('h3')?.textContent;
    const precio = parseFloat(box.dataset.precio);
    const imagen = box.dataset.imagen || box.querySelector('img')?.src;

    try {
        const response = await fetch('/api/carrito/agregar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                idProducto: idProducto,
                cantidad: 1
            })
        });

        const data = await response.json();

        if (data.success) {
            mostrarMensaje(`"${nombre}" añadido al carrito`);
            await cargarCarritoDesdeServidor(); // Recargar carrito
        } else {
            alert('Error al agregar producto: ' + (data.error || 'Error desconocido'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión al agregar producto');
    }
}

// 🔥 FUNCIÓN CORREGIDA: Eliminar del carrito con servidor
async function eliminarDelCarrito(idProducto) {
    try {
        const response = await fetch(`/api/carrito/eliminar/${idProducto}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            await cargarCarritoDesdeServidor(); // Recargar carrito
        } else {
            alert('Error al eliminar producto');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión al eliminar producto');
    }
}

// 🔥 FUNCIÓN CORREGIDA: Vaciar carrito con servidor
async function vaciarCarrito() {
    if (!confirm('¿Estás seguro de vaciar el carrito?')) return;

    try {
        const response = await fetch('/api/carrito/vaciar', {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            await cargarCarritoDesdeServidor(); // Recargar carrito
            mostrarMensaje('Carrito vaciado');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión al vaciar carrito');
    }
}

// 🔥 FUNCIÓN NUEVA: Cargar carrito desde el servidor
async function cargarCarritoDesdeServidor() {
    try {
        const response = await fetch('/api/carrito');
        const data = await response.json();

        carritoItems = data.items || [];
        renderizarCarrito();
    } catch (error) {
        console.error('Error al cargar carrito:', error);
        carritoItems = [];
        renderizarCarrito();
    }
}

function renderizarCarrito() {
    const lista = document.querySelector('#lista-carrito tbody');
    const totalCarrito = document.getElementById('total-carrito');

    if (!lista) return;

    lista.innerHTML = '';
    let total = 0;

    carritoItems.forEach(item => {
        const fila = document.createElement('tr');
        const subtotal = item.precio * item.cantidad;

        fila.innerHTML = `
            <td><img src="${item.imagen}" width="60" style="border-radius:6px;"></td>
            <td>${item.nombre}</td>
            <td>S/ ${item.precio.toFixed(2)}</td>
            <td>${item.cantidad}</td>
            <td><a href="#" class="borrar" data-id="${item.idProducto}" style="color:#dc3545; font-weight:bold;">X</a></td>
        `;

        lista.appendChild(fila);
        total += subtotal;
    });

    if (totalCarrito) {
        totalCarrito.textContent = `S/ ${total.toFixed(2)}`;
    }
}

// ==================== MODAL DE DETALLE ====================
let cantidadModal = 1;
let productoModalActual = null;

function inicializarModal() {
    const modal = document.getElementById('modal');
    const modalImagen = document.getElementById('modal-imagen');
    const modalTitulo = document.getElementById('modal-titulo');
    const modalDescripcion = document.getElementById('modal-descripcion');
    const modalPrecio = document.getElementById('modal-precio');
    const cantidadEl = document.getElementById('cantidad');
    const btnMas = document.getElementById('mas');
    const btnMenos = document.getElementById('menos');
    const btnAgregarModal = document.getElementById('agregar');
    const closeBtn = modal?.querySelector('.close');

    if (!modal) return;

    // Abrir modal desde botones .ver-detalle
    document.querySelectorAll('.ver-detalle').forEach(btn => {
        btn.addEventListener('click', () => {
            const box = btn.closest('.box');
            abrirModal({
                id: parseInt(box.dataset.id),
                nombre: box.dataset.nombre || box.querySelector('h3')?.textContent,
                precio: parseFloat(box.dataset.precio),
                descripcion: box.dataset.descripcion || box.querySelector('p')?.textContent,
                imagen: box.dataset.imagen || box.querySelector('img')?.src
            });
        });
    });

    function abrirModal(data) {
        productoModalActual = data;
        cantidadModal = 1;

        modalImagen.src = data.imagen || '';
        modalImagen.alt = data.nombre || '';
        modalTitulo.textContent = data.nombre || '';
        modalDescripcion.textContent = data.descripcion || '';
        modalPrecio.textContent = 'S/ ' + (data.precio || 0).toFixed(2);
        cantidadEl.textContent = '1';
        
        modal.style.display = 'flex';
        modal.setAttribute('aria-hidden', 'false');
    }

    function cerrarModal() {
        modal.style.display = 'none';
        modal.setAttribute('aria-hidden', 'true');
    }

    // Botones del modal
    if (closeBtn) closeBtn.addEventListener('click', cerrarModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });

    if (btnMas) {
        btnMas.addEventListener('click', () => {
            cantidadModal++;
            cantidadEl.textContent = String(cantidadModal);
        });
    }

    if (btnMenos) {
        btnMenos.addEventListener('click', () => {
            if (cantidadModal > 1) {
                cantidadModal--;
                cantidadEl.textContent = String(cantidadModal);
            }
        });
    }

    if (btnAgregarModal) {
        btnAgregarModal.addEventListener('click', async () => {
            if (!productoModalActual) return;

            try {
                const response = await fetch('/api/carrito/agregar', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        idProducto: productoModalActual.id,
                        cantidad: cantidadModal
                    })
                });

                const data = await response.json();

                if (data.success) {
                    await cargarCarritoDesdeServidor();
                    cerrarModal();
                    mostrarMensaje(`"${productoModalActual.nombre}" añadido al carrito`);
                } else {
                    alert('Error al agregar producto');
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Error de conexión');
            }
        });
    }

    // Cerrar con ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.style.display === 'flex') cerrarModal();
    });
}