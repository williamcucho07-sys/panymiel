document.addEventListener("DOMContentLoaded", async () => {

    const listaResumen = document.getElementById("lista-resumen");
    const totalResumen = document.getElementById("total-resumen");
    const subtotalResumen = document.getElementById("subtotal-resumen");

    // 🔥 Cargar carrito desde el servidor
    try {
        const response = await fetch('/api/carrito');
        
        if (!response.ok) {
            throw new Error('Error al cargar el carrito');
        }

        const data = await response.json();

        console.log('📦 Carrito recibido:', data); // Para debug

        if (!data.items || data.items.length === 0) {
            listaResumen.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#666;">Tu carrito está vacío. <a href="/producto" style="color:#fb9c15; text-decoration:underline;">Ir a comprar</a></td></tr>';
            if (subtotalResumen) subtotalResumen.textContent = 'S/ 0.00';
            if (totalResumen) totalResumen.textContent = 'S/ 0.00';
            
            // Deshabilitar botón de comprar
            const btnComprar = document.getElementById('btnComprar');
            if (btnComprar) {
                btnComprar.disabled = true;
                btnComprar.textContent = 'Carrito vacío';
            }
            return;
        }

        // Renderizar items
        let htmlItems = '';
        data.items.forEach(item => {
            const subtotalItem = item.precio * item.cantidad;

            htmlItems += `
                <tr>
                    <td><img src="${item.imagen}" class="img-resumen" style="width:60px; border-radius:10px;"></td>
                    <td>${item.nombre}</td>
                    <td>${item.cantidad}</td>
                    <td>S/ ${subtotalItem.toFixed(2)}</td>
                </tr>
            `;
        });

        listaResumen.innerHTML = htmlItems;

        // Mostrar totales
        if (subtotalResumen) subtotalResumen.textContent = `S/ ${data.subtotal.toFixed(2)}`;
        if (totalResumen) totalResumen.textContent = `S/ ${data.total.toFixed(2)}`;

    } catch (error) {
        console.error('❌ Error al cargar el carrito:', error);
        listaResumen.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#ff4444;">Error al cargar tu carrito. <a href="/producto" style="color:#fb9c15; text-decoration:underline;">Ir a comprar</a></td></tr>';
        alert('Error al cargar tu carrito. Por favor, recarga la página o regresa a productos.');
    }

    /* ===========================
                MODAL
    ============================ */

    const modal = document.getElementById("modalCompra");
    const btnComprar = document.getElementById("btnComprar");
    const formCompra = document.getElementById("formCompra");

    window.cerrarModalCompra = function () {
        modal.style.display = "none";
    };

    if (btnComprar) {
        btnComprar.addEventListener("click", async () => {
            // Verificar que haya items en el carrito
            try {
                const carritoResponse = await fetch('/api/carrito');
                const carritoData = await carritoResponse.json();

                if (!carritoData.items || carritoData.items.length === 0) {
                    alert("Tu carrito está vacío");
                    window.location.href = "/producto";
                    return;
                }

                modal.style.display = "block";
            } catch (error) {
                console.error('Error:', error);
                alert("Error al verificar el carrito");
            }
        });
    }

    document.querySelector(".close")?.addEventListener("click", cerrarModalCompra);

    window.addEventListener("click", (e) => {
        if (e.target === modal) cerrarModalCompra();
    });

    /* ===========================
          FORMULARIO COMPRA
    ============================ */

    if (formCompra) {
        formCompra.addEventListener("submit", async (e) => {
            e.preventDefault();

            // Obtener valores del formulario
            const direccion = document.getElementById("direccion").value.trim();
            const metodoEntrega = document.getElementById("metodoEntrega").value;
            const metodoPago = document.getElementById("metodoPago").value;
            const tipoComprobante = document.getElementById("tipoComprobante")?.value || "BOLETA";
            const numeroComprobante = document.getElementById("comprobante").value.trim();
            const observaciones = document.getElementById("observaciones")?.value.trim() || "";

            // Validaciones
            if (!metodoEntrega) {
                alert("Por favor selecciona un método de entrega");
                return;
            }

            if (!metodoPago) {
                alert("Por favor selecciona un método de pago");
                return;
            }

            if (metodoEntrega === "DELIVERY" && !direccion) {
                alert("Por favor ingresa una dirección para el delivery");
                return;
            }

            // 🔥 Obtener items del carrito desde el servidor
            let carritoData;
            try {
                const carritoResponse = await fetch('/api/carrito');
                carritoData = await carritoResponse.json();

                if (!carritoData.items || carritoData.items.length === 0) {
                    alert("Tu carrito está vacío");
                    window.location.href = "/producto";
                    return;
                }
            } catch (error) {
                console.error('Error al obtener carrito:', error);
                alert("Error al obtener el carrito. Intenta nuevamente.");
                return;
            }

            // Preparar items del pedido
            const items = carritoData.items.map(item => ({
                idProducto: item.idProducto,
                cantidad: item.cantidad
            }));

            // Crear objeto de pedido
            const pedidoData = {
                items: items,
                tipoEntrega: metodoEntrega,
                direccionEntrega: metodoEntrega === "DELIVERY" ? direccion : null,
                metodoPago: metodoPago,
                tipoComprobante: tipoComprobante,
                numeroComprobante: numeroComprobante || null,
                observaciones: observaciones
            };

            console.log("📦 Datos enviados al backend:", pedidoData);

            // Deshabilitar botón mientras se procesa
            const btnSubmit = formCompra.querySelector('button[type="submit"]');
            const textoOriginal = btnSubmit.textContent;
            btnSubmit.disabled = true;
            btnSubmit.textContent = "Procesando...";

            try {
                // Enviar pedido al backend
                const response = await fetch('/pedidos/crear', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(pedidoData)
                });

                const data = await response.json();

                console.log("📨 Respuesta del servidor:", data);

                if (response.ok && data.success) {
                    // Éxito
                    alert(`¡Compra realizada con éxito!\n\n✅ Número de pedido: ${data.idPedido}\n💰 Total: S/ ${data.total.toFixed(2)}\n\n¡Gracias por tu compra!`);
                    
                    // 🔥 Vaciar carrito en el servidor
                    try {
                        await fetch('/api/carrito/vaciar', { method: 'DELETE' });
                    } catch (err) {
                        console.error('Error al vaciar carrito:', err);
                    }
                    
                    // Cerrar modal
                    cerrarModalCompra();
                    
                    // Redirigir a página de confirmación o inicio
                    setTimeout(() => {
                        window.location.href = "/index";
                    }, 1000);

                } else {
                    // Error en la respuesta
                    console.error("❌ Error del servidor:", data);
                    alert("Error al procesar la compra:\n" + (data.error || "Error desconocido"));
                    btnSubmit.disabled = false;
                    btnSubmit.textContent = textoOriginal;
                }

            } catch (error) {
                console.error("❌ Error de conexión:", error);
                alert("Error de conexión. Por favor intenta nuevamente.");
                btnSubmit.disabled = false;
                btnSubmit.textContent = textoOriginal;
            }
        });
    }

});