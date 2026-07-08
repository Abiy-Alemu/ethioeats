// ============================================================
// ETHIOEATS EXPRESS — app.js
// Main ordering site: menu, cart, auth, payment, tracking
// ============================================================

// ── MENU DATA ──────────────────────────────────────────────
const MENU = [
  { id:"m1",  name:"Double Smash Burger",   cat:"burgers",  price:280, icon:"🍔", speed:"fast",    time:"6 Min",     desc:"Two smashed beef patties, cheddar, pickles & secret sauce.",   popular:true  },
  { id:"m2",  name:"Classic Cheeseburger",  cat:"burgers",  price:220, icon:"🍔", speed:"fast",    time:"5 Min",     desc:"Single beef patty, melted cheddar, lettuce & tomato.",          popular:false },
  { id:"m3",  name:"BBQ Bacon Burger",      cat:"burgers",  price:310, icon:"🍔", speed:"fast",    time:"7 Min",     desc:"Smoky BBQ beef with crispy bacon strips.",                       popular:false },
  { id:"m4",  name:"Spicy Chicken Wings",   cat:"chicken",  price:350, icon:"🍗", speed:"fast",    time:"8 Min",     desc:"6 pcs buffalo-glazed wings with dip.",                          popular:true  },
  { id:"m5",  name:"Crispy Fried Chicken",  cat:"chicken",  price:290, icon:"🍗", speed:"fast",    time:"6 Min",     desc:"Juicy fried chicken with a golden crunchy coating.",            popular:false },
  { id:"m6",  name:"Chicken Sandwich",      cat:"chicken",  price:245, icon:"🍗", speed:"instant", time:"Ready Now", desc:"Crispy chicken fillet, coleslaw & pickles in a toasted bun.",   popular:false },
  { id:"m7",  name:"Pepperoni Feast Pizza", cat:"pizza",    price:480, icon:"🍕", speed:"medium",  time:"12 Min",    desc:"Loaded mozzarella, pepperoni & marinara on hand-tossed dough.", popular:true  },
  { id:"m8",  name:"Margherita Pizza",      cat:"pizza",    price:390, icon:"🍕", speed:"medium",  time:"11 Min",    desc:"Fresh tomato sauce, creamy mozzarella & fresh basil.",          popular:false },
  { id:"m9",  name:"BBQ Chicken Pizza",     cat:"pizza",    price:450, icon:"🍕", speed:"medium",  time:"12 Min",    desc:"BBQ sauce, grilled chicken, red onion & smoked cheese.",        popular:false },
  { id:"m10", name:"Golden French Fries",   cat:"sides",    price:150, icon:"🍟", speed:"instant", time:"Ready Now", desc:"Crispy salted fries — always freshly cooked.",                  popular:false },
  { id:"m11", name:"Onion Rings",           cat:"sides",    price:160, icon:"🧅", speed:"fast",    time:"5 Min",     desc:"Golden beer-battered onion rings served piping hot.",           popular:false },
  { id:"m12", name:"Loaded Nachos",         cat:"sides",    price:195, icon:"🌽", speed:"instant", time:"Ready Now", desc:"Crunchy nachos with salsa, sour cream & jalapeños.",            popular:false },
  { id:"m13", name:"Cold Mango Juice",      cat:"drinks",   price:90,  icon:"🥤", speed:"instant", time:"Ready Now", desc:"Freshly squeezed sweet Ethiopian mango, served chilled.",       popular:false },
  { id:"m14", name:"Strawberry Milkshake",  cat:"drinks",   price:135, icon:"🥤", speed:"instant", time:"Ready Now", desc:"Thick creamy milkshake with fresh strawberries.",               popular:false },
  { id:"m15", name:"Soft Drink (330ml)",    cat:"drinks",   price:60,  icon:"🥤", speed:"instant", time:"Ready Now", desc:"Pepsi, 7UP or Mirinda — your choice.",                         popular:false },
  { id:"m16", name:"Double Fudge Brownie",  cat:"desserts", price:120, icon:"🍰", speed:"instant", time:"Ready Now", desc:"Rich chocolate brownie, baked and ready.",                      popular:false },
  { id:"m17", name:"Ice Cream Sundae",      cat:"desserts", price:110, icon:"🍨", speed:"instant", time:"Ready Now", desc:"Vanilla ice cream with hot fudge & whipped cream.",             popular:false },
  { id:"m18", name:"Cinnamon Donut",        cat:"desserts", price:80,  icon:"🍩", speed:"instant", time:"Ready Now", desc:"Soft fluffy donut coated in cinnamon sugar.",                   popular:false },
];

// ── STATE ──────────────────────────────────────────────────
let cart = [];
let orderType      = "takeaway";
let payProvider    = "telebirr";
let currentUser    = JSON.parse(localStorage.getItem("ee_user") || "null");
let activeCategory = "all";
let searchQuery    = "";

// ── DOM REFS ───────────────────────────────────────────────
const $ = id => document.getElementById(id);
const menuGrid       = $("menu-grid");
const cartBadge      = $("cart-badge");
const cartSidebar    = $("cart-sidebar");
const cartOverlay    = $("cart-overlay");
const cartItemsList  = $("cart-items-list");
const cartTotals     = $("cart-totals");
const customerInfo   = $("customer-info");
const checkoutBtn    = $("checkout-btn");
const deliveryFields = $("delivery-fields");
const payBackdrop    = $("pay-modal-backdrop");
const payModal       = $("pay-modal");
const successBackdrop= $("success-backdrop");
const authBackdrop   = $("auth-backdrop");
const navbar         = $("navbar");

