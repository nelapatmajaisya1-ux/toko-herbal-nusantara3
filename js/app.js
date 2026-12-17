const STORAGE_KEYS = {
  users: 'hn_users',
  currentUser: 'hn_current_user',
  products: '',
  categories: 'hn_categories',
  brands: 'hn_brands',
  cart: 'hn_cart',
  orders: 'hn_orders',
  coupons: 'hn_coupons',
  shippings: 'hn_shippings',
  stockLogs: 'hn_stock_logs',
  activityLogs: 'hn_activity_logs',
  settings: 'hn_settings'
};

const loadJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || JSON.parse(JSON.stringify(fallback));
  } catch {
    return JSON.parse(JSON.stringify(fallback));
  }
};

let state = {
  users: loadJson(STORAGE_KEYS.users, DEFAULT_USERS),
  currentUser: loadJson(STORAGE_KEYS.currentUser, null),
  products: loadJson(STORAGE_KEYS.products, DEFAULT_PRODUCTS),
  categories: loadJson(STORAGE_KEYS.categories, DEFAULT_CATEGORIES),
  brands: loadJson(STORAGE_KEYS.brands, DEFAULT_BRANDS),
  cart: loadJson(STORAGE_KEYS.cart, []),
  orders: loadJson(STORAGE_KEYS.orders, []),
  coupons: loadJson(STORAGE_KEYS.coupons, DEFAULT_COUPONS),
  shippings: loadJson(STORAGE_KEYS.shippings, DEFAULT_SHIPPINGS),
  stockLogs: loadJson(STORAGE_KEYS.stockLogs, []),
  activityLogs: loadJson(STORAGE_KEYS.activityLogs, []),
  settings: loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  couponDiscountPct: 0,
  appliedCouponCode: '',
  customPhotoDataUrl: '',
  editingProductOriginalImage: '',
  pendingOrderId: null
};

const saveState = () => {
  try {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(state.users));
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(state.currentUser));
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(state.products));
    localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(state.categories));
    localStorage.setItem(STORAGE_KEYS.brands, JSON.stringify(state.brands));
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(state.cart));
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(state.orders));
    localStorage.setItem(STORAGE_KEYS.coupons, JSON.stringify(state.coupons));
    localStorage.setItem(STORAGE_KEYS.shippings, JSON.stringify(state.shippings));
    localStorage.setItem(STORAGE_KEYS.stockLogs, JSON.stringify(state.stockLogs));
    localStorage.setItem(STORAGE_KEYS.activityLogs, JSON.stringify(state.activityLogs));
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
    return true;
  } catch {
    showToast('Penyimpanan browser penuh. Gunakan foto lebih kecil atau URL.');
    return false;
  }
};

const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

const showToast = (msg) => {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
};

const openModal = (id) => document.getElementById(id).classList.add('open');
const closeModal = (id) => document.getElementById(id).classList.remove('open');

function addActivityLog(action, detail) {
  state.activityLogs.unshift({
    id: Date.now() + Math.random(),
    time: new Date().toLocaleString('id-ID'),
    actor: state.currentUser ? state.currentUser.name : 'Admin',
    action,
    detail
  });
  state.activityLogs = state.activityLogs.slice(0, 60);
}

// SPLASH SCREEN
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('opening-splash').classList.add('hide');
  }, 1900);
});

// STORE SETTINGS & NAV
function applyStoreSettings() {
  const s = state.settings;
  document.getElementById('storeBrandTitle').innerHTML = s.storeName.replace(/Herbal\s*/i, 'Herbal <strong>') + (s.storeName.includes('Herbal') ? '</strong>' : '');
  document.getElementById('footerStoreName').textContent = `🌿 ${s.storeName}`;
  document.getElementById('footerStoreAddress').textContent = s.address;
  document.getElementById('footerEmail').textContent = `Email: ${s.email}`;
  document.getElementById('footerWa').textContent = `WhatsApp: ${s.phone}`;
  const activeCoupons = state.coupons.filter(c => c.active).map(c => c.code);
  document.getElementById('heroPromoText').innerHTML = activeCoupons.length
    ? `Gunakan kode kupon: <strong>${activeCoupons.join(', ')}</strong> saat checkout.`
    : 'Promo spesial produk herbal pilihan tersedia hari ini.';
}

function updateNav() {
  const authBtn = document.getElementById('authBtn');
  const ordersBtn = document.getElementById('ordersBtn');
  const adminBtn = document.getElementById('adminBtn');
  const cartCount = document.getElementById('cartCount');

  cartCount.textContent = state.cart.reduce((sum, i) => sum + i.qty, 0);

  if (state.currentUser) {
    authBtn.textContent = `Keluar (${state.currentUser.name.split(' ')[0]})`;
    ordersBtn.style.display = 'inline-flex';
    adminBtn.style.display = state.currentUser.role === 'admin' ? 'inline-flex' : 'none';
  } else {
    authBtn.textContent = 'Masuk';
    ordersBtn.style.display = 'none';
    adminBtn.style.display = 'none';
  }
}

// CATEGORIES & SHIPPING DROPDOWNS
function populateCategories() {
  const sel = document.getElementById('categoryFilter');
  const prevVal = sel.value;
  sel.innerHTML = '<option value="all">Semua Kategori</option>' +
    state.categories.map(c => `<option value="${c}">${c}</option>`).join('');
  if ([...sel.options].some(o => o.value === prevVal)) sel.value = prevVal;
}

function populateShippingSelect() {
  const sel = document.getElementById('shipMethodSelect');
  const activeShips = state.shippings.filter(s => s.active);
  if (!activeShips.length) {
    sel.innerHTML = '<option value="12000">Pengiriman Standar — Rp 12.000</option>';
    return;
  }
  sel.innerHTML = activeShips.map(s =>
    `<option value="${s.cost}">${s.courier} — ${rupiah(s.cost)}</option>`
  ).join('');
}

