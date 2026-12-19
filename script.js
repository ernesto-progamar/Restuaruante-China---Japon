tailwind.config = {
    theme: {
        extend: {
            colors: {
                obsidian: '#0f0f0f',
                charcoal: '#161616',
                slateDark: '#1e1e1e',
                gold: '#d4af37',
                goldLight: '#ebd07a',
                vermilion: '#c81d25',
                jade: '#2e8b57',
                jadeLight: '#3cb371',
            },
            fontFamily: {
                serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
                sans: ['"Plus Jakarta Sans"', 'sans-serif'],
            }
        }
    }
};

let menuData = [];
let cart = [];
let deliveryType = 'domicilio';
let currentFilter = 'todos';
const MAX_HOME_DISHES = 9;

async function cargarPlatillos() {
    const grid = document.getElementById('menu-grid');
    try {
        const res = await fetch('api/get_platillos.php');
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }

        const data = await res.json();
        if (data.error) {
            throw new Error(data.error);
        }

        menuData = data;
        renderMenu(currentFilter);
    } catch (err) {
        console.error('Error al cargar platillos:', err);
        if (grid) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-10 text-gray-400 text-sm">
                    No se pudieron cargar los platillos desde la base de datos. Revisa que Apache y MySQL (puerto 3307) estén activos.
                </div>
            `;
        }
    }
}

// Inicialización al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    loadCartState();
    cargarPlatillos();
    cargarResenas();
    setDeliveryType(deliveryType);
    updatePaymentFields();
    toggleGatewayNotice();

    const dateInput = document.getElementById('res-date');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.min = today;
        dateInput.value = today;
    }
});

// Renderizar tarjetas del menú según filtro (máximo 9 en index.html)
function renderMenu(filter) {
    currentFilter = filter;
    const grid = document.getElementById('menu-grid');
    if (!grid) return;

    const moreAction = document.getElementById('menu-more-action');
    const filtered = filter === 'todos'
        ? menuData
        : menuData.filter(item => item.category === filter);

    const visibleItems = filtered.slice(0, MAX_HOME_DISHES);
    const remainingCount = Math.max(0, filtered.length - MAX_HOME_DISHES);

    grid.innerHTML = visibleItems.map(item => {
        const badgeColor = item.origin === 'Japón'
            ? 'bg-vermilion/90 text-white'
            : item.origin === 'China'
                ? 'bg-jade/90 text-white'
                : 'bg-gold text-obsidian';

        const safeId = Number(item.id);
        const safePrice = Number(item.price) || 0;

        return `
            <article class="group bg-obsidian rounded-2xl overflow-hidden border border-white/10 hover:border-gold/50 transition-all duration-300 flex flex-col justify-between gold-glow animate-fade-in">
                <div>
                    <!-- Imagen con etiquetas -->
                    <div class="relative w-full h-56 overflow-hidden bg-slateDark">
                        <img src="${getDishImage(item)}" alt="${item.name}"
                             class="w-full h-full object-cover object-center block group-hover:scale-105 transition-transform duration-500"
                             onerror="this.onerror=null; this.src='https://placehold.co/600x400/1e1e1e/d4af37?text=${encodeURIComponent(item.name)}'">
                        <div class="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-black/30"></div>

                        <!-- Etiqueta Origen -->
                        <span class="absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-md ${badgeColor}">
                            ${item.origin || (item.category === 'japonesa' ? 'Japón' : item.category === 'china' ? 'China' : 'Casa')}
                        </span>
                        <!-- Subcategoría -->
                        <span class="absolute top-3.5 right-3.5 px-3 py-1 rounded-full text-[11px] font-medium bg-obsidian/80 backdrop-blur-md text-gold border border-gold/30">
                            ${item.subtag || 'Especialidad'}
                        </span>
                    </div>

                    <!-- Contenido -->
                    <div class="p-6 pb-4">
                        <div class="flex items-start justify-between gap-2 mb-2">
                            <h3 class="text-2xl font-bold text-white group-hover:text-gold transition-colors leading-tight">${item.name}</h3>
                        </div>
                        <p class="text-gray-400 text-sm leading-relaxed line-clamp-3">
                            ${getDishDescription(item)}
                        </p>
                    </div>
                </div>

                <!-- Precio y Botón Agregar -->
                <div class="px-6 pb-6 pt-3 flex items-center justify-between border-t border-white/5 mt-2">
                    <div>
                        <span class="text-xs text-gray-500 block">Precio</span>
                        <span class="text-xl font-bold text-gold">$${safePrice.toLocaleString('es-MX')} <span class="text-xs font-normal text-gray-400">MXN</span></span>
                    </div>
                    <button type="button" onclick="addToCart(${safeId})" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-charcoal hover:bg-gold text-white hover:text-obsidian border border-gold/40 hover:border-gold text-xs font-semibold transition-all active:scale-95 cursor-pointer">
                        <i class="fa-solid fa-plus"></i>
                        <span>Agregar</span>
                    </button>
                </div>
            </article>
        `;
    }).join('');

    if (moreAction) {
        if (remainingCount > 0) {
            const targetUrl = `menu-completo.html?categoria=${encodeURIComponent(filter)}`;
            moreAction.innerHTML = `
                <a href="${targetUrl}" class="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-charcoal hover:bg-gold text-gold hover:text-obsidian border border-gold/50 font-semibold text-sm transition-all shadow-lg">
                    <span>Ver ${remainingCount} platillo${remainingCount === 1 ? '' : 's'} restante${remainingCount === 1 ? '' : 's'}</span>
                    <i class="fa-solid fa-arrow-right"></i>
                </a>
            `;
        } else {
            moreAction.innerHTML = '';
        }
    }
}

// Filtrar menú y actualizar estado activo de botones
function filterMenu(category) {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        if (btn.dataset.filter === category) {
            btn.classList.remove('bg-obsidian', 'text-gray-300', 'border', 'border-white/10');
            btn.classList.add('bg-gold', 'text-obsidian', 'shadow-md');
        } else {
            btn.classList.add('bg-obsidian', 'text-gray-300', 'border', 'border-white/10');
            btn.classList.remove('bg-gold', 'text-obsidian', 'shadow-md');
        }
    });
    renderMenu(category);
}

// ==================== FUNCIONES DEL CARRITO ====================

function addToCart(id) {
    const targetId = Number(id);
    const product = menuData.find(p => Number(p.id) === targetId);
    if (!product) {
        console.warn('No se encontró el platillo con id:', id);
        return;
    }

    const existing = cart.find(item => Number(item.id) === targetId);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({
            ...product,
            id: targetId,
            price: Number(product.price) || 0,
            image: getDishImage(product),
            qty: 1
        });
    }

    saveCartState();
    updateCartUI();
    showToast(`"${product.name}" agregado a tu pedido`);
}

function updateQty(id, delta) {
    const targetId = Number(id);
    const index = cart.findIndex(item => Number(item.id) === targetId);
    if (index === -1) return;

    cart[index].qty += delta;
    if (cart[index].qty <= 0) {
        cart.splice(index, 1);
    }
    saveCartState();
    updateCartUI();
}

function setDeliveryType(type) {
    deliveryType = type === 'recoger' ? 'recoger' : 'domicilio';
    const btnDom = document.getElementById('btn-domicilio');
    const btnRec = document.getElementById('btn-recoger');
    const addressBox = document.getElementById('delivery-address-box');
    const pickupBox = document.getElementById('pickup-location-box');

    if (deliveryType === 'domicilio') {
        if (btnDom) btnDom.className = "py-2 rounded-lg text-xs font-semibold bg-gold text-obsidian transition-all";
        if (btnRec) btnRec.className = "py-2 rounded-lg text-xs font-semibold text-gray-400 hover:text-white transition-all";
        if (addressBox) addressBox.classList.remove('hidden');
        if (pickupBox) pickupBox.classList.add('hidden');
    } else {
        if (btnRec) btnRec.className = "py-2 rounded-lg text-xs font-semibold bg-gold text-obsidian transition-all";
        if (btnDom) btnDom.className = "py-2 rounded-lg text-xs font-semibold text-gray-400 hover:text-white transition-all";
        if (addressBox) addressBox.classList.add('hidden');
        if (pickupBox) pickupBox.classList.remove('hidden');
    }
    saveCartState();
    updateCartUI();
}

function updateCartUI() {
    const badge = document.getElementById('cart-badge');
    const itemsContainer = document.getElementById('cart-items');
    const subtotalEl = document.getElementById('cart-subtotal');
    const shippingEl = document.getElementById('cart-shipping');
    const totalEl = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('checkout-btn');

    const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);
    if (badge) badge.textContent = totalItems;

    if (cart.length === 0) {
        itemsContainer.innerHTML = `
            <div class="h-full flex flex-col items-center justify-center text-center py-12">
                <div class="w-16 h-16 rounded-full bg-obsidian border border-white/10 flex items-center justify-center text-gray-500 text-2xl mb-4">
                    <i class="fa-solid fa-bowl-rice"></i>
                </div>
                <p class="text-white font-medium mb-1">Tu pedido está vacío</p>
                <p class="text-xs text-gray-400 max-w-xs">Explora nuestra carta japonesa y china para agregar platillos a tu orden.</p>
            </div>
        `;
        subtotalEl.textContent = '$0.00 MXN';
        shippingEl.textContent = '$0.00 MXN';
        totalEl.textContent = '$0.00 MXN';
        checkoutBtn.disabled = true;
        return;
    }

    checkoutBtn.disabled = false;
    const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const shipping = deliveryType === 'domicilio' ? 45 : 0;
    const total = subtotal + shipping;

    subtotalEl.textContent = `$${subtotal.toLocaleString('es-MX')}.00 MXN`;
    shippingEl.textContent = shipping === 0 ? 'Gratis (Pick-Up)' : `$${shipping}.00 MXN`;
    totalEl.textContent = `$${total.toLocaleString('es-MX')}.00 MXN`;

    itemsContainer.innerHTML = cart.map(item => `
        <div class="flex items-center gap-3.5 p-3.5 rounded-xl bg-obsidian border border-white/10">
            <img src="${getDishImage(item)}" alt="${escapeHTML(item.name)}" class="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                 onerror="this.src='https://placehold.co/100x100/161616/d4af37?text=KJ'">
            <div class="flex-1 min-w-0">
                <h4 class="text-sm font-semibold text-white truncate">${escapeHTML(item.name)}</h4>
                <p class="text-xs text-gold font-medium mt-0.5">$${(item.price * item.qty).toLocaleString('es-MX')} MXN</p>
                <div class="flex items-center gap-2.5 mt-2">
                    <button type="button" onclick="updateQty(${item.id}, -1)" class="w-6 h-6 rounded-full bg-charcoal hover:bg-white/10 text-gray-300 flex items-center justify-center text-xs transition-colors">
                        <i class="fa-solid fa-minus"></i>
                    </button>
                    <span class="text-xs font-bold text-white w-4 text-center">${item.qty}</span>
                    <button type="button" onclick="updateQty(${item.id}, 1)" class="w-6 h-6 rounded-full bg-charcoal hover:bg-gold hover:text-obsidian text-gray-300 flex items-center justify-center text-xs transition-colors">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function toggleCart() {
    const drawer = document.getElementById('cart-drawer');
    const overlay = document.getElementById('cart-overlay');
    const isClosed = drawer.classList.contains('translate-x-full');

    if (isClosed) {
        drawer.classList.remove('translate-x-full');
        overlay.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    } else {
        drawer.classList.add('translate-x-full');
        overlay.classList.add('hidden');
        document.body.style.overflow = '';
    }
}

async function checkoutOrder() {
    if (!Array.isArray(cart) || cart.length === 0) return;

    const customerName = document.getElementById('order-name')?.value.trim() || '';
    const customerPhone = document.getElementById('order-phone')?.value.trim() || '';
    const paymentMethod = document.querySelector('input[name="payment-method"]:checked')?.value || 'Efectivo';

    const cashWith = document.getElementById('order-cash-with')?.value.trim() || '';
    const cardMode = document.getElementById('order-card-mode')?.value || 'Terminal al entregar';
    const transferRef = document.getElementById('order-transfer-ref')?.value.trim() || '';

    const street = document.getElementById('order-street')?.value.trim() || '';
    const colonia = document.getElementById('order-colonia')?.value.trim() || '';
    const cp = document.getElementById('order-cp')?.value.trim() || '';
    const ref = document.getElementById('order-ref')?.value.trim() || '';

    if (!customerName || !customerPhone) {
        showToast('Completa tu nombre y teléfono de contacto');
        return;
    }

    if (deliveryType === 'domicilio' && (!street || !colonia)) {
        showToast('Ingresa la calle y colonia para el envío a domicilio');
        return;
    }

    const subtotal = cart.reduce((acc, item) => acc + (Number(item.price) * Number(item.qty)), 0);
    const shipping = deliveryType === 'domicilio' ? 45 : 0;
    const total = subtotal + shipping;

    const fullAddress = deliveryType === 'domicilio'
        ? `${street}, ${colonia}${cp ? `, CP ${cp}` : ''}${ref ? ` (Ref: ${ref})` : ''}`
        : 'Pick-Up en Sucursal';

    let paymentDetailText = paymentMethod;
    if (paymentMethod === 'Efectivo' && cashWith) {
        paymentDetailText = `Efectivo (paga con $${Number(cashWith).toLocaleString('es-MX')} MXN)`;
    } else if (paymentMethod === 'Tarjeta') {
        paymentDetailText = `Tarjeta · ${cardMode}`;
    } else if (paymentMethod === 'Transferencia') {
        paymentDetailText = `Transferencia SPEI${transferRef ? ` (Ref: ${transferRef})` : ''}`;
    }

    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) checkoutBtn.disabled = true;

    let orderNumber = '';
    try {
        const res = await fetch('api/crear_pedido.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cliente_nombre: customerName,
                cliente_telefono: customerPhone,
                tipo_entrega: deliveryType,
                direccion: fullAddress,
                metodo_pago: paymentMethod,
                detalle_pago: paymentDetailText,
                subtotal,
                envio: shipping,
                total,
                items: cart.map(item => ({
                    id: item.id,
                    name: item.name,
                    price: item.price,
                    qty: item.qty
                }))
            })
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
            showToast(data.error || 'No se pudo guardar el pedido');
            if (checkoutBtn) checkoutBtn.disabled = false;
            return;
        }

        orderNumber = data.folio;
    } catch (err) {
        console.error('Error al guardar pedido:', err);
        showToast('Error de red al guardar el pedido');
        if (checkoutBtn) checkoutBtn.disabled = false;
        return;
    }

    const itemsContainer = document.getElementById('cart-items');
    const modeText = deliveryType === 'domicilio'
        ? `envío a domicilio (${escapeHTML(street)}, ${escapeHTML(colonia)}${cp ? `, ${escapeHTML(cp)}` : ''})`
        : 'recoger en sucursal (25 min)';

    let paymentDetailHtml = escapeHTML(paymentMethod);
    if (paymentMethod === 'Efectivo' && cashWith) {
        paymentDetailHtml = `Efectivo (paga con $${Number(cashWith).toLocaleString('es-MX')} MXN)`;
    } else if (paymentMethod === 'Tarjeta') {
        paymentDetailHtml = `Tarjeta · ${escapeHTML(cardMode)}`;
    } else if (paymentMethod === 'Transferencia') {
        paymentDetailHtml = `Transferencia SPEI${transferRef ? ` (Ref: ${escapeHTML(transferRef)})` : ''}`;
    }

    itemsContainer.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-center py-6 px-2 animate-fade-in">
            <div class="w-14 h-14 rounded-full bg-jade/20 border border-jade text-jadeLight flex items-center justify-center text-xl mb-3">
                <i class="fa-solid fa-utensils"></i>
            </div>
            <h4 class="text-2xl font-bold text-white mb-1">¡Orden en Cocina!</h4>
            <p class="text-xs text-gray-400 mb-3 max-w-xs">
                Gracias, <span class="text-white font-medium">${escapeHTML(customerName)}</span> (${escapeHTML(customerPhone)}). Preparamos tu pedido para ${modeText}.
            </p>
            <div class="w-full text-left bg-obsidian border border-white/10 rounded-xl p-3 text-xs space-y-1.5 mb-4">
                <div class="flex justify-between gap-2"><span class="text-gray-400">Pago:</span> <span class="text-white font-medium text-right">${paymentDetailHtml}</span></div>
                <div class="flex justify-between gap-2"><span class="text-gray-400">Total a pagar:</span> <span class="text-gold font-bold">$${total.toLocaleString('es-MX')}.00 MXN</span></div>
                ${ref ? `<div class="text-gray-400 pt-1 border-t border-white/5">Ref: ${escapeHTML(ref)}</div>` : ''}
            </div>
            <div class="px-4 py-2 rounded-lg bg-obsidian border border-gold/40 mb-4">
                <span class="text-[10px] uppercase tracking-widest text-gray-400 block">Folio de Pedido</span>
                <span class="font-mono text-lg font-bold text-gold">${escapeHTML(orderNumber)}</span>
            </div>
            <button type="button" onclick="finishOrderReset()" class="px-6 py-2.5 rounded-full bg-gold text-obsidian text-xs font-bold hover:bg-goldLight transition-colors">
                Continuar Explorando
            </button>
        </div>
    `;

    if (checkoutBtn) checkoutBtn.disabled = true;
    cart = [];
    saveCartState();
    const badge = document.getElementById('cart-badge');
    if (badge) badge.textContent = '0';


    

}

function finishOrderReset() {
    ['order-name', 'order-phone', 'order-street', 'order-colonia', 'order-cp', 'order-ref', 'order-cash-with', 'order-transfer-ref']
        .forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
    updateCartUI();
    toggleCart();
}
// ==================== RESERVACIONES ====================
async function handleReservation(e) {
    e.preventDefault();

    const name = document.getElementById('res-name').value.trim();
    const contact = document.getElementById('res-contact').value.trim();
    const date = document.getElementById('res-date').value;
    const time = document.getElementById('res-time').value;
    const guests = document.getElementById('res-guests').value;
    const zone = document.querySelector('input[name="res-zone"]:checked')?.value || 'Barra de Sushi';
    const notes = document.getElementById('res-notes').value.trim();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    let code = 'KJ-' + Math.floor(1000 + Math.random() * 9000);

    try {
        const res = await fetch('api/crear_reservacion.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nombre_completo: name,
                contacto: contact,
                fecha_reserva: date,
                horario: time,
                comensales: guests,
                zona: zone,
                peticiones_especiales: notes
            })
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
            if (typeof showToast === 'function') {
                showToast(data.error || 'No se pudo guardar la reservación en la base de datos');
            }
            if (submitBtn) submitBtn.disabled = false;
            return;
        }

        if (data.codigo_reserva) {
            code = data.codigo_reserva;
        }
    } catch (err) {
        console.error('Error al guardar reservación:', err);
        if (typeof showToast === 'function') {
            showToast('Error de conexión con el servidor al guardar la reservación');
        }
        if (submitBtn) submitBtn.disabled = false;
        return;
    }

    document.getElementById('res-code').textContent = code;

    const [year, month, day] = date.split('-');
    const formattedDate = (day && month && year) ? `${day}/${month}/${year}` : date;

    const safeName = typeof escapeHTML === 'function' ? escapeHTML(name) : name;
    const safeContact = typeof escapeHTML === 'function' ? escapeHTML(contact) : contact;
    const safeTime = typeof escapeHTML === 'function' ? escapeHTML(time) : time;
    const safeGuests = typeof escapeHTML === 'function' ? escapeHTML(guests) : guests;
    const safeZone = typeof escapeHTML === 'function' ? escapeHTML(zone) : zone;
    const safeNotes = typeof escapeHTML === 'function' ? escapeHTML(notes) : notes;

    document.getElementById('res-summary').innerHTML = `
        <div class="flex justify-between"><span class="text-gray-400">Titular:</span> <span class="text-white font-medium">${safeName}</span></div>
        <div class="flex justify-between"><span class="text-gray-400">Fecha y Hora:</span> <span class="text-gold font-medium">${formattedDate} · ${safeTime} hrs</span></div>
        <div class="flex justify-between"><span class="text-gray-400">Mesa:</span> <span class="text-white font-medium">${safeGuests}</span></div>
        <div class="flex justify-between"><span class="text-gray-400">Zona:</span> <span class="text-jadeLight font-medium">${safeZone}</span></div>
        <div class="flex justify-between"><span class="text-gray-400">Contacto:</span> <span class="text-gray-300">${safeContact}</span></div>
        ${safeNotes ? `<div class="pt-2 border-t border-white/10 text-xs text-gray-400">Nota: "${safeNotes}"</div>` : ''}
    `;

    document.getElementById('reservation-form').classList.add('hidden');
    document.getElementById('reservation-confirmation').classList.remove('hidden');
    if (submitBtn) submitBtn.disabled = false;
}

function resetReservation() {
    document.getElementById('reservation-form').reset();
    document.getElementById('reservation-confirmation').classList.add('hidden');
    document.getElementById('reservation-form').classList.remove('hidden');
}
// ==================== UTILIDADES UI ====================
function toggleMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    menu.classList.toggle('hidden');
}

let toastTimeout;
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-msg');
    toastMsg.textContent = message;

    toast.classList.remove('opacity-0', 'translate-y-2');
    toast.classList.add('opacity-100', 'translate-y-0');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.remove('opacity-100', 'translate-y-0');
        toast.classList.add('opacity-0', 'translate-y-2');
    }, 2600);
}

// ==================== RESEÑAS DE USUARIOS ====================
let selectedReviewRating = 5;
let reviewsData = [];

const ratingLabels = {
    1: '1 de 5 · Regular',
    2: '2 de 5 · Aceptable',
    3: '3 de 5 · Bueno',
    4: '4 de 5 · Muy Bueno',
    5: '5 de 5 · Excelente'
};

async function cargarResenas() {
    const list = document.getElementById('reviews-list');
    try {
        const res = await fetch('api/resenas.php');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        reviewsData = data.map(r => ({ ...r, rating: Number(r.rating) || 5 }));
        renderReviews();
    } catch (err) {
        console.error('Error al cargar reseñas:', err);
        if (list) {
            list.innerHTML = `
                <div class="bg-charcoal/90 border border-white/10 rounded-2xl p-6 text-center text-gray-400 text-sm">
                    No se pudieron cargar las reseñas desde la base de datos. Verifica que la tabla <code class="text-gold">resenas</code> exista en <code class="text-gold">kuro_jade_db</code> (puerto 3307).
                </div>
            `;
        }
    }
}

function setReviewRating(value) {
    selectedReviewRating = value;
    document.querySelectorAll('#star-selector .star-btn').forEach(btn => {
        const starVal = Number(btn.dataset.value);
        if (starVal <= value) {
            btn.classList.remove('text-gray-600');
            btn.classList.add('text-gold');
        } else {
            btn.classList.remove('text-gold');
            btn.classList.add('text-gray-600');
        }
    });

    const label = document.getElementById('rating-label');
    if (label) {
        label.textContent = ratingLabels[value] || `${value} de 5`;
    }
}

function renderStarsHTML(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += i <= rating
            ? '<span class="text-gold">★</span>'
            : '<span class="text-gray-600">★</span>';
    }
    return stars;
}

function renderReviews() {
    const list = document.getElementById('reviews-list');
    const avgEl = document.getElementById('avg-rating');
    const countEl = document.getElementById('total-reviews-count');
    if (!list) return;

    if (reviewsData.length > 0) {
        const sum = reviewsData.reduce((acc, r) => acc + r.rating, 0);
        const avg = (sum / reviewsData.length).toFixed(1);
        if (avgEl) avgEl.textContent = avg;
        if (countEl) {
            countEl.textContent = `Basado en ${reviewsData.length} reseña${reviewsData.length === 1 ? '' : 's'} verificada${reviewsData.length === 1 ? '' : 's'}`;
        }
    }

    list.innerHTML = reviewsData.map(rev => {
        const initial = rev.name.charAt(0).toUpperCase();
        return `
            <article class="bg-charcoal/90 border border-white/10 hover:border-gold/40 rounded-2xl p-6 transition-all gold-glow animate-fade-in">
                <div class="flex items-start justify-between gap-4 mb-3">
                    <div class="flex items-center gap-3.5">
                        <div class="w-11 h-11 rounded-full bg-obsidian border border-gold/40 text-gold font-serif font-bold text-lg flex items-center justify-center flex-shrink-0">
                            ${initial}
                        </div>
                        <div>
                            <h4 class="text-base font-bold text-white leading-tight">${rev.name}</h4>
                            <span class="text-xs text-gray-400">${rev.date}</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-0.5 text-base" aria-label="${rev.rating} de 5 estrellas">
                        ${renderStarsHTML(rev.rating)}
                    </div>
                </div>

                ${rev.dish ? `
                    <div class="mb-3">
                        <span class="inline-block px-3 py-1 rounded-full text-[11px] font-medium bg-obsidian text-jadeLight border border-jade/30">
                            Recomendó: ${rev.dish}
                        </span>
                    </div>
                ` : ''}

                <p class="text-gray-300 text-sm leading-relaxed">
                    “${rev.comment}”
                </p>
            </article>
        `;
    }).join('');
}

async function handleReviewSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('rev-name').value.trim();
    const dish = document.getElementById('rev-dish').value.trim();
    const comment = document.getElementById('rev-comment').value.trim();

    if (!name || !comment) return;

    try {
        const res = await fetch('api/resenas.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name,
                dish,
                rating: selectedReviewRating,
                comment
            })
        });

        const data = await res.json();
        if (!res.ok || data.error) {
            throw new Error(data.error || 'No se pudo guardar la reseña');
        }

        reviewsData.unshift({ ...data.review, rating: Number(data.review.rating) || selectedReviewRating });
        renderReviews();
        e.target.reset();
        setReviewRating(5);
        showToast('¡Gracias! Tu reseña quedó guardada');
    } catch (err) {
        console.error('Error al guardar reseña:', err);
        showToast('No se pudo guardar la reseña. Revisa la conexión.');
    }
}

const fallbackDescriptions = {
    'Otoro Nigiri (2 pzas)': 'Corte graso de ventresca de atún rojo sobre arroz avinagrado de grano corto con un toque de wasabi fresco y shoyu añejo.',
    'Pato Laqueado al Estilo Pekín': 'Pato horneado con piel crujiente glaseada en miel y especias chinas, servido con crepas de trigo, cebollín, pepino y salsa hoisin.',
    'Salmón Sake Nigiri (2 pzas)': 'Lámina fresca de salmón sobre arroz shari sazonado con vinagre de arroz, ideal para apreciar su textura suave y sabor limpio.'
};

function getDishDescription(item) {
    const rawDesc = (item.description || item.descripcion || '').trim();
    const genericText = 'Platillo preparado al momento en nuestra cocina.';

    if (rawDesc && rawDesc.toLowerCase() !== genericText.toLowerCase()) {
        return rawDesc;
    }

    if (fallbackDescriptions[item.name]) {
        return fallbackDescriptions[item.name];
    }

    if (item.category === 'japonesa') {
        return 'Preparación tradicional japonesa elaborada al momento con ingredientes frescos, arroz sazonado y condimentos auténticos.';
    }
    if (item.category === 'china') {
        return 'Receta clásica de cocina china cocinada al wok o vapor con aromas de jengibre, ajo, soya y especias orientales.';
    }
    if (item.category === 'bebidas') {
        return 'Bebida seleccionada para maridar con nuestra cocina oriental, servida a su temperatura óptima.';
    }
    if (item.category === 'postres') {
        return 'Cierre dulce de inspiración asiática con notas balanceadas, texturas suaves y toque artesanal.';
    }

    return 'Especialidad de la casa elaborada al momento con insumos seleccionados.';
}

const dishImagesById = {
    1: 'img/platillos/otoro-nigiri.jpeg',
    2: 'img/platillos/pato-pekin.jpeg',
    3: 'img/platillos/salmon-nigiri.jpeg',
    4: 'img/platillos/dragon-roll.jpeg',
    5: 'img/platillos/ramen-tonkotsu.jpeg',
    6: 'img/platillos/sashimi-mixto.jpeg',
    7: 'img/platillos/gyozas.jpeg',
    8: 'img/platillos/teppanyaki-wagyu.jpeg',
    9: 'img/platillos/dim-sum.jpeg',
    10: 'img/platillos/kung-pao.jpeg',
    11: 'img/platillos/cerdo-agridulce.jpeg',
    12: 'img/platillos/arroz-yangzhou.jpeg',
    13: 'img/platillos/baozi.jpeg',
    14: 'img/platillos/sake.jpeg',
    15: 'img/platillos/te-oolong.jpeg'
};

function getDishImage(item) {
    const rawImg = (item.image || item.imagen || '').trim();
    if (rawImg) return rawImg;

    const id = Number(item.id);
    if (dishImagesById[id]) return dishImagesById[id];

    return `https://placehold.co/600x400/1e1e1e/d4af37?text=${encodeURIComponent(item.name || 'Kuro & Jade')}`;
}

