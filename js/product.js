/* ═══════════════════════════════════════════════════════════
   js/product.js  —  habbyFootie Product Detail Controller
   ═══════════════════════════════════════════════════════════ */

'use strict';

// DOM Elements
const $skeletonView   = document.getElementById('skeletonView');
const $errorView      = document.getElementById('errorView');
const $detailView     = document.getElementById('productDetailView');

const $breadcrumbName = document.getElementById('breadcrumbProductName');
const $mainImg        = document.getElementById('mainProductImage');
const $thumbGallery   = document.getElementById('thumbGallery');
const $category       = document.getElementById('productCategory');
const $title          = document.getElementById('productTitle');
const $price          = document.getElementById('productPrice');
const $desc           = document.getElementById('productDesc');
const $sizeChips      = document.getElementById('sizeChips');
const $qtyMinus       = document.getElementById('qtyMinus');
const $qtyPlus        = document.getElementById('qtyPlus');
const $qtyVal         = document.getElementById('qtyVal');
const $addToCartBtn   = document.getElementById('addToCartBtn');
const $stockStatus    = document.getElementById('stockStatus');

// State
let selectedSize = null;
let currentQty = 1;
let activeProduct = null;

// Helper: Format Naira currency
function formatPrice(n) {
    return '\u20a6' + n.toLocaleString('en-NG');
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

// Render dynamic product content
function renderProduct(product) {
    activeProduct = product;
    
    // Core details
    $breadcrumbName.textContent = product.name;
    $title.textContent          = product.name;
    $price.textContent          = formatPrice(product.price);
    $desc.textContent           = product.description || 'Premium Goodyear-welted footwear crafted to age beautifully and last decades.';
    
    // Category mapping
    const catMap = {
        'oxfords-derbys': 'Oxfords & Derbys',
        'loafers': 'Loafers',
        'brogues': 'Brogues',
        'monk-straps': 'Monk Straps',
        'boots': 'Boots',
        'sneakers': 'Sneakers',
        'casual-sandals': 'Casual & Sandals'
    };
    $category.textContent = catMap[product.category] || 'Footwear';

    // Parse image options (live database imageURLs vs fallback fields)
    let images = [];
    if (product.imageURLs && product.imageURLs.length > 0) {
        images = product.imageURLs;
    } else if (product.images && product.images.length > 0) {
        images = product.images.map(img => img.startsWith('http') ? img : `../images/products/${product.id}/${img}`);
    } else {
        images = [product.image || 'https://cdn.pixabay.com/photo/2021/03/08/12/06/oxford-shoes-6078951_1280.jpg'];
    }

    // Set first view image
    $mainImg.src = images[0];
    $mainImg.alt = product.name;

    // Render Thumbnail Grid (if multiple images exist)
    if (images.length > 1) {
        $thumbGallery.innerHTML = images.map((img, idx) => `
            <button class="product-gallery__thumb${idx === 0 ? ' is-active' : ''}" 
                type="button" 
                data-index="${idx}"
                aria-label="View angle ${idx + 1}">
                <img src="${img}" alt="${product.name} angle ${idx + 1}" />
            </button>
        `).join('');
    } else {
        $thumbGallery.innerHTML = '';
    }

    // Render Sizes (EU)
    const sizes = product.sizes || [39, 40, 41, 42, 43, 44, 45];
    const inStock = product.inStock !== false && (product.stockCount === undefined || product.stockCount > 0);
    
    $sizeChips.innerHTML = sizes.map(size => {
        const disabled = !inStock;
        return `
            <button class="size-chip${disabled ? ' is-disabled' : ''}" 
                type="button" 
                data-size="${size}"
                ${disabled ? 'disabled' : ''}>
                ${size}
            </button>
        `;
    }).join('');

    // Stock indicators
    if (!inStock) {
        $stockStatus.innerHTML = `
            <span class="material-symbols-outlined" style="color:#ff4d4d; font-size:16px;">error</span>
            <span style="color:#ff4d4d;">Sold Out</span>
        `;
        $addToCartBtn.disabled = true;
        $addToCartBtn.textContent = 'Out of Stock';
        $addToCartBtn.style.opacity = '0.5';
    } else {
        const count = product.stockCount !== undefined ? product.stockCount : 10;
        $stockStatus.innerHTML = `
            <span class="material-symbols-outlined" style="color:var(--gold); font-size:16px; vertical-align:-3px;">verified</span>
            In Stock (${count} pairs available)
        `;
        $addToCartBtn.disabled = false;
        $addToCartBtn.textContent = 'Add to Cart';
        $addToCartBtn.style.opacity = '1';
    }

    // Swap loading wrapper
    $skeletonView.hidden = true;
    $errorView.hidden    = true;
    $detailView.hidden   = false;
}

// ─── EVENT LISTENERS ─────────────────────────────────────────

// Thumbnail Swapping with micro-fade transition
$thumbGallery.addEventListener('click', (e) => {
    const thumb = e.target.closest('.product-gallery__thumb');
    if (!thumb) return;

    $thumbGallery.querySelectorAll('.product-gallery__thumb').forEach(t => t.classList.remove('is-active'));
    thumb.classList.add('is-active');

    const img = thumb.querySelector('img');
    if (img) {
        $mainImg.style.opacity = '0.2';
        setTimeout(() => {
            $mainImg.src = img.src;
            $mainImg.style.opacity = '1';
        }, 150);
    }
});

// Size Selection
$sizeChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.size-chip');
    if (!chip || chip.classList.contains('is-disabled')) return;

    $sizeChips.querySelectorAll('.size-chip').forEach(c => c.classList.remove('is-active'));
    chip.classList.add('is-active');
    selectedSize = chip.dataset.size;
});