// RENDER PRODUCTS
function renderProducts() {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  const cat = document.getElementById('categoryFilter').value;
  const sort = document.getElementById('sortFilter').value;

  let list = state.products.filter(p => {
    const matchQ = p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.brand || '').toLowerCase().includes(q);
    const matchCat = cat === 'all' || p.category === cat;
    return matchQ && matchCat;
  });

  if (sort === 'price-asc') list.sort((a, b) => (a.discountPrice || a.price) - (b.discountPrice || b.price));
  if (sort === 'price-desc') list.sort((a, b) => (b.discountPrice || b.price) - (a.discountPrice || a.price));
  if (sort === 'bestseller') list.sort((a, b) => b.sold - a.sold);

  const grid = document.getElementById('productGrid');
  if (!list.length) {
    grid.innerHTML = '<p class="muted">Produk tidak ditemukan.</p>';
    return;
  }

  grid.innerHTML = list.map(p => {
    const activePrice = p.discountPrice || p.price;
    const discPct = p.discountPrice && p.discountPrice < p.price
      ? Math.round((1 - p.discountPrice / p.price) * 100) : 0;
    return `
      <div class="product-card">
        <div class="product-img-wrap">
          ${discPct ? `<span class="disc-badge">-${discPct}%</span>` : ''}
          <img src="${p.image}" alt="${p.name}" />
        </div>
        <div class="product-body">
          <span class="product-cat">${p.category}</span>
          <h3 class="product-title">${p.name}</h3>
          <div class="price-row">
            <span class="price-now">${rupiah(activePrice)}</span>
            ${p.discountPrice ? `<span class="price-old">${rupiah(p.price)}</span>` : ''}
          </div>
          <div class="product-meta">Stok: ${p.stock} • Terjual: ${p.sold}</div>
          <div class="card-actions">
            <button class="btn-outline" style="flex:1" onclick="showDetail(${p.id})">Detail</button>
            <button class="btn-primary" style="flex:1" onclick="addToCart(${p.id})">+ Keranjang</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

window.showDetail = (id) => {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  const activePrice = p.discountPrice || p.price;
  document.getElementById('productModalContent').innerHTML = `
    <div class="detail-grid">
      <div class="detail-img"><img src="${p.image}" alt="${p.name}" /></div>
      <div>
        <span class="product-cat">${p.category} • ${p.brand || 'Herbal Nusantara'} • SKU: ${p.sku}</span>
        <h2 style="margin:6px 0;">${p.name}</h2>
        <div class="price-row" style="margin-bottom:10px;">
          <span class="price-now" style="font-size:1.3rem;">${rupiah(activePrice)}</span>
          ${p.discountPrice ? `<span class="price-old">${rupiah(p.price)}</span>` : ''}
        </div>
        <p class="muted" style="margin-bottom:14px;">${p.description}</p>
        <p style="font-size:0.88rem;margin-bottom:14px;"><strong>Varian:</strong> ${(p.variants || ['250g']).join(', ')} | <strong>Stok:</strong> ${p.stock}</p>
        <button class="btn-primary full" onclick="addToCart(${p.id}); closeModal('productModal');">Tambah ke Keranjang</button>
      </div>
    </div>
  `;
  openModal('productModal');
};

// CART & CHECKOUT
window.addToCart = (id) => {
  if (!state.currentUser) {
    showToast('Silakan login terlebih dahulu untuk menambah ke keranjang.');
    openModal('authModal');
    return;
  }
  const p = state.products.find(x => x.id === id);
  if (!p || p.stock <= 0) {
    showToast('Maaf, stok produk sedang habis.');
    return;
  }
  const existing = state.cart.find(i => i.productId === id);
  if (existing) {
    if (existing.qty >= p.stock) return showToast('Jumlah melebihi stok tersedia.');
    existing.qty++;
  } else {
    state.cart.push({ productId: id, qty: 1 });
  }
  saveState();
  updateNav();
  showToast(`${p.name} ditambahkan ke keranjang!`);
};

function getShippingFee() {
  const val = Number(document.getElementById('shipMethodSelect').value);
  return Number.isFinite(val) ? val : 12000;
}

function renderCart() {
  populateShippingSelect();
  const wrap = document.getElementById('cartItems');
  const sumWrap = document.getElementById('cartSummary');
  if (!state.cart.length) {
    wrap.innerHTML = '<p class="muted" style="padding:16px 0;">Keranjang Anda masih kosong.</p>';
    sumWrap.innerHTML = '';
    return;
  }

  let subtotal = 0;
  wrap.innerHTML = state.cart.map(item => {
    const p = state.products.find(x => x.id === item.productId);
    if (!p) return '';
    const price = p.discountPrice || p.price;
    const total = price * item.qty;
    subtotal += total;
    return `
      <div class="cart-item">
        <div>
          <strong>${p.name}</strong>
          <div class="muted">${rupiah(price)} × ${item.qty} = ${rupiah(total)}</div>
        </div>
        <div class="qty-ctrl">
          <button onclick="changeQty(${p.id}, -1)">-</button>
          <span>${item.qty}</span>
          <button onclick="changeQty(${p.id}, 1)">+</button>
        </div>
      </div>
    `;
  }).join('');

  const discount = Math.round(subtotal * (state.couponDiscountPct / 100));
  const shipping = getShippingFee();
  const grandTotal = Math.max(0, subtotal - discount + shipping);

  sumWrap.innerHTML = `
    <div>Subtotal: <strong>${rupiah(subtotal)}</strong></div>
    <div>Diskon Kupon (${state.appliedCouponCode || '-'}): <strong>-${rupiah(discount)}</strong></div>
    <div>Ongkos Kirim: <strong>${rupiah(shipping)}</strong></div>
    <hr style="margin:8px 0;border:none;border-top:1px solid var(--border);" />
    <div style="font-size:1.1rem;">Total Tagihan: <strong>${rupiah(grandTotal)}</strong></div>
  `;
}

window.changeQty = (productId, delta) => {
  const idx = state.cart.findIndex(i => i.productId === productId);
  if (idx === -1) return;
  const p = state.products.find(x => x.id === productId);
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  else if (state.cart[idx].qty > p.stock) state.cart[idx].qty = p.stock;
  saveState();
  updateNav();
  renderCart();
};

// CUSTOMER ORDERS
function renderOrders() {
  const list = state.orders.filter(o => o.userEmail === state.currentUser.email);
  const wrap = document.getElementById('ordersList');
  if (!list.length) {
    wrap.innerHTML = '<p class="muted">Belum ada riwayat pesanan.</p>';
    return;
  }
  wrap.innerHTML = list.map(o => `
    <div class="order-card">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <strong>${o.id}</strong>
        <span class="pill-tag" style="margin:0;">${o.status}</span>
      </div>
      <div class="muted" style="margin:6px 0;">${o.date} • ${o.method} • ${o.address}</div>
      ${o.trackingNumber ? `<div style="font-size:0.86rem;margin-bottom:4px;">No. Resi: <strong>${o.trackingNumber}</strong></div>` : ''}
      <div>Total: <strong>${rupiah(o.total)}</strong></div>
    </div>
  `).join('');
}

// PHOTO UPLOAD COMPRESSION HELPER
function compressImageFile(file, maxWidth = 520, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function updatePhotoPreview(src, labelText = 'Pratinjau foto produk') {
  const preview = document.getElementById('adminPhotoPreview');
  const txt = document.getElementById('adminPhotoSourceText');
  const fallback = makeProductSvg('FOTO PRODUK', '#eef4eb', '#4f7958', '🌿');
  preview.src = src || fallback;
  txt.textContent = labelText;
}

// ADMIN PANEL (10 SECTIONS)
function requireAdmin() {
  return state.currentUser && state.currentUser.role === 'admin';
}

function populateAdminSelects() {
  const catSel = document.getElementById('adminProdCategory');
  catSel.innerHTML = state.categories.map(c => `<option value="${c}">${c}</option>`).join('');

  const brandSel = document.getElementById('adminProdBrand');
  brandSel.innerHTML = state.brands.map(b => `<option value="${b}">${b}</option>`).join('');

  const stockSel = document.getElementById('stockProdSelect');
  stockSel.innerHTML = state.products.map(p => `<option value="${p.id}">${p.name} (Stok: ${p.stock})</option>`).join('');
}

function switchAdminSection(sectionName) {
  document.querySelectorAll('.admin-nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.adminSection === sectionName);
  });

  const sections = ['dashboard', 'products', 'master', 'inventory', 'orders', 'customers', 'promos', 'reports', 'logs', 'settings'];
  sections.forEach(s => {
    const el = document.getElementById('adminSection' + s.charAt(0).toUpperCase() + s.slice(1));
    if (el) el.style.display = s === sectionName ? 'block' : 'none';
  });

  const meta = {
    dashboard: ['Panel Operasional Toko Herbal Nusantara', 'Ringkasan statistik, pesanan terbaru, dan stok menipis.'],
    products: ['Produk & Varian', 'Kelola produk, foto produk sendiri (unggah/URL), harga promo, dan varian.'],
    master: ['Kategori & Produsen', 'Kelola kategori produk herbal dan daftar produsen/merek.'],
    inventory: ['Manajemen Stok', 'Sesuaikan stok masuk/keluar/opname dan pantau log pergerakan stok.'],
    orders: ['Pesanan & Pembayaran', 'Verifikasi pembayaran, perbarui status pesanan, dan input nomor resi.'],
    customers: ['Data Pelanggan', 'Kelola akun pelanggan dan status keaktifan akun.'],
    promos: ['Kupon & Pengiriman', 'Kelola kode diskon pelanggan dan layanan/tarif pengiriman.'],
    reports: ['Laporan Penjualan', 'Ringkasan omzet produk, cetak laporan, dan ekspor CSV.'],
    logs: ['Log Aktivitas', 'Riwayat tindakan admin pada sistem toko.'],
    settings: ['Pengaturan Toko', 'Ubah identitas kontak dan alamat toko.']
  };
  const [title, sub] = meta[sectionName] || meta.dashboard;
  document.getElementById('adminSectionTitle').textContent = title;
  document.getElementById('adminSectionSub').textContent = sub;
}

function resetAdminProductForm() {
  populateAdminSelects();
  document.getElementById('adminProdId').value = '';
  document.getElementById('adminFormTitle').textContent = '+ Tambah Produk Herbal, Varian & Foto';
  document.getElementById('adminProductForm').reset();
  document.getElementById('adminProdStock').value = '25';
  document.getElementById('adminProdVariants').value = '250g, 500g';
  document.getElementById('adminSaveProdBtn').textContent = 'Simpan Produk';
  document.getElementById('adminCancelEditBtn').style.display = 'none';
  state.customPhotoDataUrl = '';
  state.editingProductOriginalImage = '';
  updatePhotoPreview('', 'Belum ada foto unggahan — memakai ilustrasi otomatis');
}

function renderAdmin() {
  if (!requireAdmin()) return;
  populateAdminSelects();
  document.getElementById('adminCurrentName').textContent = state.currentUser.name;

  const paidRevenue = state.orders
    .filter(o => ['Dibayar', 'Diproses', 'Dikirim', 'Selesai'].includes(o.status))
    .reduce((s, o) => s + o.total, 0);
  const needProcess = state.orders.filter(o => ['Menunggu Pembayaran', 'Dibayar', 'Diproses'].includes(o.status)).length;
  const activeCustomers = state.users.filter(u => u.role === 'customer' && u.status === 'active').length;
  const lowStockItems = state.products.filter(p => p.stock <= 10);

  document.getElementById('adminStats').innerHTML = `
    <div class="stat-card"><strong>${rupiah(paidRevenue)}</strong><span>Total Pendapatan</span></div>
    <div class="stat-card"><strong>${state.orders.length}</strong><span>Total Pesanan</span></div>
    <div class="stat-card"><strong>${needProcess}</strong><span>Perlu Diproses</span></div>
    <div class="stat-card"><strong>${activeCustomers}</strong><span>Pelanggan Aktif</span></div>
    <div class="stat-card"><strong>${lowStockItems.length}</strong><span>Varian Stok Menipis</span></div>
  `;

  // 1. Recent Orders
  const recentBody = document.getElementById('adminRecentOrdersBody');
  if (!state.orders.length) {
    recentBody.innerHTML = '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px;">Belum ada transaksi masuk.</td></tr>';
  } else {
    recentBody.innerHTML = state.orders.slice(0, 5).map(o => `
      <tr>
        <td><strong>${o.id}</strong></td>
        <td>${o.userEmail}</td>
        <td><strong>${rupiah(o.total)}</strong></td>
        <td>${o.status}</td>
        <td><button type="button" class="btn-sm" onclick="switchAdminSection('orders')">Kelola</button></td>
      </tr>
    `).join('');
  }

  // Low Stock Alert
  const lowWrap = document.getElementById('adminLowStockList');
  if (!lowStockItems.length) {
    lowWrap.innerHTML = '<p class="muted" style="padding:12px 0;">Semua stok produk aman.</p>';
  } else {
    lowWrap.innerHTML = lowStockItems.map(p => `
      <div class="low-stock-row">
        <div><strong>${p.name}</strong><br /><small class="muted">${(p.variants || []).join(', ')}</small></div>
        <span class="low-stock-pill">Sisa ${p.stock}</span>
      </div>
    `).join('');
  }

  // 2. Products Table
  document.getElementById('adminProductRows').innerHTML = state.products.map(p => {
    const activePrice = p.discountPrice || p.price;
    return `
      <tr>
        <td>
          <div class="admin-prod-cell">
            <img src="${p.image}" alt="${p.name}" />
            <div>
              <strong>${p.name}</strong>
              <div class="muted" style="font-size:0.75rem;">${p.category} • ${p.sku}</div>
            </div>
          </div>
        </td>
        <td>
          <div>${(p.variants || []).join(', ')}</div>
          <small class="muted">${p.brand || '-'}</small>
        </td>
        <td>
          <strong>${rupiah(activePrice)}</strong>
          ${p.discountPrice ? `<div class="muted" style="font-size:0.74rem;text-decoration:line-through;">${rupiah(p.price)}</div>` : ''}
        </td>
        <td><strong>${p.stock}</strong></td>
        <td>
          <div class="row-actions">
            <button type="button" class="btn-sm" onclick="adminEditProduct(${p.id})">Edit</button>
            <button type="button" class="btn-danger-sm" onclick="adminDeleteProduct(${p.id})">Hapus</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  // 3. Master Data (Categories & Brands)
  document.getElementById('adminCategoryList').innerHTML = state.categories.map((c, idx) => `
    <div class="low-stock-row">
      <span>${c}</span>
      <button type="button" class="btn-danger-sm" onclick="adminDeleteCategory(${idx})">Hapus</button>
    </div>
  `).join('');

  document.getElementById('adminBrandList').innerHTML = state.brands.map((b, idx) => `
    <div class="low-stock-row">
      <span>${b}</span>
      <button type="button" class="btn-danger-sm" onclick="adminDeleteBrand(${idx})">Hapus</button>
    </div>
  `).join('');

  // 4. Stock Logs
  const stockLogsWrap = document.getElementById('adminStockLogs');
  stockLogsWrap.innerHTML = state.stockLogs.length
    ? state.stockLogs.map(l => `<div class="low-stock-row"><div><strong>${l.productName}</strong> (${l.typeLabel})<br /><small class="muted">${l.time}</small></div><strong>${l.summary}</strong></div>`).join('')
    : '<p class="muted">Belum ada catatan pergerakan stok.</p>';

  // 5. Orders Management
  renderAdminOrders();

  // 6. Customers
  document.getElementById('adminCustomerRows').innerHTML = state.users.map(u => `
    <tr>
      <td><strong>${u.name}</strong></td>
      <td>${u.email}</td>
      <td>${u.role}</td>
      <td>${u.status || 'active'}</td>
      <td>
        ${u.role === 'customer' ? `<button type="button" class="btn-sm" onclick="adminToggleCustomerStatus(${u.id})">Ubah Status</button>` : '<span class="muted">-</span>'}
      </td>
    </tr>
  `).join('');

  // 7. Coupons & Shipping
  document.getElementById('adminCouponList').innerHTML = state.coupons.map((c, idx) => `
    <div class="low-stock-row">
      <div><strong>${c.code}</strong> — Diskon ${c.discountPct}% (${c.active ? 'Aktif' : 'Nonaktif'})</div>
      <div class="row-actions">
        <button type="button" class="btn-sm" onclick="adminToggleCoupon(${idx})">Toggle</button>
        <button type="button" class="btn-danger-sm" onclick="adminDeleteCoupon(${idx})">Hapus</button>
      </div>
    </div>
  `).join('');

  document.getElementById('adminShippingList').innerHTML = state.shippings.map((s, idx) => `
    <div class="low-stock-row">
      <div><strong>${s.courier}</strong> — ${rupiah(s.cost)}</div>
      <button type="button" class="btn-danger-sm" onclick="adminDeleteShipping(${idx})">Hapus</button>
    </div>
  `).join('');

  // 8. Sales Reports
  const totalSoldUnits = state.products.reduce((s, p) => s + p.sold, 0);
  const estOmzet = state.products.reduce((s, p) => s + p.sold * (p.discountPrice || p.price), 0);
  document.getElementById('adminReportSummary').innerHTML = `
    <div class="stat-card"><strong>${totalSoldUnits}</strong><span>Total Unit Terjual</span></div>
    <div class="stat-card"><strong>${rupiah(estOmzet)}</strong><span>Estimasi Omzet Produk</span></div>
  `;
  document.getElementById('adminReportRows').innerHTML = state.products.map(p => {
    const unitPrice = p.discountPrice || p.price;
    return `
      <tr>
        <td>${p.name}</td>
        <td>${p.sold}</td>
        <td>${rupiah(unitPrice)}</td>
        <td><strong>${rupiah(p.sold * unitPrice)}</strong></td>
      </tr>
    `;
  }).join('');

  // 9. Activity Logs
  const actWrap = document.getElementById('adminActivityLogs');
  actWrap.innerHTML = state.activityLogs.length
    ? state.activityLogs.map(a => `<div class="low-stock-row"><div><strong>${a.action}</strong> — ${a.detail}<br /><small class="muted">${a.actor} • ${a.time}</small></div></div>`).join('')
    : '<p class="muted">Belum ada log aktivitas.</p>';

  // 10. Settings Form
  document.getElementById('setStoreName').value = state.settings.storeName;
  document.getElementById('setStoreWa').value = state.settings.phone;
  document.getElementById('setStoreEmail').value = state.settings.email;
  document.getElementById('setStoreAddress').value = state.settings.address;
}

function renderAdminOrders() {
  const wrap = document.getElementById('adminOrdersList');
  if (!state.orders.length) {
    wrap.innerHTML = '<p class="muted">Belum ada pesanan pelanggan masuk.</p>';
    return;
  }

  const statuses = ['Menunggu Pembayaran', 'Dibayar', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];
  wrap.innerHTML = state.orders.map(o => `
    <div class="admin-order-card">
      <div class="admin-order-head">
        <div><strong>${o.id}</strong> • <span class="muted">${o.userEmail}</span></div>
        <span class="pill-tag" style="margin:0;">${o.status}</span>
      </div>
      <div class="muted" style="font-size:0.84rem;">${o.date} • Metode: ${o.method} • Total: <strong>${rupiah(o.total)}</strong></div>
      <div class="muted" style="font-size:0.84rem;">Alamat: ${o.address}</div>
      <div class="admin-order-controls">
        <select id="status-${o.id}">
          ${statuses.map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
        <input type="text" id="resi-${o.id}" value="${o.trackingNumber || ''}" placeholder="Nomor resi pengiriman..." style="max-width:210px;" />
        <button type="button" class="btn-primary" style="padding:7px 12px;font-size:0.82rem;" onclick="adminUpdateOrder('${o.id}')">Simpan Status</button>
      </div>
    </div>
  `).join('');
}

window.adminEditProduct = (id) => {
  if (!requireAdmin()) return;
  const p = state.products.find(x => x.id === id);
  if (!p) return;

  switchAdminSection('products');
  populateAdminSelects();
  document.getElementById('adminProdId').value = p.id;
  document.getElementById('adminFormTitle').textContent = `Edit Produk: ${p.name}`;
  document.getElementById('adminProdName').value = p.name;
  document.getElementById('adminProdSku').value = p.sku;
  document.getElementById('adminProdCategory').value = p.category;
  document.getElementById('adminProdBrand').value = p.brand || state.brands[0] || 'Herbal Nusantara';
  document.getElementById('adminProdPrice').value = p.price;
  document.getElementById('adminProdDiscount').value = p.discountPrice || '';
  document.getElementById('adminProdStock').value = p.stock;
  document.getElementById('adminProdVariants').value = (p.variants || ['250g']).join(', ');
  document.getElementById('adminProdDesc').value = p.description || '';
  document.getElementById('adminProdFile').value = '';
  document.getElementById('adminProdImageUrl').value = /^https?:\/\//i.test(p.image) ? p.image : '';

  state.customPhotoDataUrl = '';
  state.editingProductOriginalImage = p.image;
  updatePhotoPreview(p.image, 'Foto produk saat ini (unggah file baru atau ganti URL untuk mengubah)');

  document.getElementById('adminSaveProdBtn').textContent = 'Perbarui Produk';
  document.getElementById('adminCancelEditBtn').style.display = 'inline-flex';
};

window.adminDeleteProduct = (id) => {
  if (!requireAdmin()) return;
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  state.products = state.products.filter(x => x.id !== id);
  state.cart = state.cart.filter(i => i.productId !== id);
  addActivityLog('Hapus Produk', `Menghapus produk "${p.name}"`);
  saveState();
  populateCategories();
  renderProducts();
  renderAdmin();
  updateNav();
  showToast(`Produk "${p.name}" dihapus.`);
};

window.adminDeleteCategory = (idx) => {
  if (!requireAdmin()) return;
  const removed = state.categories.splice(idx, 1)[0];
  addActivityLog('Hapus Kategori', `Menghapus kategori "${removed}"`);
  saveState();
  populateCategories();
  renderAdmin();
};

window.adminDeleteBrand = (idx) => {
  if (!requireAdmin()) return;
  const removed = state.brands.splice(idx, 1)[0];
  addActivityLog('Hapus Produsen', `Menghapus produsen "${removed}"`);
  saveState();
  renderAdmin();
};

window.adminToggleCustomerStatus = (userId) => {
  if (!requireAdmin()) return;
  const u = state.users.find(x => x.id === userId);
  if (!u) return;
  u.status = u.status === 'active' ? 'inactive' : 'active';
  addActivityLog('Status Pelanggan', `Status ${u.email} diubah menjadi ${u.status}`);
  saveState();
  renderAdmin();
};

window.adminToggleCoupon = (idx) => {
  if (!requireAdmin()) return;
  state.coupons[idx].active = !state.coupons[idx].active;
  addActivityLog('Status Kupon', `Kupon ${state.coupons[idx].code} diubah`);
  saveState();
  applyStoreSettings();
  renderAdmin();
};

window.adminDeleteCoupon = (idx) => {
  if (!requireAdmin()) return;
  const c = state.coupons.splice(idx, 1)[0];
  addActivityLog('Hapus Kupon', `Menghapus kupon ${c.code}`);
  saveState();
  applyStoreSettings();
  renderAdmin();
};

window.adminDeleteShipping = (idx) => {
  if (!requireAdmin()) return;
  const s = state.shippings.splice(idx, 1)[0];
  addActivityLog('Hapus Pengiriman', `Menghapus kurir ${s.courier}`);
  saveState();
  populateShippingSelect();
  renderAdmin();
};

window.adminUpdateOrder = (orderId) => {
  if (!requireAdmin()) return;
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;
  order.status = document.getElementById(`status-${orderId}`).value;
  order.trackingNumber = document.getElementById(`resi-${orderId}`).value.trim();
  addActivityLog('Update Pesanan', `Pesanan ${orderId} -> ${order.status}`);
  saveState();
  renderAdmin();
  showToast(`Pesanan ${orderId} diperbarui.`);
};

// CHATBOT LAYANAN PELANGGAN
const QUICK_REPLIES = [
  'Daftar Produk & Harga',
  'Rekomendasi Hangat & Imun',
  'Kode Promo / Kupon',
  'Cara Bayar & Ongkir',
  'Cek Pesanan Saya',
  'Kontak Admin'
];

function renderQuickReplies() {
  const wrap = document.getElementById('chatQuickReplies');
  wrap.innerHTML = QUICK_REPLIES.map(label =>
    `<button type="button" class="quick-chip" data-query="${label}">${label}</button>`
  ).join('');

  wrap.querySelectorAll('.quick-chip').forEach(btn => {
    btn.addEventListener('click', () => handleChatMessage(btn.dataset.query));
  });
}

function appendChatBubble(text, sender = 'bot', extraClass = '') {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `msg ${sender} ${extraClass}`.trim();
  div.innerHTML = text;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return div;
}

function generateBotReply(rawText) {
  const q = rawText.toLowerCase().trim();

  if (/halo|hai|hi|pagi|siang|sore|malam|assalamualaikum/i.test(q)) {
    return `Halo! Selamat datang di <strong>${state.settings.storeName}</strong> 🌿 Silakan ketik nama produk atau tekan tombol cepat di atas.`;
  }
  if (/promo|diskon|kupon|voucher|hemat/i.test(q)) {
    const active = state.coupons.filter(c => c.active).map(c => `<strong>${c.code}</strong> (${c.discountPct}%)`);
    return active.length
      ? `Kode kupon aktif: ${active.join(', ')}. Masukkan di Keranjang saat checkout!`
      : 'Belum ada kupon aktif saat ini.';
  }
  if (/bayar|pembayaran|qris|transfer|cod/i.test(q)) {
    return 'Kami mendukung pembayaran <strong>QRIS Instan</strong>, <strong>Transfer Bank BCA/Mandiri</strong>, dan <strong>COD</strong>. Login akun terlebih dahulu sebelum checkout.';
  }
  if (/kirim|ongkir|pengiriman|sampai|estimasi/i.test(q)) {
    const shipList = state.shippings.filter(s => s.active).map(s => `• <strong>${s.courier}</strong>: ${rupiah(s.cost)}`).join('<br />');
    return `Layanan pengiriman tersedia:<br />${shipList || '• Pengiriman Standar: Rp 12.000'}`;
  }
  if (/pesanan|riwayat|order|status/i.test(q)) {
    if (!state.currentUser) {
      return 'Silakan klik tombol <strong>Masuk</strong> di pojok kanan atas untuk melihat riwayat pesanan Anda.';
    }
    const myOrders = state.orders.filter(o => o.userEmail === state.currentUser.email);
    if (!myOrders.length) {
      return `Halo <strong>${state.currentUser.name}</strong>, belum ada pesanan pada akun Anda.`;
    }
    const latest = myOrders[0];
    return `Pesanan terbaru: <strong>${latest.id}</strong> — Status: <strong>${latest.status}</strong> (${rupiah(latest.total)}).`;
  }
  if (/kontak|admin|wa|whatsapp|email|cs|bantuan/i.test(q)) {
    return `Layanan pelanggan kami:<br />• WhatsApp: <strong>${state.settings.phone}</strong><br />• Email: <strong>${state.settings.email}</strong>`;
  }
  if (/rekomendasi|hangat|imun|daya tahan|pegal|stamina|minum|teh|seduh/i.test(q) && !/jahe|kunyit|temulawak|balsem|madu|rosella|teh/i.test(q)) {
    return 'Rekomendasi produk populer:<br />• <strong>Jahe Merah Instan Premium</strong> (Rp 36.000) — hangat &amp; daya tahan tubuh.<br />• <strong>Madu Hutan Murni Nusantara</strong> (Rp 79.000) — stamina &amp; kebugaran.<br />• <strong>Balsem Herbal Hangat Serai</strong> (Rp 24.000) — rasa hangat di tubuh.';
  }

  const matched = state.products.filter(p => {
    const inName = p.name.toLowerCase().includes(q);
    const inCat = p.category.toLowerCase().includes(q);
    const inKw = (p.keywords || []).some(k => q.includes(k) || k.includes(q));
    return inName || inCat || inKw;
  });

  if (matched.length > 0 && matched.length <= 3) {
    return matched.map(p => {
      const price = p.discountPrice || p.price;
      return `<strong>${p.name}</strong><br />Harga: <strong>${rupiah(price)}</strong> | Stok: ${p.stock} | Varian: ${(p.variants || []).join(', ')}<br /><span style="font-size:0.8rem;opacity:0.9;">${p.description}</span>`;
    }).join('<hr style="margin:8px 0;border:none;border-top:1px solid #d5e0d1;" />');
  }

  if (/daftar produk|katalog|semua produk|harga|stok/i.test(q) || matched.length > 3) {
    const items = state.products.map(p => {
      const price = p.discountPrice || p.price;
      return `• <strong>${p.name}</strong> — ${rupiah(price)} (Stok: ${p.stock})`;
    }).join('<br />');
    return `Daftar produk herbal kami:<br />${items}`;
  }

  return 'Maaf, saya belum menangkap pertanyaan Anda. Coba ketik nama produk (misal: <em>jahe merah</em>, <em>madu</em>, <em>kunyit</em>) atau tekan tombol cepat di atas ya!';
}

function handleChatMessage(text) {
  const clean = text.trim();
  if (!clean) return;
  appendChatBubble(clean, 'user');
  const typingEl = appendChatBubble('Mengetik...', 'bot', 'typing');

  setTimeout(() => {
    typingEl.remove();
    appendChatBubble(generateBotReply(clean), 'bot');
  }, 380);
}

// EVENT LISTENERS
document.addEventListener('DOMContentLoaded', () => {
  applyStoreSettings();
  populateCategories();
  populateShippingSelect();
  renderProducts();
  updateNav();
  renderQuickReplies();
  resetAdminProductForm();

  document.getElementById('searchInput').addEventListener('input', renderProducts);
  document.getElementById('searchBtn').addEventListener('click', renderProducts);
  document.getElementById('categoryFilter').addEventListener('change', renderProducts);
  document.getElementById('sortFilter').addEventListener('change', renderProducts);
  document.getElementById('shipMethodSelect').addEventListener('change', renderCart);

  document.getElementById('promoBtn').addEventListener('click', () => {
    const codes = state.coupons.filter(c => c.active).map(c => c.code);
    showToast(codes.length ? `Gunakan kode kupon ${codes.join(' atau ')} saat checkout!` : 'Promo spesial tersedia di katalog.');
  });

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  // Auth Tabs & Forms
  document.querySelectorAll('.auth-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.auth-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('loginForm').style.display = btn.dataset.tab === 'login' ? 'flex' : 'none';
      document.getElementById('registerForm').style.display = btn.dataset.tab === 'register' ? 'flex' : 'none';
    });
  });

  document.getElementById('authBtn').addEventListener('click', () => {
    if (state.currentUser) {
      state.currentUser = null;
      saveState();
      updateNav();
      showToast('Anda telah keluar.');
    } else {
      openModal('authModal');
    }
  });

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPassword').value;
    const user = state.users.find(u => u.email === email && u.password === pass);
    if (!user) return showToast('Email atau password salah.');
    if (user.status && user.status !== 'active') return showToast('Akun sedang tidak aktif.');
    state.currentUser = user;
    saveState();
    updateNav();
    closeModal('authModal');
    showToast(`Selamat datang, ${user.name}!`);

    if (user.role === 'admin') {
      resetAdminProductForm();
      switchAdminSection('dashboard');
      renderAdmin();
      openModal('adminModal');
    }
  });

  document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    if (state.users.some(u => u.email === email)) return showToast('Email sudah terdaftar.');
    const newUser = { id: Date.now(), name, email, password, role: 'customer', status: 'active' };
    state.users.push(newUser);
    state.currentUser = newUser;
    saveState();
    updateNav();
    closeModal('authModal');
    showToast('Pendaftaran berhasil!');
  });

  // Cart & Checkout
  document.getElementById('cartBtn').addEventListener('click', () => {
    renderCart();
    openModal('cartModal');
  });

  document.getElementById('applyCouponBtn').addEventListener('click', () => {
    const code = document.getElementById('couponInput').value.trim().toUpperCase();
    const found = state.coupons.find(c => c.active && c.code.toUpperCase() === code);
    if (found) {
      state.couponDiscountPct = found.discountPct;
      state.appliedCouponCode = found.code;
      showToast(`Kupon ${found.code} dipakai (Diskon ${found.discountPct}%)!`);
    } else {
      state.couponDiscountPct = 0;
      state.appliedCouponCode = '';
      showToast('Kode kupon tidak valid atau tidak aktif.');
    }
    renderCart();
  });

  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (!state.cart.length) return showToast('Keranjang masih kosong.');
    const address = document.getElementById('shipAddress').value.trim();
    if (!address) return showToast('Isi alamat pengiriman terlebih dahulu.');
    const method = document.getElementById('payMethod').value;

    let subtotal = 0;
    state.cart.forEach(item => {
      const p = state.products.find(x => x.id === item.productId);
      if (!p) return;
      subtotal += (p.discountPrice || p.price) * item.qty;
      p.stock = Math.max(0, p.stock - item.qty);
      p.sold += item.qty;
    });
    const discount = Math.round(subtotal * (state.couponDiscountPct / 100));
    const total = Math.max(0, subtotal - discount + getShippingFee());
    const orderId = 'HN-' + Math.floor(100000 + Math.random() * 900000);

    state.orders.unshift({
      id: orderId,
      userEmail: state.currentUser.email,
      date: new Date().toLocaleDateString('id-ID'),
      address,
      method,
      total,
      trackingNumber: '',
      status: method === 'QRIS' ? 'Menunggu Pembayaran' : 'Diproses'
    });

    state.cart = [];
    state.couponDiscountPct = 0;
    state.appliedCouponCode = '';
    state.pendingOrderId = orderId;
    saveState();
    updateNav();
    renderProducts();
    closeModal('cartModal');

    if (method === 'QRIS') {
      document.getElementById('qrisTotal').textContent = rupiah(total);
      openModal('qrisModal');
    } else {
      showToast(`Pesanan ${orderId} berhasil dibuat!`);
    }
  });

  document.getElementById('confirmPaidBtn').addEventListener('click', () => {
    const order = state.orders.find(o => o.id === state.pendingOrderId);
    if (order) order.status = 'Dibayar';
    saveState();
    closeModal('qrisModal');
    showToast('Pembayaran QRIS dikonfirmasi!');
  });

  document.getElementById('ordersBtn').addEventListener('click', () => {
    renderOrders();
    openModal('ordersModal');
  });

  // Admin Sidebar & Jump Buttons
  document.getElementById('adminBtn').addEventListener('click', () => {
    if (!requireAdmin()) return showToast('Akses khusus Admin.');
    resetAdminProductForm();
    switchAdminSection('dashboard');
    renderAdmin();
    openModal('adminModal');
  });

  document.querySelectorAll('.admin-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      switchAdminSection(btn.dataset.adminSection);
      renderAdmin();
    });
  });

  document.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchAdminSection(btn.dataset.jump);
      renderAdmin();
    });
  });

  const adminShell = document.querySelector('.admin-shell');
  document.getElementById('adminSidebarToggle').addEventListener('click', () => {
    adminShell.classList.toggle('sidebar-collapsed');
  });
  document.getElementById('adminSidebarClose').addEventListener('click', () => {
    adminShell.classList.add('sidebar-collapsed');
  });

  document.getElementById('adminViewStoreBtn').addEventListener('click', () => closeModal('adminModal'));
  document.getElementById('adminLogoutBtn').addEventListener('click', () => {
    state.currentUser = null;
    saveState();
    updateNav();
    closeModal('adminModal');
    showToast('Anda telah keluar dari Admin Panel.');
  });

  // Photo Upload & URL Listeners
  document.getElementById('adminProdFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      state.customPhotoDataUrl = compressed;
      document.getElementById('adminProdImageUrl').value = '';
      updatePhotoPreview(compressed, `File terpilih: ${file.name}`);
    } catch {
      showToast('Gagal membaca file gambar.');
    }
  });

  document.getElementById('adminProdImageUrl').addEventListener('input', (e) => {
    const url = e.target.value.trim();
    if (url) {
      state.customPhotoDataUrl = '';
      document.getElementById('adminProdFile').value = '';
      updatePhotoPreview(url, 'Menggunakan URL foto produk');
    } else if (!state.editingProductOriginalImage) {
      updatePhotoPreview('', 'Belum ada foto unggahan — memakai ilustrasi otomatis');
    }
  });

  document.getElementById('clearPhotoBtn').addEventListener('click', () => {
    state.customPhotoDataUrl = '';
    state.editingProductOriginalImage = '';
    document.getElementById('adminProdFile').value = '';
    document.getElementById('adminProdImageUrl').value = '';
    updatePhotoPreview('', 'Foto custom dihapus — akan memakai ilustrasi otomatis');
  });

  document.getElementById('adminCancelEditBtn').addEventListener('click', resetAdminProductForm);

  // Save Product
  document.getElementById('adminProductForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;

    const editId = Number(document.getElementById('adminProdId').value || 0);
    const name = document.getElementById('adminProdName').value.trim();
    const sku = document.getElementById('adminProdSku').value.trim();
    const category = document.getElementById('adminProdCategory').value;
    const brand = document.getElementById('adminProdBrand').value;
    const price = Number(document.getElementById('adminProdPrice').value);
    const discountRaw = Number(document.getElementById('adminProdDiscount').value);
    const discountPrice = discountRaw > 0 && discountRaw < price ? discountRaw : null;
    const stock = Math.max(0, Number(document.getElementById('adminProdStock').value));
    const variants = document.getElementById('adminProdVariants').value
      .split(',').map(v => v.trim()).filter(Boolean);
    const description = document.getElementById('adminProdDesc').value.trim();
    const urlVal = document.getElementById('adminProdImageUrl').value.trim();

    let finalImage = makeProductSvg(name, '#eef4eb', '#4f7958', '🌿');
    if (state.customPhotoDataUrl) {
      finalImage = state.customPhotoDataUrl;
    } else if (urlVal) {
      finalImage = urlVal;
    } else if (editId && state.editingProductOriginalImage) {
      finalImage = state.editingProductOriginalImage;
    }

    if (editId) {
      const p = state.products.find(x => x.id === editId);
      if (p) {
        p.name = name;
        p.sku = sku;
        p.category = category;
        p.brand = brand;
        p.price = price;
        p.discountPrice = discountPrice;
        p.stock = stock;
        p.variants = variants.length ? variants : ['250g'];
        p.description = description;
        p.image = finalImage;
      }
      addActivityLog('Edit Produk', `Memperbarui produk "${name}"`);
      if (!saveState()) return;
      showToast(`Produk "${name}" diperbarui.`);
    } else {
      const newProd = {
        id: Date.now(),
        sku,
        name,
        category,
        brand,
        price,
        discountPrice,
        stock,
        sold: 0,
        weight: variants[0] || '250g',
        variants: variants.length ? variants : ['250g'],
        keywords: [name.toLowerCase(), category.toLowerCase(), (brand || '').toLowerCase(), 'herbal'],
        image: finalImage,
        description
      };
      state.products.unshift(newProd);
      addActivityLog('Tambah Produk', `Menambahkan produk baru "${name}"`);
      if (!saveState()) {
        state.products.shift();
        return;
      }
      showToast(`Produk "${name}" ditambahkan!`);
    }

    populateCategories();
    renderProducts();
    renderAdmin();
    resetAdminProductForm();
  });

  // Master Data Forms
  document.getElementById('addCategoryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    const val = document.getElementById('newCategoryName').value.trim();
    if (!val || state.categories.includes(val)) return;
    state.categories.push(val);
    addActivityLog('Tambah Kategori', `Kategori "${val}"`);
    saveState();
    document.getElementById('newCategoryName').value = '';
    populateCategories();
    renderAdmin();
  });

  document.getElementById('addBrandForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    const val = document.getElementById('newBrandName').value.trim();
    if (!val || state.brands.includes(val)) return;
    state.brands.push(val);
    addActivityLog('Tambah Produsen', `Produsen "${val}"`);
    saveState();
    document.getElementById('newBrandName').value = '';
    renderAdmin();
  });

  // Stock Adjustment Form
  document.getElementById('stockAdjustForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    const prodId = Number(document.getElementById('stockProdSelect').value);
    const type = document.getElementById('stockTypeSelect').value;
    const qty = Math.max(0, Number(document.getElementById('stockQtyInput').value));
    const p = state.products.find(x => x.id === prodId);
    if (!p) return;

    let typeLabel = 'Masuk (+)';
    let summary = `+${qty}`;
    if (type === 'in') {
      p.stock += qty;
    } else if (type === 'out') {
      p.stock = Math.max(0, p.stock - qty);
      typeLabel = 'Keluar (-)';
      summary = `-${qty}`;
    } else {
      p.stock = qty;
      typeLabel = 'Set Stok (=)';
      summary = `= ${qty}`;
    }

    state.stockLogs.unshift({
      id: Date.now(),
      time: new Date().toLocaleString('id-ID'),
      productName: p.name,
      typeLabel,
      summary
    });
    addActivityLog('Penyesuaian Stok', `${p.name} (${summary})`);
    saveState();
    renderProducts();
    renderAdmin();
    showToast(`Stok ${p.name} diperbarui menjadi ${p.stock}.`);
  });

  // Customer Form
  document.getElementById('addCustomerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    const name = document.getElementById('custNameInput').value.trim();
    const email = document.getElementById('custEmailInput').value.trim();
    if (state.users.some(u => u.email === email)) return showToast('Email sudah digunakan.');
    state.users.push({ id: Date.now(), name, email, password: 'password', role: 'customer', status: 'active' });
    addActivityLog('Tambah Pelanggan', `${name} (${email})`);
    saveState();
    e.target.reset();
    renderAdmin();
    showToast('Pelanggan ditambahkan.');
  });

  // Coupon & Shipping Forms
  document.getElementById('addCouponForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    const code = document.getElementById('couponCodeInput').value.trim().toUpperCase();
    const discountPct = Number(document.getElementById('couponPctInput').value);
    if (!code) return;
    const existing = state.coupons.find(c => c.code === code);
    if (existing) existing.discountPct = discountPct;
    else state.coupons.push({ code, discountPct, active: true });
    addActivityLog('Simpan Kupon', `${code} (${discountPct}%)`);
    saveState();
    applyStoreSettings();
    e.target.reset();
    renderAdmin();
    showToast(`Kupon ${code} tersimpan.`);
  });

  document.getElementById('addShippingForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    const courier = document.getElementById('shipNameInput').value.trim();
    const cost = Math.max(0, Number(document.getElementById('shipCostInput').value));
    state.shippings.push({ id: Date.now(), courier, cost, active: true });
    addActivityLog('Tambah Pengiriman', `${courier} (${rupiah(cost)})`);
    saveState();
    populateShippingSelect();
    e.target.reset();
    renderAdmin();
    showToast('Jasa pengiriman ditambahkan.');
  });

  // Export CSV Report
  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    const header = ['SKU', 'Nama Produk', 'Kategori', 'Terjual', 'Harga Satuan', 'Estimasi Omzet'];
    const rows = state.products.map(p => {
      const unit = p.discountPrice || p.price;
      return [p.sku, `"${p.name}"`, `"${p.category}"`, p.sold, unit, p.sold * unit].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'laporan-penjualan-herbal-nusantara.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Laporan CSV diunduh.');
  });

  // Settings & Reset Demo
  document.getElementById('storeSettingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    state.settings = {
      storeName: document.getElementById('setStoreName').value.trim(),
      phone: document.getElementById('setStoreWa').value.trim(),
      email: document.getElementById('setStoreEmail').value.trim(),
      address: document.getElementById('setStoreAddress').value.trim()
    };
    addActivityLog('Pengaturan Toko', 'Memperbarui identitas toko');
    saveState();
    applyStoreSettings();
    showToast('Pengaturan toko disimpan.');
  });

  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    if (!requireAdmin()) return;
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    state = {
      users: JSON.parse(JSON.stringify(DEFAULT_USERS)),
      currentUser: JSON.parse(JSON.stringify(DEFAULT_USERS[0])),
      products: JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)),
      categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
      brands: JSON.parse(JSON.stringify(DEFAULT_BRANDS)),
      cart: [],
      orders: [],
      coupons: JSON.parse(JSON.stringify(DEFAULT_COUPONS)),
      shippings: JSON.parse(JSON.stringify(DEFAULT_SHIPPINGS)),
      stockLogs: [],
      activityLogs: [],
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      couponDiscountPct: 0,
      appliedCouponCode: '',
      customPhotoDataUrl: '',
      editingProductOriginalImage: '',
      pendingOrderId: null
    };
    saveState();
    applyStoreSettings();
    populateCategories();
    populateShippingSelect();
    renderProducts();
    renderAdmin();
    updateNav();
    resetAdminProductForm();
    showToast('Seluruh data demo berhasil direset.');
  });

  // Chatbot Controls
  const chatBox = document.getElementById('chatBox');
  document.getElementById('chatToggle').addEventListener('click', () => chatBox.classList.toggle('open'));
  document.getElementById('chatClose').addEventListener('click', () => chatBox.classList.remove('open'));
  document.getElementById('chatReset').addEventListener('click', () => {
    document.getElementById('chatMessages').innerHTML = `
      <div class="msg bot">
        Riwayat chat dibersihkan. Silakan ajukan pertanyaan baru seputar produk herbal kami 🌿
      </div>
    `;
  });

  document.getElementById('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chatText');
    handleChatMessage(input.value);
    input.value = '';
  });
});