function toggleCashChange() {
    const method = document.querySelector('input[name="payment-method"]:checked')?.value || 'Efectivo';
    const cashBox = document.getElementById('cash-change-box');
    if (cashBox) {
        cashBox.classList.toggle('hidden', method !== 'Efectivo');
    }
}

function setDeliveryType(type) {
    deliveryType = type;
    const btnDom = document.getElementById('btn-domicilio');
    const btnRec = document.getElementById('btn-recoger');
    const addressBox = document.getElementById('delivery-address-box');
    const pickupBox = document.getElementById('pickup-location-box');

    if (type === 'domicilio') {
        btnDom.className = "py-2 rounded-lg text-xs font-semibold bg-gold text-obsidian transition-all";
        btnRec.className = "py-2 rounded-lg text-xs font-semibold text-gray-400 hover:text-white transition-all";
        if (addressBox) addressBox.classList.remove('hidden');
        if (pickupBox) pickupBox.classList.add('hidden');
    } else {
        btnRec.className = "py-2 rounded-lg text-xs font-semibold bg-gold text-obsidian transition-all";
        btnDom.className = "py-2 rounded-lg text-xs font-semibold text-gray-400 hover:text-white transition-all";
        if (addressBox) addressBox.classList.add('hidden');
        if (pickupBox) pickupBox.classList.remove('hidden');
    }
    updateCartUI();
}