// ── NAVBAR SCROLL ──────────────────────────────────────────
window.addEventListener("scroll", () =>
  navbar.classList.toggle("scrolled", window.scrollY > 60));

// ── AUTH UI ────────────────────────────────────────────────
function updateAuthUI() {
  if (currentUser) {
    $("nav-auth").style.display  = "none";
    $("nav-user").style.display  = "flex";
    $("user-display-name").textContent = currentUser.fname;
    $("user-avatar").textContent = currentUser.fname[0].toUpperCase();
    $("cust-name").value = currentUser.fname + " " + currentUser.lname;
    if (currentUser.phone) $("delivery-phone").value = currentUser.phone;
    if (currentUser.address) $("delivery-address").value = currentUser.address;
  } else {
    $("nav-auth").style.display  = "flex";
    $("nav-user").style.display  = "none";
  }
  renderOrderHistory();
}

function openAuth(mode = "signup") {
  authBackdrop.classList.add("visible");
  if (mode === "login") {
    $("auth-signup-view").style.display = "none";
    $("auth-login-view").style.display  = "block";
  } else {
    $("auth-signup-view").style.display = "block";
    $("auth-login-view").style.display  = "none";
  }
}

$("login-btn").addEventListener("click",  () => openAuth("login"));
$("signup-btn").addEventListener("click", () => openAuth("signup"));
$("hero-signup-btn").addEventListener("click", () => openAuth("signup"));
$("auth-close-btn").addEventListener("click", () => authBackdrop.classList.remove("visible"));
authBackdrop.addEventListener("click", e => { if (e.target === authBackdrop) authBackdrop.classList.remove("visible"); });
$("switch-to-login").addEventListener("click",  () => openAuth("login"));
$("switch-to-signup").addEventListener("click", () => openAuth("signup"));

$("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("ee_user");
  currentUser = null;
  updateAuthUI();
});

// ── SIGNUP ─────────────────────────────────────────────────
$("signup-form").addEventListener("submit", async e => {
  e.preventDefault();
  const errEl = $("signup-error");
  errEl.style.display = "none";
  const payload = {
    fname:   $("reg-fname").value.trim(),
    lname:   $("reg-lname").value.trim(),
    phone:   $("reg-phone").value.trim(),
    email:   $("reg-email").value.trim(),
    address: $("reg-address").value.trim(),
    password:$("reg-pass").value,
  };
  if (!payload.fname || !payload.phone || !payload.password) {
    errEl.textContent = "First name, phone and password are required.";
    errEl.style.display = "block";
    return;
  }
  try {
    const res = await fetch("/api/register", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) { errEl.textContent = data.error || "Registration failed."; errEl.style.display="block"; return; }
    currentUser = data.user;
    localStorage.setItem("ee_user", JSON.stringify(currentUser));
    authBackdrop.classList.remove("visible");
    updateAuthUI();
  } catch {
    // Fallback: save locally if server offline
    const users = JSON.parse(localStorage.getItem("ee_users") || "[]");
    if (users.find(u => u.phone === payload.phone)) {
      errEl.textContent = "Phone number already registered."; errEl.style.display="block"; return;
    }
    payload.points = 0; payload.joined = new Date().toISOString();
    users.push(payload);
    localStorage.setItem("ee_users", JSON.stringify(users));
    currentUser = payload;
    localStorage.setItem("ee_user", JSON.stringify(currentUser));
    authBackdrop.classList.remove("visible");
    updateAuthUI();
  }
});

// ── LOGIN ──────────────────────────────────────────────────
$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const errEl = $("login-error");
  errEl.style.display = "none";
  const phone = $("login-phone").value.trim();
  const pass  = $("login-pass").value;
  try {
    const res = await fetch("/api/login", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ phone, password: pass })
    });
    const data = await res.json();
    if (!res.ok) { errEl.textContent = data.error || "Login failed."; errEl.style.display="block"; return; }
    currentUser = data.user;
    localStorage.setItem("ee_user", JSON.stringify(currentUser));
    authBackdrop.classList.remove("visible");
    updateAuthUI();
  } catch {
    // Fallback: check localStorage
    const users = JSON.parse(localStorage.getItem("ee_users") || "[]");
    const user  = users.find(u => u.phone === phone && u.password === pass);
    if (!user) { errEl.textContent = "Incorrect phone or password."; errEl.style.display="block"; return; }
    currentUser = user;
    localStorage.setItem("ee_user", JSON.stringify(currentUser));
    authBackdrop.classList.remove("visible");
    updateAuthUI();
  }
});

// ── CATEGORY & SEARCH ──────────────────────────────────────
$("cat-tabs").addEventListener("click", e => {
  const btn = e.target.closest(".cat-tab");
  if (!btn) return;
  document.querySelectorAll(".cat-tab").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  activeCategory = btn.dataset.cat;
  renderMenu();
});

$("menu-search").addEventListener("input", e => {
  searchQuery = e.target.value.toLowerCase();
  renderMenu();
});

