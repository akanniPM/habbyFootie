/* ═══════════════════════════════════════════════════════════
   js/collection.js  —  habbyFootie Collection Page
   ─────────────────────────────────────────────────────────
   Architecture note (Firebase-ready):
   · PRODUCTS array mirrors Firestore document schema exactly.
   · When Firebase is wired, replace loadProducts() with a
     Firestore query — all render/filter/sort code stays the same.
    ═══════════════════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────────
   1. CATEGORY & SUBCATEGORY DEFINITIONS
───────────────────────────────────────────── */
const CATEGORIES = [
    { id: 'all', label: 'All', subcategories: [] },
    {
        id: 'oxfords-derbys',
        label: 'Oxfords & Derbys',
        subcategories: [
            { id: 'cap-toe',          label: 'Cap Toe' },
            { id: 'plain-toe-oxford', label: 'Plain Toe Oxford' },
            { id: 'wingtip-oxford',   label: 'Wingtip Oxford' },
            { id: 'wholecut',         label: 'Wholecut' },
            { id: 'patent',           label: 'Patent Leather' },
            { id: 'spectator-oxford', label: 'Spectator' },
            { id: 'plain-toe-derby',  label: 'Plain Toe Derby' },
            { id: 'apron-toe',        label: 'Apron Toe' },
            { id: 'suede-derby',      label: 'Suede Derby' },
            { id: 'split-toe-derby',  label: 'Split Toe Derby' },
        ],
    },
    {
        id: 'loafers',
        label: 'Loafers',
        subcategories: [
            { id: 'penny',      label: 'Penny Loafer' },
            { id: 'tassel',     label: 'Tassel Loafer' },
            { id: 'horsebit',   label: 'Horsebit Loafer' },
            { id: 'belgian',    label: 'Belgian Loafer' },
            { id: 'kiltie',     label: 'Kiltie Loafer' },
            { id: 'venetian',   label: 'Venetian Loafer' },
            { id: 'driving-moc',label: 'Driving Moccasin' },
        ],
    },
    {
        id: 'brogues',
        label: 'Brogues',
        subcategories: [
            { id: 'full-brogue',      label: 'Full Brogue' },
            { id: 'semi-brogue',      label: 'Semi Brogue' },
            { id: 'quarter-brogue',   label: 'Quarter Brogue' },
            { id: 'longwing-brogue',  label: 'Longwing Brogue' },
            { id: 'spectator-brogue', label: 'Spectator Brogue' },
        ],
    },
    {
        id: 'monk-straps',
        label: 'Monk Straps',
        subcategories: [
            { id: 'single-monk', label: 'Single Monk Strap' },
            { id: 'double-monk', label: 'Double Monk Strap' },
            { id: 'triple-monk', label: 'Triple Monk Strap' },
            { id: 'suede-monk',  label: 'Suede Monk Strap' },
        ],
    },
    {
        id: 'boots',
        label: 'Boots',
        subcategories: [
            { id: 'chelsea',     label: 'Chelsea Boots' },
            { id: 'chukka',      label: 'Chukka Boots' },
            { id: 'desert',      label: 'Desert Boots' },
            { id: 'work',        label: 'Work Boots' },
            { id: 'combat',      label: 'Combat Boots' },
            { id: 'engineer',    label: 'Engineer Boots' },
            { id: 'jodhpur',     label: 'Jodhpur Boots' },
            { id: 'dress-boot',  label: 'Dress Boots' },
            { id: 'winter',      label: 'Winter Boots' },
        ],
    },
    {
        id: 'sneakers',
        label: 'Sneakers',
        subcategories: [
            { id: 'minimalist-trainer', label: 'Minimalist Trainer' },
            { id: 'retro-running',      label: 'Retro Running' },
            { id: 'high-top',           label: 'High-Top' },
            { id: 'low-top-court',      label: 'Low-Top Court' },
            { id: 'slip-on-sneaker',    label: 'Slip-On' },
            { id: 'platform-sneaker',   label: 'Platform' },
            { id: 'luxury-designer',    label: 'Luxury Designer' },
            { id: 'vegan-leather',      label: 'Vegan Leather' },
        ],
    },
    {
        id: 'casual-sandals',
        label: 'Casual & Sandals',
        subcategories: [
            { id: 'classic-moccasin',  label: 'Classic Moccasin' },
            { id: 'boat-shoe',         label: 'Boat Shoes' },
            { id: 'driving-shoe',      label: 'Driving Shoe' },
            { id: 'leather-slide',     label: 'Leather Slides' },
            { id: 'gladiator',         label: 'Gladiator Sandals' },
            { id: 'fisherman',         label: 'Fisherman Sandals' },
            { id: 'espadrille',        label: 'Espadrilles' },
            { id: 'palm-slipper',      label: 'Palm Slippers' },
            { id: 'half-shoe',         label: 'Half Shoes' },
        ],
    },
];

