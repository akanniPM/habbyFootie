/* ═══════════════════════════════════════════════════════════
   js/cart.js  —  habbyFootie Cart Controller
   ═══════════════════════════════════════════════════════════ */

'use strict';

// DOM Elements
const $cartEmptyState      = document.getElementById('cartEmptyState');
const $cartGrid            = document.getElementById('cartGrid');
const $cartItemsList       = document.getElementById('cartItemsList');
const $cartSubtotal        = document.getElementById('cartSubtotal');
const $cartDelivery        = document.getElementById('cartDelivery');
const $cartGrandTotal      = document.getElementById('cartGrandTotal');
const $shippingIncentive   = document.getElementById('shippingIncentive');
const $shippingIncentiveTxt = document.getElementById('shippingIncentiveText');
const $checkoutBtn         = document.getElementById('checkoutBtn');

// Helper: Format Naira currency
function formatPrice(n) {
    return '\u20a6' + n.toLocaleString('en-NG');
}

// Get the correct image path
function getItemImageURL(item) {
    const defaultImg = 'https://cdn.pixabay.com/photo/2021/03/08/12/06/oxford-shoes-6078951_1280.jpg';
    if (!item.image) return defaultImg;
    if (item.image.startsWith('http') || item.image.startsWith('data:')) {
        return item.image;
    }
    // If it's a relative path starting with images/ or ../
    if (item.image.startsWith('images/') || item.image.startsWith('../')) {
        return item.image;
    }
    // Fallback to project products folder path if it's just a filename
    return `../images/products/${item.id}/${item.image}`;
}

// Update the Cart Counter Badge in the Header
function updateCartBadge() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    const countEl = document.getElementById('cartCount');
    if (countEl) {
        countEl.textContent = count;
    }
}

// Calculate subtotals, shipping fee, incentives, and total
function updateTotals(cart) {
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    
    // Free shipping threshold = 50,000 Naira
    const shippingThreshold = 50000;
    const flatDeliveryFee = 3000;
    
    const isFreeShipping = subtotal >= shippingThreshold;
    const deliveryFee = subtotal === 0 ? 0 : (isFreeShipping ? 0 : flatDeliveryFee);
    const grandTotal = subtotal + deliveryFee;

    // Update UI elements
    $cartSubtotal.textContent = formatPrice(subtotal);
    $cartDelivery.textContent = deliveryFee === 0 
        ? (subtotal === 0 ? formatPrice(0) : 'Free') 
        : formatPrice(deliveryFee);
    $cartGrandTotal.textContent = formatPrice(grandTotal);

    // Update shipping incentive strip
    if (subtotal === 0) {
        $shippingIncentive.style.display = 'none';
    } else if (isFreeShipping) {
        $shippingIncentive.style.background = 'rgba(201, 169, 110, 0.1)';
        $shippingIncentive.style.borderColor = 'var(--gold)';
        $shippingIncentiveTxt.innerHTML = 'Congratulations! You have unlocked <strong>Free Standard Shipping</strong>.';
    } else {
        const remaining = shippingThreshold - subtotal;
        $shippingIncentive.style.background = 'var(--dark-2)';
        $shippingIncentive.style.borderColor = 'var(--border-d)';
        $shippingIncentiveTxt.innerHTML = `Add <strong>${formatPrice(remaining)}</strong> more to unlock <strong>Free Shipping</strong>!`;
    }
}

// Render cart items to DOM
function renderCart() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    updateCartBadge();

    if (cart.length === 0) {
        $cartEmptyState.hidden = false;
        $cartGrid.hidden       = true;
        return;
    }

    $cartEmptyState.hidden = true;
    $cartGrid.hidden       = false;

    $cartItemsList.innerHTML = cart.map((item, index) => {
        const imageURL = getItemImageURL(item);
        const itemTotal = item.price * item.quantity;
        return `
        <div class="cart-item" data-id="${item.id}" data-size="${item.size}">
            <!-- Product detail column -->
            <div class="cart-item__product">
                <div class="cart-item__image-wrap">
                    <img src="${imageURL}" alt="${item.name}" onerror="this.src='https://cdn.pixabay.com/photo/2021/03/08/12/06/oxford-shoes-6078951_1280.jpg';" />
                </div>
                <div class="cart-item__details">
                    <a href="product.html?id=${item.id}" class="cart-item__name">${item.name}</a>
                    <div class="cart-item__meta">
                        <span>Size: ${item.size}</span>
                        <div class="cart-item__meta-divider"></div>
                        <span class="cart-item__price">${formatPrice(item.price)}</span>
                    </div>
                </div>
            </div>
            
            <!-- Quantity column -->
            <div class="cart-item__qty">
                <div class="quantity-selector">
                    <button class="qty-btn" type="button" aria-label="Decrease quantity" onclick="changeQuantity('${item.id}', '${item.size}', -1)">−</button>
                    <span class="qty-value">${item.quantity}</span>
                    <button class="qty-btn" type="button" aria-label="Increase quantity" onclick="changeQuantity('${item.id}', '${item.size}', 1)">+</button>
                </div>
                <button class="cart-item__remove-btn" type="button" onclick="removeItem('${item.id}', '${item.size}')">
                    <span class="material-symbols-outlined">close</span>
                    Remove
                </button>
            </div>
            
            <!-- Total price column -->
            <div class="cart-item__total">
                ${formatPrice(itemTotal)}
            </div>
        </div>
        `;
    }).join('');

    updateTotals(cart);
}

// Adjust quantity of cart item
function changeQuantity(id, size, change) {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const itemIndex = cart.findIndex(item => item.id === id && String(item.size) === String(size));
    
    if (itemIndex !== -1) {
        cart[itemIndex].quantity += change;
        
        // Remove if quantity becomes 0 or less
        if (cart[itemIndex].quantity <= 0) {
            cart.splice(itemIndex, 1);
        }
        
        localStorage.setItem('cart', JSON.stringify(cart));
        renderCart();
    }
}

// Remove item from cart
function removeItem(id, size) {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const filteredCart = cart.filter(item => !(item.id === id && String(item.size) === String(size)));
    
    localStorage.setItem('cart', JSON.stringify(filteredCart));
    renderCart();
}

// Expose modification handlers to window for inline onclick attributes
window.changeQuantity = changeQuantity;
window.removeItem = removeItem;

// Proceed to Checkout redirection stub
$checkoutBtn.addEventListener('click', () => {
    // If checkout.html is not created yet, alert the user
    // Otherwise, navigate there
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    if (cart.length === 0) return;
    
    alert("Proceeding to Checkout page. Next, we'll build the delivery form and connect to Paystack!");
    // window.location.href = 'checkout.html';
});

// Navbar scroll shadow hook
(function () {
    const nav = document.getElementById('mainNav');
    if (!nav) return;

    window.addEventListener('scroll', () => {
        nav.classList.toggle('is-scrolled', window.scrollY > 8);
    }, { passive: true });
})();

// Initialize Cart rendering
renderCart();