// ── RENDER MENU ────────────────────────────────────────────
function renderMenu() {
  let items = MENU;
  if (activeCategory !== "all") items = items.filter(i => i.cat === activeCategory);
  if (searchQuery) items = items.filter(i =>
    i.name.toLowerCase().includes(searchQuery) || i.desc.toLowerCase().includes(searchQuery));

  menuGrid.innerHTML = "";
  if (!items.length) {
    menuGrid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:3rem; color:var(--muted);">No items found for "<strong>${searchQuery}</strong>"</div>`;
    return;
  }
  items.forEach((item, idx) => {
    const sc = { instant:"speed-instant", fast:"speed-fast", medium:"speed-medium" }[item.speed];
    const card = document.createElement("div");
    card.className = "menu-card";
    card.style.animationDelay = `${idx * 0.04}s`;
    card.innerHTML = `
      <div class="menu-card-img">
        <span>${item.icon}</span>
        <span class="speed-badge ${sc}">${item.time}</span>
        ${item.popular ? '<span class="popular-badge">Hot</span>' : ""}
      </div>
      <div class="menu-card-body">
        <div class="menu-card-name">${item.name}</div>
        <div class="menu-card-desc">${item.desc}</div>
        <div class="menu-card-footer">
          <span class="menu-price">${item.price.toFixed(2)} ETB</span>
          <button class="add-btn" data-id="${item.id}" title="Add to cart">+</button>
        </div>
      </div>`;
    menuGrid.appendChild(card);
  });
  menuGrid.querySelectorAll(".add-btn").forEach(btn =>
    btn.addEventListener("click", () => { addToCart(btn.dataset.id); openCart(); }));
}

// ── OFFERS ─────────────────────────────────────────────────
document.querySelectorAll(".add-offer-btn").forEach(btn =>
  btn.addEventListener("click", () => { addToCart(btn.dataset.id); openCart(); }));

document.querySelector(".add-combo-btn").addEventListener("click", () => {
  addToCart("m4"); addToCart("m10"); addToCart("m13"); openCart();
});

document.querySelector(".add-pizza-offer-btn").addEventListener("click", () => {
  addToCart("m7"); addToCart("m15"); openCart();
});

// ── CART ───────────────────────────────────────────────────
function addToCart(id) {
  const ex = cart.find(c => c.id === id);
  ex ? ex.qty++ : cart.push({ id, qty:1 });
  updateCart();
  cartBadge.style.transform = "scale(1.7)";
  setTimeout(() => cartBadge.style.transform = "scale(1)", 220);
}

function adjustQty(id, delta) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  updateCart();
}

function updateCart() {
  const total = cart.reduce((s, c) => s + c.qty, 0);
  cartBadge.textContent = total;
  renderCartItems();
  renderTotals();
}