/* ─────────────────────────────────────────────
   2. PRODUCT DATA  (Firebase-ready schema)
   ─────────────────────────────────────────────
   When Firebase is wired:
     const snap = await getDocs(collection(db, 'products'));
     PRODUCTS = snap.docs.map(d => ({ id: d.id, ...d.data() }));
   Everything below stays the same.
───────────────────────────────────────────── */
// Note: PRODUCTS and IMG arrays are now loaded globally from js/products-data.js

/* ─────────────────────────────────────────────
   3. PAGINATION CONFIG
───────────────────────────────────────────── */
const PAGE_SIZE = 12;

/* ─────────────────────────────────────────────
   4. STATE
───────────────────────────────────────────── */
const state = {
    activeCategory:    'all',
    activeSubcategory: null,
    sort:              'new',
    page:              1,
    results:           [],
    lastDoc:           null,
    isFallback:        false,
};

/* ─────────────────────────────────────────────
   5. DOM REFS
───────────────────────────────────────────── */
const $grid          = document.getElementById('productGrid');
const $count         = document.getElementById('productCount');
const $catTabs       = document.getElementById('catTabs');
const $subchipsWrap  = document.getElementById('subchipsWrap');
const $subchips      = document.getElementById('subchips');
const $sortSelect    = document.getElementById('sortSelect');
const $activeFilters = document.getElementById('activeFilters');
const $filterPills   = document.getElementById('filterPills');
const $clearAll      = document.getElementById('clearAll');
const $emptyState    = document.getElementById('emptyState');
const $emptyReset    = document.getElementById('emptyReset');
const $loadMoreWrap  = document.getElementById('loadMoreWrap');
const $loadMoreBtn   = document.getElementById('loadMoreBtn');
const $loadMoreMeta  = document.getElementById('loadMoreMeta');

/* ─────────────────────────────────────────────
   6. HELPERS
───────────────────────────────────────────── */
function formatPrice(n) {
    return '\u20a6' + n.toLocaleString('en-NG');
}

function getCategoryDef(id) {
    return CATEGORIES.find(c => c.id === id) || CATEGORIES[0];
}

/* ─────────────────────────────────────────────
   7. FILTER & SORT (MOCK FALLBACK)
───────────────────────────────────────────── */
function filterAndSortFallback(append = false) {
    if (!append) {
        let list = [...PRODUCTS];

        // Category filter
        if (state.activeCategory !== 'all') {
            list = list.filter(p => p.category === state.activeCategory);
        }

        // Subcategory filter
        if (state.activeSubcategory) {
            list = list.filter(p => p.subcategory === state.activeSubcategory);
        }

        // Sort
        switch (state.sort) {
            case 'new':
                list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
                break;
            case 'popular':
                list.sort((a, b) => b.popular - a.popular);
                break;
            case 'price-asc':
                list.sort((a, b) => a.price - b.price);
                break;
            case 'price-desc':
                list.sort((a, b) => b.price - a.price);
                break;
        }

        state.results = list;
        state.page    = 1;
    } else {
        state.page += 1;
    }

    renderGrid(append);
}

