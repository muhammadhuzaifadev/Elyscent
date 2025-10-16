document.addEventListener("DOMContentLoaded", () => {
  // Update year
  document.getElementById("year").textContent = new Date().getFullYear();

  // Dark/Light theme toggle
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");
  toggle.addEventListener("click", () => {
    const dark = root.getAttribute("data-theme") === "dark";
    root.setAttribute("data-theme", dark ? "light" : "dark");
    localStorage.setItem("theme", dark ? "light" : "dark");
  });

  // Restore theme
  const saved = localStorage.getItem("theme");
  if (saved) root.setAttribute("data-theme", saved);

  // Cart count
  const cartCount = document.getElementById("cart-count");
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");
  cartCount.textContent = cart.reduce((sum, item) => sum + (item.qty || 0), 0);
});
// ==================== Featured Perfumes Section ====================
(() => {
  const API = "https://mocki.io/v1/d2d61765-5c48-4607-97d9-43417654b26e";
  const USE_PROXY = true; // keep true for testing (avoids CORS errors)
  const PROXY_PREFIX = "https://api.allorigins.win/raw?url=";
  const FEATURED_IDS = null; // change to [1,2,4,5,8,10] if you want specific 6 perfumes

  const grid = document.getElementById("featured-grid");

  function showMessage(msg) {
    if (grid) grid.innerHTML = `<p style="text-align:center;color:gray">${msg}</p>`;
  }

  function cardHTML(item) {
    const name = item.name || item.title || "Untitled";
    const price = item.price ? Number(item.price).toFixed(2) : "0.00";
    const category = item.category || "";
    const img = item.image || "";
    const fallback = "data:image/svg+xml;utf8," + encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><rect width='100%' height='100%' fill='#f3efe8'/></svg>`
    );
    const src = (img && /^https?:\/\//i.test(img)) ? img : fallback;

    return `
      <article class="product-card">
        <a href="product.html?id=${encodeURIComponent(item.id)}">
          <img src="${src}" alt="${name}" onerror="this.onerror=null;this.src='${fallback}'">
          <h3>${name}</h3>
        </a>
        <p class="price">$${price}</p>
        <p class="muted small">${category}</p>
      </article>
    `;
  }

  async function loadFeatured() {
    if (!grid) return;
    showMessage("Loading featured perfumes...");
    const url = USE_PROXY ? PROXY_PREFIX + encodeURIComponent(API) : API;

    try {
      const res = await fetch(url);
      const data = await res.json();
      let list = Array.isArray(data) ? data : Object.values(data).find(v => Array.isArray(v)) || [];

      let selected = [];
      if (FEATURED_IDS && Array.isArray(FEATURED_IDS)) {
        selected = FEATURED_IDS.map(id => list.find(p => p.id === id)).filter(Boolean);
      } else {
        selected = list.slice(0, 6);
      }

      grid.innerHTML = selected.map(cardHTML).join("");
    } catch (err) {
      console.error("Error loading featured perfumes:", err);
      showMessage("Failed to load featured perfumes.");
    }
  }

  document.addEventListener("DOMContentLoaded", loadFeatured);

})();
document.addEventListener("DOMContentLoaded", () => {
  function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const count = cart.reduce((s, i) => s + (i.qty || 0), 0);
    const el = document.getElementById("cart-count");
    if (el) el.textContent = count;
  }
  updateCartCount();
  window.addEventListener("storage", updateCartCount);
});
// ===== Light / Dark Theme Toggle =====
document.addEventListener("DOMContentLoaded", () => {
  const themeToggle = document.getElementById("themeToggle");
  const THEME_KEY = "theme";

  // Function to apply theme
  const applyTheme = (theme) => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark-theme");
      themeToggle.textContent = "Light Mode";
    } else {
      document.documentElement.classList.remove("dark-theme");
      themeToggle.textContent = "Dark Mode";
    }
  };

  // Load saved theme or default to light
  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(savedTheme);

  // Toggle theme when button clicked
  themeToggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.classList.contains("dark-theme")
      ? "dark"
      : "light";
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, newTheme);
    applyTheme(newTheme);
  });
});


