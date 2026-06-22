/* ═══════════════════════════════════════════════════════════
   js/firebase.js  —  habbyFootie Firebase Initialization
   ─────────────────────────────────────────────────────────
   This script runs in compat mode (no ES Modules) to allow
   direct file:/// protocol access by copying path.
   ═══════════════════════════════════════════════════════════ */

const firebaseConfig = {
  apiKey: "AIzaSyCd0tcx1OgJS2pYY8WKgclZEDYZWcdJsHM",
  authDomain: "welted-fa60b.firebaseapp.com",
  projectId: "welted-fa60b",
  storageBucket: "welted-fa60b.firebasestorage.app",
  messagingSenderId: "68649505005",
  appId: "1:68649505005:web:7027fd16b51d517d7e7ce4"
};

let db = null;
let storage = null;
let auth = null;
let analytics = null;
let firebaseLoaded = false;

if (typeof firebase !== 'undefined') {
    try {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        storage = firebase.storage();
        auth = firebase.auth();
        try {
            analytics = firebase.analytics();
        } catch (e) {
            console.warn("Analytics not initialized:", e);
        }
        firebaseLoaded = true;
    } catch (err) {
        console.error("Firebase init failed:", err);
    }
} else {
    console.warn("Firebase SDK not loaded. App running in offline/fallback mode.");
}

// Helper: Query products from Firestore compat SDK
async function fetchProducts({
    category    = null,
    subcategory = null,
    sort        = 'new',
    pageSize    = 12,
    lastDoc     = null,
} = {}) {
    if (!firebaseLoaded) {
        throw new Error("Firebase not loaded");
    }

    const sortMap = {
        'new':        ['createdAt', 'desc'],
        'popular':    ['popular',   'desc'],
        'price-asc':  ['price',     'asc'],
        'price-desc': ['price',     'desc'],
    };
    const [sortField, sortDir] = sortMap[sort] || ['createdAt', 'desc'];

    let query = db.collection('products');

    if (category)    query = query.where('category', '==', category);
    if (subcategory) query = query.where('subcategory', '==', subcategory);

    query = query.orderBy(sortField, sortDir);

    if (lastDoc)     query = query.startAfter(lastDoc);
    query = query.limit(pageSize);

    const snap = await query.get();

    return {
        products: snap.docs.map(d => ({ id: d.id, ...d.data() })),
        lastDoc:  snap.docs[snap.docs.length - 1] ?? null,
    };
}

async function fetchProduct(productId) {
    if (!firebaseLoaded) {
        throw new Error("Firebase not loaded");
    }
    const snap = await db.collection('products').doc(productId).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
}

async function cartAdd(userId, product, size = null, qty = 1) {
    if (!firebaseLoaded) {
        throw new Error("Firebase not loaded");
    }
    const cartRef  = db.collection('carts').doc(userId);
    const key      = size ? `${product.id}_${size}` : product.id;
    return cartRef.set({
        items: {
            [key]: {
                productId: product.id,
                name:      product.name,
                price:     product.price,
                image:     product.image,
                size,
                quantity:  qty,
            },
        },
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
}

async function cartRemove(userId, itemKey) {
    if (!firebaseLoaded) {
        throw new Error("Firebase not loaded");
    }
    const cartRef = db.collection('carts').doc(userId);
    return cartRef.update({
        [`items.${itemKey}`]: firebase.firestore.FieldValue.delete(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
}

async function cartGet(userId) {
    if (!firebaseLoaded) {
        throw new Error("Firebase not loaded");
    }
    const snap = await db.collection('carts').doc(userId).get();
    return snap.exists ? snap.data() : { items: {} };
}

// Auth compat stubs
function login(email, password) {
    if (!firebaseLoaded) throw new Error("Firebase not loaded");
    return auth.signInWithEmailAndPassword(email, password);
}
function register(email, password) {
    if (!firebaseLoaded) throw new Error("Firebase not loaded");
    return auth.createUserWithEmailAndPassword(email, password);
}
function logout() {
    if (!firebaseLoaded) throw new Error("Firebase not loaded");
    return auth.signOut();
}
function onAuth(callback) {
    if (!firebaseLoaded) return;
    return auth.onAuthStateChanged(callback);
}

// Storage compat stubs
function getProductImageURL(productId, filename) {
    if (!firebaseLoaded) throw new Error("Firebase not loaded");
    return storage.ref(`products/${productId}/${filename}`).getDownloadURL();
}

function uploadProductImage(productId, filename, file) {
    if (!firebaseLoaded) throw new Error("Firebase not loaded");
    return storage.ref(`products/${productId}/${filename}`).put(file);
}

// Expose elements on window
window.firebaseConfig = firebaseConfig;
window.db = db;
window.storage = storage;
window.auth = auth;
window.analytics = analytics;
window.fetchProducts = fetchProducts;
window.fetchProduct = fetchProduct;
window.cartAdd = cartAdd;
window.cartRemove = cartRemove;
window.cartGet = cartGet;
window.login = login;
window.register = register;
window.logout = logout;
window.onAuth = onAuth;
window.getProductImageURL = getProductImageURL;
window.uploadProductImage = uploadProductImage;