/* ─────────────────────────────────────────────
   7b. FIRESTORE LIVE QUERY
───────────────────────────────────────────── */
async function loadProducts(append = false) {
    if (state.isFallback) {
        filterAndSortFallback(append);
        return;
    }

    try {
        const category = state.activeCategory !== 'all' ? state.activeCategory : null;
        const subcategory = state.activeSubcategory;
        const sort = state.sort;
        const lastDoc = append ? state.lastDoc : null;

        const res = await window.fetchProducts({
            category,
            subcategory,
            sort,
            pageSize: PAGE_SIZE,
            lastDoc,
        });

        // If initial load returns nothing, Firestore is likely empty -> trigger mock database
        if (!append && res.products.length === 0) {
            console.warn("Firestore 'products' collection is empty. Falling back to local mock records.");
            state.isFallback = true;
            filterAndSortFallback(false);
            return;
        }

        if (append) {
            state.results = [...state.results, ...res.products];
        } else {
            state.results = res.products;
        }
        state.lastDoc = res.lastDoc;

        renderGrid(append, res.products);
    } catch (err) {
        console.error("Firestore query error (falling back to mock database):", err);
        if (!append) {
            state.isFallback = true;
            filterAndSortFallback(false);
        }
    }
}

/* ─────────────────────────────────────────────
   8. RENDER PRODUCT CARD
───────────────────────────────────────────── */
function renderCard(product) {
    const outOfStock = !product.inStock;
    const badge      = product.badge
        ? `<span class="product-card__badge">${product.badge}</span>`
        : '';
    const oosOverlay = outOfStock
        ? `<div style="position:absolute;inset:0;background:rgba(10,10,10,0.55);display:grid;place-items:center;border-radius:4px;">
               <span style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.55);">Sold Out</span>
           </div>`
        : '';
    const quickAdd = outOfStock
        ? ''
        : `<div class="product-card__overlay">
               <button class="product-card__quick-add" type="button"
                   data-id="${product.id}"
                   aria-label="Quick add ${product.name} to cart">+ Quick Add</button>
           </div>`;

    const imgUrl = (product.imageURLs && product.imageURLs.length > 0)
        ? product.imageURLs[0]
        : (product.image || 'https://cdn.pixabay.com/photo/2021/03/08/12/06/oxford-shoes-6078951_1280.jpg');

    return `
    <article class="product-card product-card--dark" role="listitem" data-id="${product.id}">
        <div class="product-card__img-wrap" style="cursor:pointer;" onclick="goToProduct('${product.id}')">
            <img
                src="${imgUrl}"
                alt="${product.name}"
                loading="lazy"
            />
            ${quickAdd}
            ${badge}
            ${oosOverlay}
        </div>
        <div class="product-card__info product-card__info--dark" style="cursor:pointer;" onclick="goToProduct('${product.id}')">
            <span class="product-card__category">${getCategoryDef(product.category).label}</span>
            <h3 class="product-card__name">${product.name}</h3>
            <p class="product-card__price">${formatPrice(product.price)}</p>
        </div>
    </article>`;
}

