// js/products.js — paste this entire file
(() => {
  const API = "https://mocki.io/v1/d2d61765-5c48-4607-97d9-43417654b26e";

  // For beginners: set USE_PROXY = true to avoid CORS during development (safe for dev only)
  const USE_PROXY = true;
  const PROXY_PREFIX = "https://api.allorigins.win/raw?url=";

  function log(...a){ console.log('[products.js]', ...a); }
  function showMsg(container, msg){ if(container) container.innerHTML = `<p style="text-align:center;color:var(--muted)">${msg}</p>`; }

  // Fetch with timeout
  async function fetchWithTimeout(url, ms=12000){
    const ctl = new AbortController();
    const id = setTimeout(()=>ctl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      clearTimeout(id);
      return r;
    } catch (e) {
      clearTimeout(id);
      throw e;
    }
  }

  function detectKeys(sample){
    if(!sample || typeof sample !== 'object') return { idKey:'id', nameKey:'name', imgKey:'image', priceKey:'price', catKey:'category', descKey:'description' };
    const keys = Object.keys(sample);
    const idKey = keys.find(k=>/^(id|_id)$/i.test(k)) || 'id';
    const nameKey = keys.find(k=>/name|title/i.test(k)) || keys.find(k=>typeof sample[k]==='string') || 'name';
    const imgKey = keys.find(k=>/image|img|photo|thumbnail/i.test(k)) || keys.find(k=>typeof sample[k]==='string' && /^https?:\/\//.test(sample[k])) || 'image';
    const priceKey = keys.find(k=>/price|amount|cost/i.test(k)) || 'price';
    const catKey = keys.find(k=>/category|cat/i.test(k)) || 'category';
    const descKey = keys.find(k=>/desc|description|about/i.test(k)) || 'description';
    return { idKey, nameKey, imgKey, priceKey, catKey, descKey };
  }

  function escapeHtml(s=''){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  function cardTemplate(item, keys){
    const id = encodeURIComponent(item[keys.idKey] ?? item.id ?? '');
    const name = escapeHtml(item[keys.nameKey] ?? item.title ?? 'Untitled');
    const rawImg = item[keys.imgKey] || item.image || '';
    const img = (rawImg && /^https?:\/\//.test(rawImg)) ? rawImg : '';
    const price = (typeof item[keys.priceKey] !== 'undefined') ? Number(item[keys.priceKey]).toFixed(2) : '0.00';
    const cat = escapeHtml(item[keys.catKey] || '');
    const desc = escapeHtml((item[keys.descKey] || '').toString().slice(0,120));
    const fallback = "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="100%" height="100%" fill="#f3efe8"/></svg>`);
    const src = img || fallback;
    return `
      <article class="product-card">
        <a class="product-link" href="product.html?id=${id}">
          <img src="${src}" alt="${name}" onerror="this.onerror=null;this.src='${fallback}'">
          <h3>${name}</h3>
        </a>
        <p class="price">$${price}</p>
        <p class="muted small">${cat}</p>
        <p class="muted small">${desc}</p>
        <div style="margin-top:12px;display:flex;gap:8px;justify-content:center">
          <button class="btn btn-outline view-btn" data-id="${id}">View</button>
          <button class="btn btn-primary add-btn" data-id="${id}">Add to cart</button>
        </div>
      </article>
    `;
  }

  function attachHandlers(container, items, keys){
    container.querySelectorAll('.add-btn').forEach(b=>{
      b.addEventListener('click', ()=>{
        const id = decodeURIComponent(b.dataset.id);
        const product = (window._products || []).find(p => String(p[keys.idKey] ?? p.id) === String(id));
        if(!product) return alert('Product not found');
        addToCart(product, keys);
      });
    });
    container.querySelectorAll('.view-btn').forEach(b=>{
      b.addEventListener('click', ()=> location.href = `product.html?id=${encodeURIComponent(b.dataset.id)}`);
    });
  }

  function addToCart(product, keys){
    try {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      const idv = product[keys.idKey] ?? product.id;
      const idx = cart.findIndex(i => String(i.id) === String(idv));
      if(idx > -1) cart[idx].qty = (cart[idx].qty || 0) + 1;
      else cart.push({ id: idv, name: product[keys.nameKey] ?? product.title, price: product[keys.priceKey], image: product[keys.imgKey] || product.image, qty: 1 });
      localStorage.setItem('cart', JSON.stringify(cart));
      window.dispatchEvent(new CustomEvent('cartUpdated'));
      alert((product[keys.nameKey] || product.title) + ' added to cart');
    } catch(e){ console.error('Cart error', e); alert('Could not add to cart.'); }
  }

  function renderInto(selector, list, opts={limit:0}){
    const container = document.querySelector(selector);
    if(!container) { log('No container', selector); return; }
    if(!list || list.length===0){ showMsg(container, 'No products found'); return; }
    const keys = detectKeys(list[0]);
    const items = (opts.limit && opts.limit>0) ? list.slice(0, opts.limit) : list;
    container.innerHTML = items.map(i => cardTemplate(i, keys)).join('');
    attachHandlers(container, items, keys);
  }

  async function load(){
    const url = USE_PROXY ? (PROXY_PREFIX + encodeURIComponent(API)) : API;
    const sampleContainer = document.querySelector('#products-grid') || document.querySelector('#featured-grid') || document.querySelector('#hero-thumbs');
    if(sampleContainer) showMsg(sampleContainer, 'Loading products...');
    try {
      log('Fetching ->', url);
      const res = await fetchWithTimeout(url, 12000);
      if(!res.ok) throw new Error('Network response not ok: ' + res.status);
      const data = await res.json();
      log('API raw sample:', Array.isArray(data) ? data[0] : data);
      // try to extract array
      let list = [];
      if(Array.isArray(data)) list = data;
      else if(data && typeof data === 'object') {
        const maybe = Object.values(data).find(v => Array.isArray(v));
        list = Array.isArray(maybe) ? maybe : [];
      }
      window._products = list;
      // default render locations
      if(document.querySelector('#hero-thumbs')) renderInto('#hero-thumbs', list, {limit:4});
      if(document.querySelector('#featured-grid')) renderInto('#featured-grid', list, {limit:3});
      if(document.querySelector('#products-grid')) renderInto('#products-grid', list, {});
      if(list[0]) log('Detected keys:', detectKeys(list[0]));
    } catch(err){
      console.error('Load error', err);
      if(sampleContainer) showMsg(sampleContainer, 'Failed to load products. See console.');
      // hint for CORS
      if(err && err.message && /fetch/i.test(err.message)) console.warn('If you see a CORS error, set USE_PROXY = true at the top of js/products.js and reload.');
    }
  }

  document.addEventListener('DOMContentLoaded', load);
  // keep count synced
  window.addEventListener("cartUpdated", updateCartCount);
  window.addEventListener("storage", (ev)=> { if (ev.key === "cart") updateCartCount(); });

})();