// Quantity Adjusters
$qtyMinus.addEventListener('click', () => {
    if (currentQty > 1) {
        currentQty--;
        $qtyVal.textContent = currentQty;
    }
});

$qtyPlus.addEventListener('click', () => {
    currentQty++;
    $qtyVal.textContent = currentQty;
});

// Add to Cart Action
$addToCartBtn.addEventListener('click', async () => {
    if (!selectedSize) {
        alert('Please select a size first.');
        return;
    }

    $addToCartBtn.textContent = 'Adding...';
    $addToCartBtn.disabled = true;

    try {
        // Increment cart counter instantly for optimal UX
        const countEl = document.getElementById('cartCount');
        if (countEl) {
            const current = parseInt(countEl.textContent, 10) || 0;
            countEl.textContent = current + currentQty;
        }

        // Save selection to LocalStorage (synced with e-commerce state)
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const existingIndex = cart.findIndex(item => item.id === activeProduct.id && item.size === selectedSize);
        if (existingIndex !== -1) {
            cart[existingIndex].quantity += currentQty;
        } else {
            cart.push({
                id: activeProduct.id,
                name: activeProduct.name,
                price: activeProduct.price,
                image: activeProduct.image || (activeProduct.imageURLs ? activeProduct.imageURLs[0] : ''),
                size: selectedSize,
                quantity: currentQty
            });
        }
        localStorage.setItem('cart', JSON.stringify(cart));

        console.log('[habbyFootie] Product added. Current local cart:', cart);
        
        $addToCartBtn.textContent = 'Added ✓';
        setTimeout(() => {
            $addToCartBtn.textContent = 'Add to Cart';
            $addToCartBtn.disabled = false;
        }, 1200);

    } catch (err) {
        console.error('Failed to add item to cart:', err);
        $addToCartBtn.textContent = 'Error';
        setTimeout(() => {
            $addToCartBtn.textContent = 'Add to Cart';
            $addToCartBtn.disabled = false;
        }, 1200);
    }
});

// ─── INITIALIZATION / LOADING ────────────────────────────────

// Initialize cart badge
updateCartBadge();

// Extract query parameter ID
const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get('id');

if (!productId) {
    $skeletonView.hidden = true;
    $errorView.hidden    = false;
} else {
    loadProductDetails(productId);
}

// Fetch details with three-level fallback
async function loadProductDetails(id) {
    console.log("[habbyFootie DEBUG] loadProductDetails called with ID:", id);
    console.log("[habbyFootie DEBUG] window.PRODUCTS:", window.PRODUCTS);
    console.log("[habbyFootie DEBUG] typeof window.PRODUCTS_CATALOGUE:", typeof window.PRODUCTS_CATALOGUE);
    console.log("[habbyFootie DEBUG] typeof PRODUCTS_CATALOGUE:", typeof PRODUCTS_CATALOGUE);
    
    try {
        // Level 1: Firestore Live Fetch
        if (typeof window.fetchProduct === 'function') {
            console.log("[habbyFootie DEBUG] Attempting Level 1: Firestore fetch...");
            const product = await window.fetchProduct(id);
            if (product) {
                console.log("[habbyFootie DEBUG] Level 1 Success:", product);
                renderProduct(product);
                return;
            }
            console.log("[habbyFootie DEBUG] Level 1 returned no product.");
        }
    } catch (err) {
        console.warn("Firestore fetch failed. Falling back to local catalog database:", err);
    }

    // Level 2: Local catalogue fallback (checking global PRODUCTS_CATALOGUE variable first, then fetch fallback)
    console.log("[habbyFootie DEBUG] Attempting Level 2: Local catalogue variable...");
    if (typeof window.PRODUCTS_CATALOGUE !== 'undefined') {
        const product = window.PRODUCTS_CATALOGUE.find(p => p.id === id);
        if (product) {
            console.log("[habbyFootie DEBUG] Level 2 Success (window.PRODUCTS_CATALOGUE):", product);
            renderProduct(product);
            return;
        }
    } else if (typeof PRODUCTS_CATALOGUE !== 'undefined') {
        console.log("[habbyFootie DEBUG] window.PRODUCTS_CATALOGUE is undefined, but PRODUCTS_CATALOGUE variable exists. Checking...");
        const product = PRODUCTS_CATALOGUE.find(p => p.id === id);
        if (product) {
            console.log("[habbyFootie DEBUG] Level 2 Success (PRODUCTS_CATALOGUE):", product);
            renderProduct(product);
            return;
        }
    } else {
        console.log("[habbyFootie DEBUG] PRODUCTS_CATALOGUE not in memory. Attempting file fetch...");
        try {
            const res = await fetch('../scripts/products-catalogue.json');
            if (res.ok) {
                const products = await res.json();
                const product = products.find(p => p.id === id);
                if (product) {
                    console.log("[habbyFootie DEBUG] Level 2 Success (JSON file fetch):", product);
                    renderProduct(product);
                    return;
                }
            }
        } catch (err) {
            console.warn("Catalog JSON fallback failed:", err);
        }
    }

    // Level 3: Inline PRODUCTS array (mock data from collection page)
    console.log("[habbyFootie DEBUG] Attempting Level 3: Inline PRODUCTS array fallback...");
    const mockList = window.PRODUCTS || [];
    console.log("[habbyFootie DEBUG] mockList size:", mockList.length);
    const mockProduct = mockList.find(p => p.id === id);
    if (mockProduct) {
        console.log("[habbyFootie DEBUG] Level 3 Success (window.PRODUCTS):", mockProduct);
        renderProduct(mockProduct);
        return;
    }

    console.log("[habbyFootie DEBUG] All fallbacks exhausted. Showing error view.");
    // All fallbacks exhausted — show error
    $skeletonView.hidden = true;
    $errorView.hidden    = false;
}