/* ─────────────────────────────────────────────
   9. RENDER GRID
───────────────────────────────────────────── */
function renderGrid(append = false, newProducts = []) {
    const total = state.results.length;

    // Show empty state
    const isEmpty = total === 0;
    $emptyState.hidden  = !isEmpty;
    $grid.hidden        = isEmpty;

    if (isEmpty) {
        $count.textContent = 'No products found';
        $loadMoreWrap.hidden = true;
        return;
    }

    if (state.isFallback) {
        // Fallback local pagination
        const start   = (state.page - 1) * PAGE_SIZE;
        const end     = state.page * PAGE_SIZE;
        const visible = state.results.slice(0, end);
        const allTotal = state.results.length;

        if (!append) {
            $grid.innerHTML = visible.map(renderCard).join('');
        } else {
            const fragment = document.createDocumentFragment();
            const tmp = document.createElement('div');
            tmp.innerHTML = state.results.slice(start, end).map(renderCard).join('');
            while (tmp.firstChild) fragment.appendChild(tmp.firstChild);
            $grid.appendChild(fragment);
        }

        $count.textContent = `Showing ${Math.min(end, allTotal)} of ${allTotal} product${allTotal !== 1 ? 's' : ''} (Mock)`;
        $loadMoreWrap.hidden = end >= allTotal;
        if (allTotal > PAGE_SIZE) {
            const remaining = allTotal - end;
            $loadMoreMeta.textContent = end < allTotal
                ? `${remaining} more product${remaining !== 1 ? 's' : ''} to load`
                : '';
        }
        return;
    }

    // Live Firestore logic: state.results has all items fetched so far
    if (!append) {
        $grid.innerHTML = state.results.map(renderCard).join('');
    } else {
        const fragment = document.createDocumentFragment();
        const tmp = document.createElement('div');
        tmp.innerHTML = newProducts.map(renderCard).join('');
        while (tmp.firstChild) fragment.appendChild(tmp.firstChild);
        $grid.appendChild(fragment);
    }

    $count.textContent = `Showing ${total} product${total !== 1 ? 's' : ''} (Live)`;

    const hasMore = state.lastDoc !== null && newProducts.length === PAGE_SIZE;
    $loadMoreWrap.hidden = !hasMore;
    $loadMoreMeta.textContent = hasMore ? 'More products available' : '';
}

/* ─────────────────────────────────────────────
   10. RENDER SUBCATEGORY CHIPS
───────────────────────────────────────────── */
function renderSubchips() {
    const catDef = getCategoryDef(state.activeCategory);
    const subs   = catDef.subcategories;

    if (!subs.length || state.activeCategory === 'all') {
        $subchipsWrap.hidden = true;
        return;
    }

    $subchipsWrap.hidden = false;
    $subchips.innerHTML = subs.map(sub => `
        <button class="subchip${state.activeSubcategory === sub.id ? ' is-active' : ''}"
            data-sub="${sub.id}"
            type="button"
            aria-pressed="${state.activeSubcategory === sub.id}">
            ${sub.label}
        </button>
    `).join('');
}

/* ─────────────────────────────────────────────
   11. RENDER ACTIVE FILTER PILLS
───────────────────────────────────────────── */
function renderFilterPills() {
    const catDef = getCategoryDef(state.activeCategory);
    const pills  = [];

    if (state.activeCategory !== 'all') {
        pills.push({ id: 'cat', label: catDef.label });
    }
    if (state.activeSubcategory) {
        const subDef = catDef.subcategories.find(s => s.id === state.activeSubcategory);
        if (subDef) pills.push({ id: 'sub', label: subDef.label });
    }

    $activeFilters.hidden = pills.length === 0;

    $filterPills.innerHTML = pills.map(p => `
        <span class="filter-pill">
            ${p.label}
            <span class="material-symbols-outlined" data-remove="${p.id}"
                role="button" tabindex="0" aria-label="Remove ${p.label} filter">close</span>
        </span>
    `).join('');
}

/* ─────────────────────────────────────────────
   12. FULL REFRESH
───────────────────────────────────────────── */
async function refresh() {
    renderSubchips();
    renderFilterPills();
    await loadProducts(false);
}

/* ─────────────────────────────────────────────
   13. NAVBAR SCROLL SHADOW
───────────────────────────────────────────── */
(function () {
    const nav = document.getElementById('mainNav');
    const bar = document.getElementById('filterBar');
    if (!nav) return;

    window.addEventListener('scroll', () => {
        nav.classList.toggle('is-scrolled', window.scrollY > 8);
        if (bar) {
            const stuck = window.scrollY > (document.querySelector('.col-hero').offsetHeight + 40);
            bar.classList.toggle('is-stuck', stuck);
        }
    }, { passive: true });
})();

/* ─────────────────────────────────────────────
   14. EVENT LISTENERS
───────────────────────────────────────────── */

// Category tab clicks
$catTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.cat-tab');
    if (!tab) return;

    $catTabs.querySelectorAll('.cat-tab').forEach(t => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('is-active');
    tab.setAttribute('aria-selected', 'true');

    state.activeCategory    = tab.dataset.category;
    state.activeSubcategory = null;

    refresh();
});

