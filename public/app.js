(() => {
  const moneyINR = (value) => {
    try {
      return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
        value
      );
    } catch {
      return `₹${Math.round(value)}`;
    }
  };

  const PRODUCTS = [
    {
      id: "bakarwadi",
      name: "Bakarwadi",
      badge: "Bestseller",
      price: 299,
      image: "./products/1.jpg",
      desc: "Khatta‑mitha crunch.",
    },
    {
      id: "gift-pack",
      name: "Signature Gift Pack",
      badge: "Gift-ready",
      price: 649,
      image: "./products/2.jpg",
      desc: "Premium combo pack.",
    },
    {
      id: "spicy-crunch",
      name: "Spicy Crunch Mix",
      badge: "New batch",
      price: 349,
      image: "./products/3.jpg",
      desc: "Bold chai-time bites.",
    },
  ];

  const STORAGE_KEY = "crunchroll_cart_v1";

  const els = {
    year: document.querySelector("[data-year]"),
    products: document.querySelector("[data-products]"),

    cartOpen: document.querySelector("[data-cart-open]"),
    cartClose: document.querySelector("[data-cart-close]"),
    cart: document.querySelector("[data-cart]"),
    cartBackdrop: document.querySelector("[data-cart-backdrop]"),
    cartCount: document.querySelector("[data-cart-count]"),
    cartItems: document.querySelector("[data-cart-items]"),
    cartEmpty: document.querySelector("[data-cart-empty]"),
    cartSubtotal: document.querySelector("[data-cart-subtotal]"),
    checkout: document.querySelector("[data-checkout]"),
    checkoutSuffix: document.querySelector("[data-checkout-suffix]"),
    cartShop: document.querySelector("[data-cart-shop]"),

    navOpen: document.querySelector("[data-nav-open]"),
    navClose: document.querySelector("[data-nav-close]"),
    navDrawer: document.querySelector("[data-nav-drawer]"),
    navBackdrop: document.querySelector("[data-nav-backdrop]"),
    navLinks: Array.from(document.querySelectorAll("[data-nav-link]")),

    scrollTo: document.querySelector("[data-scroll-to]"),
  };

  if (els.year) els.year.textContent = String(new Date().getFullYear());

  function placeholderImage(label) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="900" height="675" viewBox="0 0 900 675">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#f3f3f5" offset="0"/>
            <stop stop-color="#ffffff" offset="1"/>
          </linearGradient>
        </defs>
        <rect width="900" height="675" fill="url(#g)"/>
        <circle cx="650" cy="160" r="120" fill="rgba(11,11,13,.05)"/>
        <circle cx="220" cy="520" r="160" fill="rgba(11,11,13,.04)"/>
        <text x="72" y="320" fill="rgba(11,11,13,.72)" font-family="Inter, Arial" font-size="34" font-weight="700">
          Crunchroll
        </text>
        <text x="72" y="362" fill="rgba(11,11,13,.56)" font-family="Inter, Arial" font-size="18">
          ${escapeXml(label)}
        </text>
        <text x="72" y="404" fill="rgba(11,11,13,.46)" font-family="Inter, Arial" font-size="14">
          Premium snack photography coming soon
        </text>
      </svg>
    `.trim();
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function escapeXml(str) {
    return String(str).replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]));
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return {};
      return parsed;
    } catch {
      return {};
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }

  let cart = loadCart(); // { [productId]: qty }

  function cartCount() {
    return Object.values(cart).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
  }

  function cartSubtotal() {
    let total = 0;
    for (const [id, qtyRaw] of Object.entries(cart)) {
      const qty = Number(qtyRaw) || 0;
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p || qty <= 0) continue;
      total += p.price * qty;
    }
    return total;
  }

  function setBadge() {
    if (!els.cartCount) return;
    const n = cartCount();
    els.cartCount.textContent = String(n);
    els.cartCount.style.display = n > 0 ? "flex" : "none";
  }

  function renderProducts() {
    if (!els.products) return;
    els.products.innerHTML = PRODUCTS.map((p) => productCard(p)).join("");
    els.products.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add]");
      if (!btn) return;
      const id = btn.getAttribute("data-add");
      addToCart(id, 1);
      openCart();
    });

    // Nice-to-have: handle broken images for real JPEGs too
    els.products.addEventListener(
      "error",
      (e) => {
        const img = e.target;
        if (!(img instanceof HTMLImageElement)) return;
        const id = img.getAttribute("data-product-img");
        if (!id) return;
        const p = PRODUCTS.find((x) => x.id === id);
        if (!p) return;
        img.src = placeholderImage(p.name);
      },
      true
    );
  }

  function productCard(p) {
    return `
      <article class="product" data-product="${p.id}">
        <div class="product-media">
          <img src="${p.image}" alt="${escapeAttr(p.name)}" loading="lazy" decoding="async" data-product-img="${p.id}" />
          <div class="product-badge">${escapeHtml(p.badge)}</div>
        </div>
        <div class="product-body">
          <div>
            <div class="product-title">${escapeHtml(p.name)}</div>
            <div class="product-desc">${escapeHtml(p.desc)}</div>
          </div>
          <div class="product-row">
            <div class="price">${moneyINR(p.price)}</div>
            <button class="btn btn-primary btn-small" type="button" data-add="${p.id}">Buy now</button>
          </div>
        </div>
      </article>
    `;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  }
  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function addToCart(id, qty) {
    const q = Number(qty) || 0;
    if (q <= 0) return;
    cart[id] = (Number(cart[id]) || 0) + q;
    saveCart(cart);
    setBadge();
    renderCart();
  }

  function setQty(id, qty) {
    const q = Math.max(0, Number(qty) || 0);
    if (q === 0) delete cart[id];
    else cart[id] = q;
    saveCart(cart);
    setBadge();
    renderCart();
  }

  function renderCart() {
    if (!els.cartItems || !els.cartEmpty || !els.cartSubtotal || !els.checkoutSuffix) return;

    const ids = Object.keys(cart).filter((id) => (Number(cart[id]) || 0) > 0);
    const subtotal = cartSubtotal();

    els.cartSubtotal.textContent = moneyINR(subtotal);
    els.checkoutSuffix.textContent = `— ${moneyINR(subtotal)}`;

    const isEmpty = ids.length === 0;
    els.cartEmpty.hidden = !isEmpty;
    els.cartItems.innerHTML = isEmpty
      ? ""
      : ids
          .map((id) => {
            const p = PRODUCTS.find((x) => x.id === id);
            if (!p) return "";
            const qty = Number(cart[id]) || 0;
            return cartItemRow(p, qty);
          })
          .join("");
  }

  function cartItemRow(p, qty) {
    return `
      <div class="cart-item" data-cart-item="${p.id}">
        <div class="cart-thumb">
          <img src="${p.image}" alt="${escapeAttr(p.name)}" loading="lazy" decoding="async" />
        </div>
        <div class="cart-info">
          <div class="cart-name" title="${escapeAttr(p.name)}">${escapeHtml(p.name)}</div>
          <div class="cart-meta">
            <div class="muted">${moneyINR(p.price)}</div>
            <div class="qty" aria-label="Quantity controls">
              <button class="qty-btn" type="button" data-dec="${p.id}" aria-label="Decrease quantity">−</button>
              <div class="qty-count" data-qty="${p.id}" aria-live="polite">${qty}</div>
              <button class="qty-btn" type="button" data-inc="${p.id}" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <button class="remove" type="button" data-remove="${p.id}">Remove</button>
        </div>
      </div>
    `;
  }

  function openCart() {
    if (!els.cart || !els.cartBackdrop) return;
    els.cart.classList.add("is-open");
    els.cart.setAttribute("aria-hidden", "false");
    els.cartBackdrop.hidden = false;
    document.body.classList.add("is-locked");
  }

  function closeCart() {
    if (!els.cart || !els.cartBackdrop) return;
    els.cart.classList.remove("is-open");
    els.cart.setAttribute("aria-hidden", "true");
    els.cartBackdrop.hidden = true;
    document.body.classList.remove("is-locked");
  }

  function openNav() {
    if (!els.navDrawer || !els.navBackdrop) return;
    els.navDrawer.classList.add("is-open");
    els.navDrawer.setAttribute("aria-hidden", "false");
    els.navBackdrop.hidden = false;
    document.body.classList.add("is-locked");
  }

  function closeNav() {
    if (!els.navDrawer || !els.navBackdrop) return;
    els.navDrawer.classList.remove("is-open");
    els.navDrawer.setAttribute("aria-hidden", "true");
    els.navBackdrop.hidden = true;
    document.body.classList.remove("is-locked");
  }

  function bindCartEvents() {
    if (els.cartOpen) els.cartOpen.addEventListener("click", openCart);
    if (els.cartClose) els.cartClose.addEventListener("click", closeCart);
    if (els.cartBackdrop) els.cartBackdrop.addEventListener("click", closeCart);
    if (els.cartShop)
      els.cartShop.addEventListener("click", () => {
        closeCart();
      });

    if (els.cartItems) {
      els.cartItems.addEventListener("click", (e) => {
        const inc = e.target.closest("[data-inc]");
        const dec = e.target.closest("[data-dec]");
        const rem = e.target.closest("[data-remove]");
        if (inc) {
          const id = inc.getAttribute("data-inc");
          setQty(id, (Number(cart[id]) || 0) + 1);
          return;
        }
        if (dec) {
          const id = dec.getAttribute("data-dec");
          setQty(id, (Number(cart[id]) || 0) - 1);
          return;
        }
        if (rem) {
          const id = rem.getAttribute("data-remove");
          setQty(id, 0);
        }
      });
    }

    if (els.checkout) {
      els.checkout.addEventListener("click", () => {
        const subtotal = cartSubtotal();
        if (subtotal <= 0) {
          openCart();
          return;
        }
        alert("Demo checkout: connect this button to your payment flow.");
      });
    }
  }

  function bindNavEvents() {
    if (els.navOpen) els.navOpen.addEventListener("click", openNav);
    if (els.navClose) els.navClose.addEventListener("click", closeNav);
    if (els.navBackdrop) els.navBackdrop.addEventListener("click", closeNav);
    for (const link of els.navLinks) link.addEventListener("click", closeNav);
  }

  function bindGlobalEvents() {
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      closeCart();
      closeNav();
    });

    document.addEventListener("click", (e) => {
      const scrollBtn = e.target.closest("[data-scroll-to]");
      if (!scrollBtn) return;
      const selector = scrollBtn.getAttribute("data-scroll-to");
      const target = selector ? document.querySelector(selector) : null;
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // Init
  renderProducts();
  setBadge();
  renderCart();
  bindCartEvents();
  bindNavEvents();
  bindGlobalEvents();

  // If both drawers were open (shouldn't happen), ensure cart wins and nav is closed
  closeNav();
})();

