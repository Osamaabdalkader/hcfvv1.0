import { 
    auth, database, ref, onValue, query, orderByChild, equalTo,
    onAuthStateChanged, signOut 
} from './firebase-config.js';

// عناصر DOM
const productsContainer = document.getElementById('products-container');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const typeFilter = document.getElementById('type-filter');
const locationFilter = document.getElementById('location-filter');
const priceFilter = document.getElementById('price-filter');
const authLink = document.getElementById('auth-link');

// حالة المستخدم
onAuthStateChanged(auth, (user) => {
    if (user) {
        // User is signed in
        authLink.innerHTML = '<i class="fas fa-user"></i> تسجيل الخروج';
        authLink.href = '#';
        authLink.addEventListener('click', (e) => {
            e.preventDefault();
            signOut(auth).then(() => {
                window.location.reload();
            }).catch((error) => {
                console.error('Error signing out:', error);
            });
        });
    } else {
        // User is signed out
        authLink.innerHTML = '<i class="fas fa-user"></i> تسجيل الدخول';
        authLink.href = 'login.html';
    }
});

// جلب وعرض المنتجات
function loadProducts(filters = {}) {
    const productsRef = ref(database, 'products');
    let productsQuery = productsRef;
    
    // تطبيق الفلاتر إذا وجدت
    if (filters.type) {
        productsQuery = query(productsRef, orderByChild('type'), equalTo(filters.type));
    }
    
    onValue(productsQuery, (snapshot) => {
        productsContainer.innerHTML = '';
        const data = snapshot.val();
        
        if (data) {
            Object.keys(data).forEach(key => {
                const product = data[key];
                // تطبيق باقي الفلاتر يدوياً
                if (filters.location && product.location !== filters.location) return;
                if (filters.price) {
                    const priceRanges = filters.price.split('-');
                    if (priceRanges.length === 2) {
                        const min = parseInt(priceRanges[0]);
                        const max = parseInt(priceRanges[1]);
                        if (product.price < min || product.price > max) return;
                    } else if (filters.price === '1000+') {
                        if (product.price < 1000) return;
                    }
                }
                if (filters.search && !product.title.toLowerCase().includes(filters.search.toLowerCase())) return;
                
                displayProduct(product);
            });
        } else {
            productsContainer.innerHTML = '<p class="no-products">لا توجد منتجات لعرضها</p>';
        }
    });
}

// عرض منتج واحد
function displayProduct(product) {
    const productCard = document.createElement('div');
    productCard.className = 'product-card';
    
    productCard.innerHTML = `
        <div class="product-image">
            <img src="${product.imageUrl || 'https://via.placeholder.com/300x200?text=No+Image'}" alt="${product.title}">
        </div>
        <div class="product-info">
            <h3 class="product-title">${product.title}</h3>
            <p class="product-description">${product.description}</p>
            <div class="product-meta">
                <span class="product-price">${product.price} ر.س</span>
                <span class="product-location"><i class="fas fa-map-marker-alt"></i> ${product.location}</span>
            </div>
        </div>
    `;
    
    productsContainer.appendChild(productCard);
}

// تطبيق الفلاتر والبحث
function applyFilters() {
    const filters = {
        type: typeFilter.value,
        location: locationFilter.value,
        price: priceFilter.value,
        search: searchInput.value
    };
    
    loadProducts(filters);
}

// أحداث المستخدم
searchBtn.addEventListener('click', applyFilters);
searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') applyFilters();
});
typeFilter.addEventListener('change', applyFilters);
locationFilter.addEventListener('change', applyFilters);
priceFilter.addEventListener('change', applyFilters);

// تحميل المنتجات عند بدء التشغيل
loadProducts();