function updatePaymentFields() {
    const method = document.querySelector('input[name="payment-method"]:checked')?.value || 'Efectivo';

    const cashBox = document.getElementById('payment-cash-box');
    const cardBox = document.getElementById('payment-card-box');
    const transferBox = document.getElementById('payment-transfer-box');

    if (cashBox) cashBox.classList.toggle('hidden', method !== 'Efectivo');
    if (cardBox) cardBox.classList.toggle('hidden', method !== 'Tarjeta');
    if (transferBox) transferBox.classList.toggle('hidden', method !== 'Transferencia');

    toggleGatewayNotice();
}

function escapeHTML(str = '') {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}


function toggleGatewayNotice() {
    const mode = document.getElementById('order-card-mode')?.value || '';
    const notice = document.getElementById('gateway-payment-notice');
    if (notice) {
        notice.classList.toggle('hidden', mode !== 'Pasarela de pago en línea');
    }
}

const CART_STORAGE_KEY = 'kuro_jade_cart_v1';
const DELIVERY_STORAGE_KEY = 'kuro_jade_delivery_v1';

function saveCartState() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
        localStorage.setItem(DELIVERY_STORAGE_KEY, deliveryType);
    } catch (err) {
        console.warn('No se pudo guardar el carrito en localStorage:', err);
    }
}

function loadCartState() {
    try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY);
        const savedDelivery = localStorage.getItem(DELIVERY_STORAGE_KEY);

        if (savedCart) {
            const parsed = JSON.parse(savedCart);
            if (Array.isArray(parsed)) {
                cart = parsed;
            }
        }
        if (savedDelivery === 'domicilio' || savedDelivery === 'recoger') {
            deliveryType = savedDelivery;
        }
    } catch (err) {
        console.warn('No se pudo restaurar el carrito:', err);
    }
}