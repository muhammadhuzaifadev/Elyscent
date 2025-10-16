// js/product.js — use API fields: notes -> description, gender -> category
document.addEventListener("DOMContentLoaded", () => {
  const API_URL = "https://mocki.io/v1/d2d61765-5c48-4607-97d9-43417654b26e"; // <- your Mocki API

  const root = document.getElementById("product-area");
  if (!root) return;

  // helpers
  const getId = () => new URLSearchParams(location.search).get("id");
  const escapeHtml = s => String(s == null ? "" : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const fallbackSVG = () => "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'><rect width='100%' height='100%' fill='#f7f3ee'/><text x='50%' y='50%' font-size='28' text-anchor='middle' fill='#aaa'>No Image</text></svg>`
  );
  const fmtPrice = v => `$${(Number(v||0)).toFixed(2)}`;

  // cart helpers
  function updateCartCount() {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      const count = cart.reduce((s,i)=> s + (i.qty||0), 0);
      const el = document.getElementById("cart-count");
      if (el) el.textContent = count;
    } catch(e){ /* ignore */ }
  }

  function addToCartLocal(product, qty=1) {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      const idx = cart.findIndex(i => String(i.id) === String(product.id));
      if (idx > -1) cart[idx].qty = (cart[idx].qty || 0) + qty;
      else cart.push({
        id: product.id,
        name: product.name || product.title || "",
        price: product.price,
        image: product.image || `assets/images/perfume-${product.id}.jpg`,
        qty
      });
      localStorage.setItem("cart", JSON.stringify(cart));
      window.dispatchEvent(new CustomEvent("cartUpdated"));
      updateCartCount();
      return true;
    } catch(err) {
      console.error("Cart write error", err);
      return false;
    }
  }

  // fetch tolerant (array or wrapper object)
  async function fetchProducts() {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Network error " + res.status);
    const data = await res.json();
    if (Array.isArray(data)) return data;
    const maybe = Object.values(data).find(v => Array.isArray(v));
    return Array.isArray(maybe) ? maybe : [];
  }

  // render
  async function load() {
    const id = getId();
    if (!id) {
      root.innerHTML = `<div style="grid-column:1/3;text-align:center;color:#777">No product id provided.</div>`;
      return;
    }

    root.innerHTML = `<div style="grid-column:1/3;text-align:center;color:#777">Loading product…</div>`;

    try {
      const list = await fetchProducts();
      const product = list.find(p => String(p.id) === String(id));
      if (!product) {
        root.innerHTML = `<div style="grid-column:1/3;text-align:center;color:#777">Product not found.</div>`;
        return;
      }

      // Use API fields:
      // - notes -> shown as Product Description (short)
      // - gender -> shown as Category
      const imgSrc = (product.image && /^https?:\/\//i.test(product.image)) ? product.image : `assets/images/perfume-${product.id}.jpg`;
      const notes = product.notes ?? product.description ?? "";
      const gender = product.gender ?? product.category ?? "Unisex";

      root.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="image-box">
            <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(product.name)}" onerror="this.onerror=null;this.src='${fallbackSVG()}'">
          </div>
        </div>

        <div class="info">
          <h1>${escapeHtml(product.name || product.title || "Untitled")}</h1>
          <div class="price">${fmtPrice(product.price)}</div>
          <div class="category"><strong>Category:</strong> ${escapeHtml(gender)}</div>
          <div class="short-desc"><strong>Description:</strong> ${escapeHtml(notes)}</div>

          <div class="controls">
            <div class="qty">
              <label for="qty">Quantity</label>
              <input id="qty" type="number" min="1" value="1" style="width:80px;padding:8px;border-radius:8px;border:1px solid rgba(0,0,0,0.08)" />
            </div>

            <button id="btnAdd" class="btn btn-primary" style="margin-left:8px">Add to Cart</button>
            <a id="viewCartBtn" class="btn-outline" href="cart.html" style="margin-left:8px;padding:10px 14px;text-decoration:none;display:inline-block">View Cart</a>
          </div>

          <div id="msg" style="margin-top:12px;font-weight:600"></div>
        </div>
      `;

      // handlers
      document.getElementById("btnAdd").addEventListener("click", () => {
        const qty = Math.max(1, Number(document.getElementById("qty").value || 1));
        const ok = addToCartLocal(product, qty);
        const msg = document.getElementById("msg");
        if (ok) {
          msg.style.color = "green";
          msg.textContent = "✅ Added to cart";
          setTimeout(()=> msg.textContent = "", 1600);
        } else {
          msg.style.color = "crimson";
          msg.textContent = "Could not add to cart";
        }
      });

      // ensure view cart button opens cart page (works even if user changes it)
      const viewBtn = document.getElementById("viewCartBtn");
      if (viewBtn) {
        viewBtn.addEventListener("click", (e) => {
          // allow normal navigation — but ensure correct href
          viewBtn.setAttribute("href", "cart.html");
        });
      }

      updateCartCount();

    } catch(err) {
      console.error(err);
      root.innerHTML = `<div style="grid-column:1/3;text-align:center;color:#777">Failed to load product. See console.</div>`;
    }
  }

  // start
  load();

  // keep count synced
  window.addEventListener("cartUpdated", updateCartCount);
  window.addEventListener("storage", (ev)=> { if (ev.key === "cart") updateCartCount(); });
});