// Subcategory chip clicks (delegated — chips are dynamically rendered)
$subchips.addEventListener('click', (e) => {
    const chip = e.target.closest('.subchip');
    if (!chip) return;

    const subId = chip.dataset.sub;
    // Toggle: clicking active chip clears the subcategory filter
    state.activeSubcategory = state.activeSubcategory === subId ? null : subId;

    refresh();
});

// Sort change
$sortSelect.addEventListener('change', () => {
    state.sort = $sortSelect.value;
    refresh();
});

// Remove individual filter pill
$filterPills.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove]');
    if (!removeBtn) return;

    const which = removeBtn.dataset.remove;
    if (which === 'cat') {
        state.activeCategory    = 'all';
        state.activeSubcategory = null;
        $catTabs.querySelectorAll('.cat-tab').forEach(t => {
            t.classList.toggle('is-active', t.dataset.category === 'all');
            t.setAttribute('aria-selected', t.dataset.category === 'all' ? 'true' : 'false');
        });
    } else if (which === 'sub') {
        state.activeSubcategory = null;
    }
    refresh();
});

// Clear all filters
$clearAll.addEventListener('click', () => {
    state.activeCategory    = 'all';
    state.activeSubcategory = null;
    $catTabs.querySelectorAll('.cat-tab').forEach(t => {
        t.classList.toggle('is-active', t.dataset.category === 'all');
        t.setAttribute('aria-selected', t.dataset.category === 'all' ? 'true' : 'false');
    });
    refresh();
});

// Empty state reset
$emptyReset.addEventListener('click', () => {
    state.activeCategory    = 'all';
    state.activeSubcategory = null;
    $catTabs.querySelectorAll('.cat-tab').forEach(t => {
        t.classList.toggle('is-active', t.dataset.category === 'all');
        t.setAttribute('aria-selected', t.dataset.category === 'all' ? 'true' : 'false');
    });
    refresh();
});

// Load More
$loadMoreBtn.addEventListener('click', async () => {
    if (state.isFallback) {
        filterAndSortFallback(true);
    } else {
        await loadProducts(true);
    }
});

// Quick Add button handler (delegated)
$grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.product-card__quick-add');
    if (!btn) return;

    const productId = btn.dataset.id;
    addToCart(productId);
});

/* ─────────────────────────────────────────────
   15. NAVIGATION
───────────────────────────────────────────── */

/**
 * Navigate to product detail page.
 * TODO: replace with router / Firebase product fetch when wired.
 */
function goToProduct(productId) {
    // Navigate to product detail page
    window.location.href = `product.html?id=${productId}`;
}

// Expose to window since script is loaded as an ES module (local scope)
window.goToProduct = goToProduct;

/* ─────────────────────────────────────────────
   16. CART (stub — wire to Firebase later)
───────────────────────────────────────────── */
function addToCart(productId) {
    // Search both live results and local mock database to be safe
    const product = state.results.find(p => p.id === productId) || PRODUCTS.find(p => p.id === productId);
    if (!product || !product.inStock) return;

    const countEl = document.getElementById('cartCount');
    if (countEl) {
        const current = parseInt(countEl.textContent, 10) || 0;
        countEl.textContent = current + 1;
    }

    // TODO: persist to localStorage / Firestore cart collection
    console.log('[habbyFootie] Added to cart:', product.name);
}

/* ─────────────────────────────────────────────
   17. INIT
───────────────────────────────────────────── */
// Parse category/subcategory from URL parameters
const urlParams = new URLSearchParams(window.location.search);
const catParam = urlParams.get('category');
const subcatParam = urlParams.get('subcategory');

if (catParam) {
    state.activeCategory = catParam;
    $catTabs.querySelectorAll('.cat-tab').forEach(t => {
        const isActive = t.dataset.category === catParam;
        t.classList.toggle('is-active', isActive);
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
}
if (subcatParam) {
    state.activeSubcategory = subcatParam;
}

refresh();
