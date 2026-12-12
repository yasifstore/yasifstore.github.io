// Pengganti data.js: semua data dari API
window.products = [];
window.PREMIUM_PRICES = {};
const jual = harga => Math.floor(harga * 0.5 + 4000);
const asli = x => Math.max(Number(x.orig_price) || 0, Number(x.price) || 0);

window.buildProducts = function (json) {
  const groups = (json && json.data && json.data.menu_groups) || [];
  // Grup promo/rekomendasi diproses terakhir supaya kategori aslinya yang dipakai
  const extra = g => /promo|combo|best|recommend|favorit|new|baru|terlaris/i.test(g.group_name) ? 1 : 0;
  const seen = new Set(), out = [];
  [...groups].sort((a, b) => extra(a) - extra(b)).forEach(g => (g.menu_products || []).forEach(m => {
    if (m.is_combo_v2 || seen.has(m.id) || !asli(m)) return;
    seen.add(m.id);
    const food = /food|makan|roti|bread|bakery|snack|toast|donut|cookie|pastry/i.test(g.group_name);
    const harga = asli(m), promo = jual(harga);
    out.push({
      id: 'kk-' + m.id, apiId: m.id, category: g.group_name, name: m.name, image: m.image,
      brand: 'Kopi Kenangan', isPackage: false, isSoldOut: !!m.is_sold_out,
      originalPrice: harga, promoPrice: promo,
      sizes: food ? [] : [{ name: 'Regular', originalPrice: harga, promoPrice: promo }],
      sugars: null, defaultSugar: null, upgrades: []
    });
  }));
  return out;
};

// Ukuran Large, gula, dan tambahan: diambil saat produk diklik (Jumbo diabaikan)
window.loadOptions = async function (p, storeCode) {
  if (!p || !p.sizes || !p.sizes.length || p.optionsLoaded) return false;
  const json = await window.yasifOptions(storeCode, p.apiId);
  const list = Object.values((json.data && json.data.option_product_map) || {});
  const has = word => list.some(v => String(v.display_description).split(', ').includes(word));
  const large = list.filter(v => String(v.display_description).split(', ').includes('Large'))
    .map(v => Number(v.price) + (Number(v.discount_amount) || 0));
  if (large.length) {
    const harga = Math.min(...large);
    p.sizes = [p.sizes[0], { name: 'Large', originalPrice: harga, promoPrice: jual(harga) }];
  }
  const sugars = ['No Sugar', 'Less Sugar', 'Normal Sugar'].filter(has);
  p.sugars = sugars.length ? sugars : null;
  p.defaultSugar = has('Normal Sugar') ? 'Normal Sugar' : (sugars[0] || null);
  p.upgrades = ['Oatside', 'Juwara Beans'].filter(has);
  p.optionsLoaded = true;
  return true;
};