function renderCartItems() {
  const hasItems = cart.length > 0;
  cartItemsList.innerHTML = hasItems ? "" :
    `<div class="empty-cart"><span>🛒</span><p>Your cart is empty.<br/>Add items from the menu!</p></div>`;

  cart.forEach(c => {
    const m = MENU.find(i => i.id === c.id);
    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <div class="cart-item-icon">${m.icon}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${m.name}</div>
        <div class="cart-item-price">${(m.price * c.qty).toFixed(2)} ETB</div>
      </div>
      <div class="cart-qty">
        <button class="qty-btn" data-id="${m.id}" data-d="-1">−</button>
        <span class="qty-num">${c.qty}</span>
        <button class="qty-btn" data-id="${m.id}" data-d="1">+</button>
      </div>`;
    cartItemsList.appendChild(div);
  });
  cartItemsList.querySelectorAll(".qty-btn").forEach(b =>
    b.addEventListener("click", () => adjustQty(b.dataset.id, parseInt(b.dataset.d))));

  cartTotals.style.display    = hasItems ? "flex"  : "none";
  customerInfo.style.display  = hasItems ? "flex"  : "none";
  checkoutBtn.style.display   = hasItems ? "flex"  : "none";
}

function renderTotals() {
  const sub = cart.reduce((s, c) => { const m = MENU.find(i => i.id === c.id); return s + m.price * c.qty; }, 0);
  const fee = orderType === "delivery" ? (sub >= 500 ? 0 : 45) : 0;
  $("cart-subtotal").textContent = `${sub.toFixed(2)} ETB`;
  $("cart-fee").textContent      = `${fee.toFixed(2)} ETB`;
  $("fee-label").textContent     = orderType === "delivery" ? (sub >= 500 ? "Delivery (FREE)" : "Delivery Fee") : "Service Fee";
  $("cart-grand").textContent    = `${(sub + fee).toFixed(2)} ETB`;
}

function openCart()  { cartSidebar.classList.add("open"); cartOverlay.classList.add("visible"); }
function closeCart() { cartSidebar.classList.remove("open"); cartOverlay.classList.remove("visible"); }

$("cart-trigger-btn").addEventListener("click", openCart);
$("cart-close-btn").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

// ── ORDER TYPE ─────────────────────────────────────────────
document.querySelectorAll(".order-type-btn").forEach(btn =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".order-type-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    orderType = btn.dataset.type;
    deliveryFields.style.display = orderType === "delivery" ? "flex" : "none";
    renderTotals();
  }));

// ── PAYMENT METHOD ─────────────────────────────────────────
document.querySelectorAll(".pay-method-btn").forEach(btn =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".pay-method-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    payProvider = btn.dataset.provider;
  }));

// ── CHECKOUT ───────────────────────────────────────────────
checkoutBtn.addEventListener("click", () => {
  if (!cart.length) return;
  if (!currentUser && !$("cust-name").value.trim()) {
    openAuth("signup"); return;
  }
  const name  = $("cust-name").value.trim() || (currentUser ? `${currentUser.fname} ${currentUser.lname}` : "Guest");
  const grand = parseFloat($("cart-grand").textContent);
  closeCart();
  payProvider === "telebirr" ? showTelebirr(name, grand) : showCBE(name, grand);
  payBackdrop.classList.add("visible");
});

// ── TELEBIRR MODAL (Real OTP via server) ──────────────────
function showTelebirr(name, total) {
  const orderId = `EE-${Math.floor(100000+Math.random()*900000)}`;
  payModal.innerHTML = `
    <div class="tb-phone">
      <div class="tb-top">
        <span style="font-size:1.8rem;">📱</span>
        <div>
          <div class="t-app">telebirr</div>
          <div class="t-sub">Ethio Telecom Mobile Wallet</div>
        </div>
      </div>
      <div class="tb-body">
        <div id="tb-sandbox-banner" style="display:none;background:#fff8e1;border:1px solid #f59e0b;border-radius:8px;padding:0.5rem 0.75rem;font-size:0.7rem;color:#92400e;margin-bottom:0.5rem;"></div>
        <div class="tb-row"><span class="lbl">Merchant</span><span class="val">Abiy Alemu Mengist</span></div>
        <div class="tb-row"><span class="lbl">Merchant Phone</span><span class="val">0929464830</span></div>
        <div class="tb-amt">
          <div class="a-lbl">Amount to Pay</div>
          <div class="a-val">${total.toFixed(2)}</div>
          <div style="font-size:0.75rem;color:#666;">Ethiopian Birr (ETB)</div>
        </div>
        <div class="tb-field">
          <label>Your Telebirr Phone Number</label>
          <input id="tb-msisdn" type="tel" placeholder="09xxxxxxxx"
            value="${currentUser ? currentUser.phone : ''}"/>
        </div>
        <div class="tb-field">
          <label>Telebirr PIN</label>
          <input id="tb-pin" type="password" placeholder="Enter your Telebirr PIN"/>
        </div>
        <button class="tb-btn" id="tb-otp-btn">Send OTP to My Phone</button>
        <div id="tb-otp-area" style="display:none;">
          <div class="tb-field" style="margin-bottom:0.65rem;">
            <label id="tb-otp-label">Enter OTP sent to your phone</label>
            <div style="display:flex;gap:0.5rem;">
              <input id="tb-otp" type="text" placeholder="6-digit OTP" maxlength="6"
                style="flex:1;letter-spacing:4px;font-size:1.1rem;font-weight:700;text-align:center;"/>
              <button id="tb-resend-btn" class="tb-btn cancel"
                style="width:auto;padding:0 0.75rem;font-size:0.72rem;">Resend</button>
            </div>
          </div>
          <div id="tb-otp-timer" style="font-size:0.7rem;color:#999;text-align:center;margin-bottom:0.5rem;"></div>
          <button class="tb-btn green" id="tb-pay-btn">Verify OTP & Complete Payment</button>
        </div>
        <div id="tb-processing" style="display:none;text-align:center;padding:1rem;">
          <div style="font-size:1.5rem;margin-bottom:0.5rem;">⏳</div>
          <div style="font-size:0.9rem;color:#555;">Processing payment...</div>
        </div>
        <button class="tb-btn cancel" id="tb-cancel">Cancel</button>
        <div class="tb-hint">Secured by Ethio Telecom · OTP expires in 5 minutes</div>
      </div>
    </div>`;

  let otpTimerInterval = null;

  async function requestOtp() {
    const ph = $("tb-msisdn").value.trim();
    if (!ph || ph.length < 9) {
      alert("Please enter a valid Telebirr phone number (e.g. 0911223344).");
      return;
    }
    const btn = $("tb-otp-btn");
    btn.disabled = true;
    btn.textContent = "Sending OTP...";

    try {
      const res  = await fetch("/api/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: ph }),
      });
      const data = await res.json();

      if (!res.ok) {
        btn.disabled = false;
        btn.textContent = "Send OTP to My Phone";
        alert(data.error || "Failed to send OTP. Please try again.");
        return;
      }

      btn.textContent = "OTP Sent!";
      $("tb-otp-area").style.display = "block";

      // Show sandbox banner with the OTP (remove in production)
      if (data.mode === "sandbox" && data.dev_otp) {
        const banner = $("tb-sandbox-banner");
        banner.style.display = "block";
        banner.innerHTML = `<strong>SANDBOX MODE</strong> — Your OTP is: <strong style="font-size:1rem;letter-spacing:3px;">${data.dev_otp}</strong><br/>In production, this is sent as an SMS only.`;
        $("tb-otp-label").textContent = "Enter OTP (shown above in sandbox mode):";
      }

      // Countdown timer
      let secondsLeft = data.expires_in || 300;
      clearInterval(otpTimerInterval);
      otpTimerInterval = setInterval(() => {
        secondsLeft--;
        const m = Math.floor(secondsLeft / 60);
        const s = secondsLeft % 60;
        const el = $("tb-otp-timer");
        if (el) el.textContent = `OTP expires in ${m}:${s.toString().padStart(2,'0')}`;
        if (secondsLeft <= 0) {
          clearInterval(otpTimerInterval);
          if (el) el.textContent = "OTP expired. Please request a new one.";
          const payBtn = $("tb-pay-btn");
          if (payBtn) { payBtn.disabled = true; payBtn.textContent = "OTP Expired"; }
        }
      }, 1000);

    } catch {
      // Server offline — sandbox fallback with random code
      btn.textContent = "OTP Sent (offline mode)";
      $("tb-otp-area").style.display = "block";
      const fallbackOtp = String(Math.floor(100000 + Math.random() * 900000));
      window._fallbackOtp = fallbackOtp;
      const banner = $("tb-sandbox-banner");
      banner.style.display = "block";
      banner.innerHTML = `<strong>OFFLINE MODE</strong> — Your OTP is: <strong style="font-size:1rem;letter-spacing:3px;">${fallbackOtp}</strong>`;
    }
  }

  $("tb-otp-btn").onclick = requestOtp;
  $("tb-resend-btn").onclick = () => {
    const btn = $("tb-otp-btn");
    btn.disabled = false;
    btn.textContent = "Send OTP to My Phone";
    $("tb-otp-area").style.display = "none";
    requestOtp();
  };

  $("tb-pay-btn").onclick = async () => {
    const otp = $("tb-otp").value.trim();
    const ph  = $("tb-msisdn").value.trim();
    if (!otp || otp.length < 4) { alert("Please enter the OTP code."); return; }

    const payBtn = $("tb-pay-btn");
    payBtn.disabled = true;
    payBtn.textContent = "Verifying...";

    try {
      const res  = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: ph, code: otp }),
      });
      const data = await res.json();

      if (!res.ok || !data.valid) {
        payBtn.disabled = false;
        payBtn.textContent = "Verify OTP & Complete Payment";
        const errMsg = data.reason || "Incorrect OTP. Please try again.";
        $("tb-otp").style.borderColor = "red";
        $("tb-otp-label").innerHTML = `<span style="color:red;">${errMsg}</span>`;
        return;
      }

      // OTP verified — initiate payment
      clearInterval(otpTimerInterval);
      $("tb-otp-area").style.display   = "none";
      $("tb-cancel").style.display     = "none";
      $("tb-processing").style.display = "block";

      // Call payment gateway
      try {
        const payRes = await fetch("/api/payment/telebirr/initiate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, amount: total, phone: ph }),
        });
        const payData = await payRes.json();
        if (payData.mode === "sandbox" || payData.success) {
          completeOrder(name, total, ph, "0929464830", "Telebirr", orderId);
        } else {
          alert("Payment gateway error: " + (payData.error || "Unknown error"));
          $("tb-processing").style.display = "none";
          $("tb-cancel").style.display = "block";
        }
      } catch {
        // Server offline — complete anyway in sandbox
        completeOrder(name, total, ph, "0929464830", "Telebirr", orderId);
      }

    } catch {
      // Offline fallback — check against local OTP
      if (window._fallbackOtp && otp === window._fallbackOtp) {
        clearInterval(otpTimerInterval);
        completeOrder(name, total, $("tb-msisdn").value, "0929464830", "Telebirr", orderId);
      } else {
        payBtn.disabled = false;
        payBtn.textContent = "Verify OTP & Complete Payment";
        alert("Incorrect OTP. Please try again.");
      }
    }
  };

  $("tb-cancel").onclick = () => {
    clearInterval(otpTimerInterval);
    payBackdrop.classList.remove("visible");
    openCart();
  };
}

// ── CBE MODAL (Real OTP via server) ───────────────────────
function showCBE(name, total) {
  const orderId = `EE-${Math.floor(100000+Math.random()*900000)}`;
  const txRef   = `FT26${Math.floor(100000+Math.random()*900000)}`;
  payModal.innerHTML = `
    <div class="cbe-phone">
      <div class="cbe-top">
        <div class="c-name">CBE Birr</div>
        <div class="c-sub">Commercial Bank of Ethiopia — Mobile Banking</div>
      </div>
      <div class="cbe-body">
        <div id="cbe-sandbox-banner" style="display:none;background:#e8f5e9;border:1px solid #006400;border-radius:8px;padding:0.5rem 0.75rem;font-size:0.7rem;color:#1b5e20;margin-bottom:0.5rem;"></div>
        <div class="tb-row"><span class="lbl">Payee</span><span class="val" style="color:#006400;">Abiy Alemu Mengist</span></div>
        <div class="tb-row"><span class="lbl">Merchant CBE A/C</span><span class="val" style="color:#006400;">1000270328702</span></div>
        <div class="cbe-amt">
          <div class="a-lbl">Transfer Amount</div>
          <div class="a-val">${total.toFixed(2)}</div>
          <div style="font-size:0.75rem;color:#555;">Ethiopian Birr (ETB)</div>
        </div>
        <div class="tb-field">
          <label>Your CBE Account Number</label>
          <input id="cbe-acc" type="text" placeholder="1000xxxxxxxxx"/>
        </div>
        <div class="tb-field">
          <label>Registered Phone Number (for OTP)</label>
          <input id="cbe-phone" type="tel" placeholder="09xxxxxxxx"
            value="${currentUser ? currentUser.phone : ''}"/>
        </div>
        <div class="tb-field">
          <label>Mobile Banking PIN</label>
          <input id="cbe-pin" type="password" placeholder="Enter your CBE PIN"/>
        </div>
        <button class="cbe-btn" id="cbe-otp-btn">Send OTP to My Phone</button>
        <div id="cbe-otp-area" style="display:none;">
          <div class="tb-field" style="margin-bottom:0.5rem;">
            <label id="cbe-otp-label">Enter OTP sent to your phone</label>
            <input id="cbe-otp" type="text" placeholder="6-digit OTP" maxlength="6"
              style="letter-spacing:4px;font-size:1.1rem;font-weight:700;text-align:center;"/>
          </div>
          <div id="cbe-otp-timer" style="font-size:0.7rem;color:#999;text-align:center;margin-bottom:0.5rem;"></div>
          <button class="cbe-btn" id="cbe-pay-btn">Verify OTP & Transfer</button>
        </div>
        <div id="cbe-processing" style="display:none;text-align:center;padding:1rem;">
          <div style="font-size:1.5rem;margin-bottom:0.5rem;">⏳</div>
          <div style="font-size:0.9rem;color:#555;">Processing transfer...</div>
        </div>
        <button class="tb-btn cancel" style="margin-top:0.5rem;" id="cbe-cancel">Cancel</button>
        <div class="tb-hint" style="margin-top:0.5rem;">Powered by CBE · OTP expires in 5 minutes</div>
      </div>
    </div>`;

  let cbeTimerInterval = null;

  $("cbe-otp-btn").onclick = async () => {
    const acc = $("cbe-acc").value.trim();
    const ph  = $("cbe-phone").value.trim();
    if (!acc || acc.length < 10) { alert("Enter a valid CBE account number."); return; }
    if (!ph  || ph.length < 9)   { alert("Enter the phone number registered with your CBE account."); return; }

    const btn = $("cbe-otp-btn");
    btn.disabled = true;
    btn.textContent = "Sending OTP...";

    try {
      const res  = await fetch("/api/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: ph }),
      });
      const data = await res.json();
      if (!res.ok) {
        btn.disabled = false; btn.textContent = "Send OTP to My Phone";
        alert(data.error || "Failed to send OTP."); return;
      }
      btn.textContent = "OTP Sent!";
      $("cbe-otp-area").style.display = "block";
      if (data.mode === "sandbox" && data.dev_otp) {
        const banner = $("cbe-sandbox-banner");
        banner.style.display = "block";
        banner.innerHTML = `<strong>SANDBOX MODE</strong> — Your OTP is: <strong style="font-size:1rem;letter-spacing:3px;">${data.dev_otp}</strong>`;
        $("cbe-otp-label").textContent = "Enter OTP (shown above in sandbox mode):";
      }
      let secondsLeft = data.expires_in || 300;
      clearInterval(cbeTimerInterval);
      cbeTimerInterval = setInterval(() => {
        secondsLeft--;
        const m = Math.floor(secondsLeft / 60);
        const s = secondsLeft % 60;
        const el = $("cbe-otp-timer");
        if (el) el.textContent = `OTP expires in ${m}:${s.toString().padStart(2,'0')}`;
        if (secondsLeft <= 0) { clearInterval(cbeTimerInterval); }
      }, 1000);
    } catch {
      btn.textContent = "OTP Sent (offline)";
      $("cbe-otp-area").style.display = "block";
      const fallback = String(Math.floor(100000 + Math.random() * 900000));
      window._cbeFallbackOtp = fallback;
      $("cbe-sandbox-banner").style.display = "block";
      $("cbe-sandbox-banner").innerHTML = `<strong>OFFLINE MODE</strong> — OTP: <strong style="font-size:1rem;letter-spacing:3px;">${fallback}</strong>`;
    }
  };

  $("cbe-pay-btn").onclick = async () => {
    const otp = $("cbe-otp").value.trim();
    const ph  = $("cbe-phone").value.trim();
    const acc = $("cbe-acc").value.trim();
    if (!otp) { alert("Enter the OTP code."); return; }

    const payBtn = $("cbe-pay-btn");
    payBtn.disabled = true; payBtn.textContent = "Verifying...";

    try {
      const res  = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: ph, code: otp }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        payBtn.disabled = false; payBtn.textContent = "Verify OTP & Transfer";
        $("cbe-otp").style.borderColor = "red";
        $("cbe-otp-label").innerHTML = `<span style="color:red;">${data.reason || "Incorrect OTP."}</span>`;
        return;
      }
      clearInterval(cbeTimerInterval);
      $("cbe-otp-area").style.display   = "none";
      $("cbe-cancel").style.display     = "none";
      $("cbe-processing").style.display = "block";
      try {
        const payRes = await fetch("/api/payment/cbe/initiate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, amount: total, account: acc }),
        });
        const payData = await payRes.json();
        if (payData.mode === "sandbox" || payData.success) {
          completeOrder(name, total, acc, "1000270328702", "CBE Birr", txRef);
        } else {
          alert("Payment error: " + (payData.error || "Unknown")); 
          $("cbe-processing").style.display = "none";
          $("cbe-cancel").style.display = "block";
        }
      } catch { completeOrder(name, total, acc, "1000270328702", "CBE Birr", txRef); }
    } catch {
      if (window._cbeFallbackOtp && otp === window._cbeFallbackOtp) {
        clearInterval(cbeTimerInterval);
        completeOrder(name, total, acc, "1000270328702", "CBE Birr", txRef);
      } else {
        payBtn.disabled = false; payBtn.textContent = "Verify OTP & Transfer";
        alert("Incorrect OTP.");
      }
    }
  };

  $("cbe-cancel").onclick = () => {
    clearInterval(cbeTimerInterval);
    payBackdrop.classList.remove("visible");
    openCart();
  };
}

// ── COMPLETE ORDER ─────────────────────────────────────────
async function completeOrder(custName, total, senderAcc, merchantAcc, provider, ref) {
  payBackdrop.classList.remove("visible");

  const orderId = `EE-${Math.floor(100000+Math.random()*900000)}`;
  const txRef   = ref || `TX-${provider.replace(" ","").toUpperCase()}-${Math.floor(100000+Math.random()*900000)}`;
  const now     = new Date().toLocaleString("en-ET",{timeZone:"Africa/Addis_Ababa"});

  const items = cart.map(c => {
    const m = MENU.find(i => i.id === c.id);
    return `${c.qty}x ${m.name}`;
  });
  const statuses = cart.map(c => {
    const m = MENU.find(i => i.id === c.id);
    return `${c.qty}x ${m.name} — ${m.time === "Ready Now" ? "Ready Now" : m.time}`;
  });

  const orderRecord = {
    orderId, txRef, custName,
    phone: currentUser ? currentUser.phone : "",
    provider, senderAcc, merchantAcc,
    items, statuses, total,
    orderType, status:"confirmed", date: now,
    address: orderType === "delivery" ? $("delivery-address").value : "Takeaway",
  };

  // Save to localStorage
  const all = JSON.parse(localStorage.getItem("ee_orders") || "[]");
  all.unshift(orderRecord);
  localStorage.setItem("ee_orders", JSON.stringify(all));

  // Award loyalty points to logged-in user
  if (currentUser) {
    const pts = Math.floor(total / 10);
    currentUser.points = (currentUser.points || 0) + pts;
    localStorage.setItem("ee_user", JSON.stringify(currentUser));
    const users = JSON.parse(localStorage.getItem("ee_users") || "[]");
    const idx   = users.findIndex(u => u.phone === currentUser.phone);
    if (idx >= 0) { users[idx].points = currentUser.points; localStorage.setItem("ee_users", JSON.stringify(users)); }
  }

  // POST to backend
  try {
    await fetch("/api/order", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify(orderRecord)
    });
  } catch {}

  // Clear cart
  cart = [];
  updateCart();

  // Show success
  $("success-msg").textContent = `Payment of ${total.toFixed(2)} ETB received via ${provider}. Order is being prepared!`;
  $("success-ref").textContent = `Order ID: ${orderId}  |  Ref: ${txRef}`;
  $("success-status").innerHTML = statuses.map(s => `<span>${s}</span>`).join("");
  successBackdrop.classList.add("visible");

  renderOrderHistory();
}

$("success-close-btn").addEventListener("click", () => {
  successBackdrop.classList.remove("visible");
  window.scrollTo({ top: $("menu").offsetTop - 80, behavior:"smooth" });
});

$("success-track-btn").addEventListener("click", () => {
  successBackdrop.classList.remove("visible");
  const ref = $("success-ref").textContent.split("|")[0].replace("Order ID:","").trim();
  $("track-ref-input").value = ref;
  document.getElementById("track").scrollIntoView({ behavior:"smooth" });
  setTimeout(() => $("track-btn").click(), 600);
});

// ── ORDER HISTORY ──────────────────────────────────────────
function renderOrderHistory() {
  const listEl = $("order-history-list");
  const noteEl = $("track-list-note");
  const all = JSON.parse(localStorage.getItem("ee_orders") || "[]");

  const userOrders = currentUser
    ? all.filter(o => o.phone === currentUser.phone || o.custName.includes(currentUser.fname))
    : [];

  if (!currentUser) {
    noteEl.textContent = "Log in to see your orders";
    listEl.innerHTML = `<div class="empty-history"><span>🔒</span><p>Log in to view your order history.</p></div>`;
    return;
  }

  noteEl.textContent = `${userOrders.length} order${userOrders.length !== 1 ? "s" : ""}`;

  if (!userOrders.length) {
    listEl.innerHTML = `<div class="empty-history"><span>📋</span><p>No orders yet.<br/>Place your first order!</p></div>`;
    return;
  }

  listEl.innerHTML = userOrders.slice(0, 10).map(o => `
    <div class="history-item">
      <div class="history-item-left">
        <span class="history-id">${o.orderId}</span>
        <span style="font-size:0.8rem;color:var(--text);">${o.items.slice(0,2).join(", ")}${o.items.length > 2 ? " +" + (o.items.length-2) + " more" : ""}</span>
        <span class="history-date">${o.date} · ${o.provider}</span>
      </div>
      <div class="history-item-right">
        <span class="history-amt">${o.total.toFixed(2)} ETB</span>
        <span class="status-pill status-${o.status}">${o.status}</span>
      </div>
    </div>`).join("");
}

// ── TRACKING MODE TOGGLE ───────────────────────────────────
let trackMode = "id";

document.querySelectorAll(".track-mode-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".track-mode-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    trackMode = btn.dataset.mode;
    $("track-result").innerHTML = ""; // clear results on switch

    if (trackMode === "id") {
      $("track-id-panel").style.display    = "block";
      $("track-phone-panel").style.display = "none";
    } else {
      $("track-id-panel").style.display    = "none";
      $("track-phone-panel").style.display = "block";
    }
  });
});

// ── TRACK BY ORDER ID ──────────────────────────────────────
$("track-btn").addEventListener("click", () => {
  const raw = $("track-ref-input").value.trim().toUpperCase();
  const res = $("track-result");
  if (!raw) { res.innerHTML = `<div class="track-error">Please enter an Order ID (e.g. EE-284710).</div>`; return; }

  const all   = JSON.parse(localStorage.getItem("ee_orders") || "[]");
  const order = all.find(o => o.orderId.toUpperCase() === raw || o.txRef.toUpperCase() === raw);

  if (!order) {
    res.innerHTML = `
      <div class="track-error">
        No order found for <strong>${raw}</strong>.<br/>
        <span style="font-size:0.78rem;">Try searching by phone number instead — use the tab above.</span>
      </div>`;
    return;
  }

  res.innerHTML = `
    <div class="track-result-box">
      <div class="tr-row"><span>Order ID</span><strong>${order.orderId}</strong></div>
      <div class="tr-row"><span>Ref / Tx</span><strong style="font-size:0.75rem;">${order.txRef}</strong></div>
      <div class="tr-row"><span>Customer</span><strong>${order.custName}</strong></div>
      <div class="tr-row"><span>Phone</span><strong>${order.phone || "—"}</strong></div>
      <div class="tr-row"><span>Payment</span><strong>${order.provider} ✅ Paid</strong></div>
      <div class="tr-row"><span>Type</span><strong>${order.orderType === "delivery" ? "🛵 Delivery" : "🏃 Takeaway"}</strong></div>
      <div class="tr-row"><span>Address</span><strong>${order.address || "—"}</strong></div>
      <div class="tr-row"><span>Total</span><strong style="color:var(--orange);">${(order.total||0).toFixed(2)} ETB</strong></div>
      <div class="tr-row"><span>Status</span><span class="status-pill status-${order.status}">${order.status}</span></div>
      <div class="tr-row"><span>Date</span><strong style="font-size:0.75rem;">${order.date}</strong></div>
      <div class="tr-speeds">${(order.statuses||[]).map(s => `<span>${s}</span>`).join("")}</div>
    </div>`;
});

// Allow Enter key on order ID input
$("track-ref-input").addEventListener("keydown", e => {
  if (e.key === "Enter") $("track-btn").click();
});

// ── TRACK BY PHONE NUMBER ──────────────────────────────────
$("track-phone-btn").addEventListener("click", () => {
  const phone = $("track-phone-input").value.trim();
  const res   = $("track-result");

  if (!phone || phone.length < 9) {
    res.innerHTML = `<div class="track-error">Please enter a valid phone number (e.g. 0911223344).</div>`;
    return;
  }

  const all    = JSON.parse(localStorage.getItem("ee_orders") || "[]");
  // Match by phone OR by customer name containing their registered name
  const matches = all.filter(o => {
    const pClean = phone.replace(/\s|-/g, "");
    const oClean = (o.phone || "").replace(/\s|-/g, "");
    return oClean === pClean || oClean.endsWith(pClean) || pClean.endsWith(oClean);
  });

  if (!matches.length) {
    res.innerHTML = `
      <div class="track-error">
        No orders found for phone number <strong>${phone}</strong>.<br/>
        <span style="font-size:0.78rem;">Make sure you used this number when ordering. Try your Order ID instead.</span>
      </div>`;
    return;
  }

  // Sort newest first
  matches.sort((a, b) => new Date(b.date) - new Date(a.date));

  res.innerHTML = `
    <div class="track-phone-count">
      📋 Found <strong>${matches.length} order${matches.length > 1 ? "s" : ""}</strong> for <strong>${phone}</strong>
    </div>
    <div class="phone-results-list">
      ${matches.map(o => `
        <div class="phone-result-card">
          <div class="prc-left">
            <span class="prc-id">${o.orderId}</span>
            <span class="prc-items">${(o.items || []).slice(0, 3).join(", ")}${(o.items||[]).length > 3 ? " +" + ((o.items||[]).length - 3) + " more" : ""}</span>
            <span class="prc-date">${o.date} · ${o.orderType === "delivery" ? "🛵 Delivery" : "🏃 Takeaway"}</span>
          </div>
          <div class="prc-right">
            <span class="prc-total">${(o.total||0).toFixed(2)} ETB</span>
            <span class="prc-provider">${o.provider}</span>
            <span class="status-pill status-${o.status}">${o.status}</span>
          </div>
        </div>`).join("")}
    </div>`;
});

// Allow Enter key on phone input
$("track-phone-input").addEventListener("keydown", e => {
  if (e.key === "Enter") $("track-phone-btn").click();
});

// ── CONTACT FORM ───────────────────────────────────────────
$("contact-form").addEventListener("submit", e => {
  e.preventDefault();
  const btn = e.target.querySelector("button[type=submit]");
  btn.textContent = "Sent! We will reply soon.";
  btn.disabled = true;
  btn.style.background = "var(--green)";
  setTimeout(() => { btn.textContent = "Send Message"; btn.disabled = false; btn.style.background = ""; }, 4000);
});

// ── INIT ───────────────────────────────────────────────────
renderMenu();
updateCart();
updateAuthUI();
