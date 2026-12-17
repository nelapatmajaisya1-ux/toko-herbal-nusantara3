function makeProductSvg(label, bgHex, accentHex, iconEmoji) {
  const safeLabel = String(label || 'HERBAL').toUpperCase().slice(0, 16);
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="360" height="280" viewBox="0 0 360 280">
    <rect width="360" height="280" fill="#ffffff"/>
    <circle cx="180" cy="122" r="78" fill="${bgHex}"/>
    <circle cx="180" cy="122" r="64" fill="none" stroke="${accentHex}" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="180" y="138" text-anchor="middle" font-size="62">${iconEmoji}</text>
    <rect x="60" y="216" width="240" height="36" rx="18" fill="${accentHex}"/>
    <text x="180" y="239" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff">${safeLabel}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

const DEFAULT_CATEGORIES = [
  'Rempah Bubuk',
  'Simplisia Kering',
  'Perawatan Luar',
  'Madu & Sirup',
  'Teh Herbal'
];

const DEFAULT_BRANDS = [
  'Herbal Nusantara',
  'Rempah Lestari',
  'Hutan Rimba ID',
  'Bumi Jamu Sejati'
];

const DEFAULT_PRODUCTS = [
  {
    id: 1,
    sku: 'HRB-JM-01',
    name: 'Jahe Merah Instan Premium',
    category: 'Rempah Bubuk',
    brand: 'Herbal Nusantara',
    price: 45000,
    discountPrice: 36000,
    stock: 42,
    sold: 128,
    weight: '250g',
    variants: ['250g', '500g'],
    keywords: ['jahe', 'jahe merah', 'hangat', 'imun', 'daya tahan', 'masuk angin'],
    image: 'assets/products/jahe.jpg',
    description: 'Ekstrak jahe merah pilihan dengan aroma hangat alami, cocok untuk menjaga daya tahan tubuh setiap hari.'
  },
  {
    id: 2,
    sku: 'HRB-KY-02',
    name: 'Kunyit Bubuk Murni Organik',
    category: 'Rempah Bubuk',
    brand: 'Rempah Lestari',
    price: 38000,
    discountPrice: 32000,
    stock: 55,
    sold: 96,
    weight: '200g',
    variants: ['200g', '400g'],
    keywords: ['kunyit', 'bubuk', 'antioksidan', 'bumbu', 'masak', 'herbal'],
    image: 'assets/products/kunyit.jpg',
    description: 'Kunyit segar yang dikeringkan secara higienis dan digiling halus tanpa tambahan pewarna.'
  },
  {
    id: 3,
    sku: 'HRB-TL-03',
    name: 'Temulawak Kering Iris',
    category: 'Simplisia Kering',
    brand: 'Bumi Jamu Sejati',
    price: 32000,
    discountPrice: null,
    stock: 30,
    sold: 74,
    weight: '250g',
    variants: ['250g', '500g'],
    keywords: ['temulawak', 'nafsu makan', 'stamina', 'jamu', 'kering', 'iris'],
    image: 'assets/products/temulawak.jpg',
    description: 'Irisan temulawak kering siap seduh untuk jamu tradisional penambah stamina dan nafsu makan.'
  },
  {
    id: 4,
    sku: 'HRB-BL-04',
    name: 'Balsem Herbal Hangat Serai',
    category: 'Perawatan Luar',
    brand: 'Herbal Nusantara',
    price: 28000,
    discountPrice: 24000,
    stock: 64,
    sold: 152,
    weight: '30g',
    variants: ['30g', '60g'],
    keywords: ['balsem', 'serai', 'pegal', 'hangat', 'kayu putih', 'luar'],
    image: 'assets/products/balsem.jpg',
    description: 'Balsem alami dengan minyak serai dan kayu putih untuk membantu meredakan pegal dan masuk angin.'
  },
  {
    id: 5,
    sku: 'HRB-MH-05',
    name: 'Madu Hutan Murni Nusantara',
    category: 'Madu & Sirup',
    brand: 'Hutan Rimba ID',
    price: 95000,
    discountPrice: 79000,
    stock: 8,
    sold: 210,
    weight: '350ml',
    variants: ['350ml', '500ml'],
    keywords: ['madu', 'madu hutan', 'stamina', 'tenggorokan', 'murni', 'kesehatan'],
    image:  'assets/products/madu.jpg',
    description: 'Madu hutan asli tanpa campuran gula, kaya antioksidan untuk stamina dan kebugaran keluarga.'
  },
  {
    id: 6,
    sku: 'HRB-KW-06',
    name: 'Teh Rosella & Kayu Manis',
    category: 'Teh Herbal',
    brand: 'Rempah Lestari',
    price: 42000,
    discountPrice: 35000,
    stock: 5,
    sold: 88,
    weight: '100g',
    variants: ['100g', '200g'],
    keywords: ['teh', 'rosella', 'kayu manis', 'relaksasi', 'seduh', 'minuman'],
    image:  'assets/products/teh.jpg',
    description: 'Perpaduan kelopak rosella kering dan kayu manis pilihan dengan rasa segar menenangkan.'
  }
];

const DEFAULT_USERS = [
  { id: 1, name: 'Administrator Herbal Nusantara', email: 'admin@herbal.test', password: 'password', role: 'admin', status: 'active' },
  { id: 2, name: 'Budi Santoso', email: 'budi@herbal.test', password: 'password', role: 'customer', status: 'active' }
];

const DEFAULT_COUPONS = [
  { code: 'HERBAL10', discountPct: 10, active: true },
  { code: 'SEHAT15', discountPct: 15, active: true }
];

const DEFAULT_SHIPPINGS = [
  { id: 1, courier: 'J&T Express Reguler', cost: 12000, active: true },
  { id: 2, courier: 'Pos Indonesia Kilat', cost: 15000, active: true }
];

const DEFAULT_SETTINGS = {
  storeName: 'Toko Herbal Nusantara',
  phone: '0812-3456-7890',
  email: 'halo@herbalnusantara.id',
  address: 'Jl. Rempah Nusantara No. 108, Padang, Sumatera Barat'
};