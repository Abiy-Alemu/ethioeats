// ============================================================
// EthioEats Express v2 — app.js
// Connects to FastAPI backend at window.API_BASE
// ============================================================

const API = window.API_BASE || "http://localhost:8000";
const $   = id => document.getElementById(id);

// ── MENU DATA ──────────────────────────────────────────────
const MENU = [
  { id:"m1",  name:"Double Smash Burger",   cat:"burgers",  price:280, icon:"🍔", time:"12min", speed:"fast",    popular:true  },
  { id:"m2",  name:"Classic Cheeseburger",  cat:"burgers",  price:220, icon:"🍔", time:"10min", speed:"fast",    popular:false },
  { id:"m3",  name:"BBQ Bacon Burger",      cat:"burgers",  price:310, icon:"🍔", time:"15min", speed:"fast",    popular:false },
  { id:"m4",  name:"Spicy Chicken Wings",   cat:"chicken",  price:350, icon:"🍗", time:"15min", speed:"fast",    popular:true  },
  { id:"m5",  name:"Crispy Fried Chicken",  cat:"chicken",  price:290, icon:"🍗", time:"12min", speed:"fast",    popular:false },
  { id:"m6",  name:"Chicken Sandwich",      cat:"chicken",  price:245, icon:"🍗", time:"8min",  speed:"instant", popular:false },
  { id:"m7",  name:"Pepperoni Feast Pizza", cat:"pizza",    price:480, icon:"🍕", time:"25min", speed:"medium",  popular:true  },
  { id:"m8",  name:"Margherita Pizza",      cat:"pizza",    price:390, icon:"🍕", time:"22min", speed:"medium",  popular:false },
  { id:"m9",  name:"BBQ Chicken Pizza",     cat:"pizza",    price:450, icon:"🍕", time:"25min", speed:"medium",  popular:false },
  { id:"m10", name:"Golden French Fries",   cat:"sides",    price:150, icon:"🍟", time:"5min",  speed:"instant", popular:false },
  { id:"m11", name:"Onion Rings",           cat:"sides",    price:160, icon:"🧅", time:"7min",  speed:"fast",    popular:false },
  { id:"m12", name:"Loaded Nachos",         cat:"sides",    price:195, icon:"🌽", time:"5min",  speed:"instant", popular:false },
  { id:"m13", name:"Cold Mango Juice",      cat:"drinks",   price:90,  icon:"🥤", time:"2min",  speed:"instant", popular:false },
  { id:"m14", name:"Strawberry Milkshake",  cat:"drinks",   price:135, icon:"🥤", time:"5min",  speed:"instant", popular:false },
  { id:"m15", name:"Soft Drink (330ml)",    cat:"drinks",   price:60,  icon:"🥤", time:"1min",  speed:"instant", popular:false },
  { id:"m16", name:"Double Fudge Brownie",  cat:"desserts", price:120, icon:"🍰", time:"3min",  speed:"instant", popular:false },
  { id:"m17", name:"Ice Cream Sundae",      cat:"desserts", price:110, icon:"🍨", time:"3min",  speed:"instant", popular:false },
  { id:"m18", name:"Cinnamon Donut",        cat:"desserts", price:80,  icon:"🍩", time:"2min",  speed:"instant", popular:false },
];

// ── STATE ──────────────────────────────────────────────────
let cart        = [];
let orderType   = "delivery";
let payProvider = "telebirr";
let activeCategory = "all";
let searchQuery    = "";
let currentUser    = JSON.parse(localStorage.getItem("ee_user") || "null");

// ── API HELPER ─────────────────────────────────────────────
async function api(method, path, body) {
  const opts = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${API}${path}`, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.error || "Request failed");
  return data;
}

// ── MENU RENDERING ─────────────────────────────────────────
function renderMenu() {
  let items = MENU;
  if (activeCategory !== "all") items = items.filter(i => i.cat === activeCategory);
  if (searchQuery) items = items.filter(i =>
    i.name.toLowerCase().includes(searchQuery) ||
    i.cat.toLowerCase().includes(searchQuery));

  const grid = $("menu-grid");
  if (!items.length) {
    grid.innerHTML = `<div class="col-span-full text-center py-16 text-gray-500">
      No items found for "<strong class="text-white">${searchQuery}</strong>"</div>`;
    return;
  }

  grid.innerHTML = items.map((item, idx) => {
    const speedColor = item.speed === "instant"
      ? "bg-green-500/20 text-green-400"
      : item.speed === "fast"
        ? "bg-brand/20 text-brand"
        : "bg-yellow-500/20 text-yellow-400";
    return `
      <div class="card p-0 overflow-hidden hover:border-brand/30 transition-all duration-300 animate-fade-in cursor-pointer"
        style="animation-delay:${idx*0.04}s">
        <div class="relative bg-dark-card2 h-40 flex items-center justify-center">
          <span class="text-6xl">${item.icon}</span>
          <span class="absolute top-3 left-3 ${speedColor} px-2.5 py-1 rounded-full text-xs font-bold">${item.time}</span>
          ${item.popular ? '<span class="absolute top-3 right-3 bg-brand text-white px-2 py-0.5 rounded-full text-xs font-bold">🔥 Hot</span>' : ""}
        </div>
        <div class="p-4">
          <div class="font-bold text-sm mb-1">${item.name}</div>
          <div class="text-gray-500 text-xs mb-3 capitalize">${item.cat}</div>
          <div class="flex items-center justify-between">
            <span class="font-black text-brand">${item.price} ETB</span>
            <button class="add-btn w-9 h-9 rounded-full bg-brand text-white flex items-center justify-center text-xl font-bold hover:scale-110 transition-transform"
              data-id="${item.id}">+</button>
          </div>
        </div>
      </div>`;
  }).join("");

  grid.querySelectorAll(".add-btn").forEach(btn =>
    btn.addEventListener("click", () => { addToCart(btn.dataset.id); openCart(); }));
}

// ── CATEGORY TABS ──────────────────────────────────────────
document.querySelectorAll(".cat-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".cat-tab").forEach(b => {
      b.className = "cat-tab px-5 py-2 text-sm whitespace-nowrap border border-dark-border rounded-xl text-gray-400 hover:border-brand/50 hover:text-white transition-all";
    });
    btn.className = "cat-tab btn-brand px-5 py-2 text-sm whitespace-nowrap";
    activeCategory = btn.dataset.cat;
    renderMenu();
  });
});

$("menu-search").addEventListener("input", e => {
  searchQuery = e.target.value.toLowerCase();
  renderMenu();
});

// ── CART ───────────────────────────────────────────────────
function addToCart(id) {
  const existing = cart.find(c => c.id === id);
  if (existing) existing.qty++;
  else cart.push({ id, qty: 1 });
  updateCartUI();
}

function removeFromCart(id) {
  const idx = cart.findIndex(c => c.id === id);
  if (idx > -1) {
    if (cart[idx].qty > 1) cart[idx].qty--;
    else cart.splice(idx, 1);
  }
  updateCartUI();
}

function updateCartUI() {
  const totalItems = cart.reduce((s, c) => s + c.qty, 0);
  $("cart-count").textContent = totalItems;

  const ci = $("cart-items");
  if (!cart.length) {
    ci.innerHTML = `<div class="text-center py-12 text-gray-500">
      <div class="text-4xl mb-3">🛒</div><p>Your cart is empty</p></div>`;
    updateTotals(); return;
  }

  ci.innerHTML = cart.map(c => {
    const item = MENU.find(i => i.id === c.id);
    return `
      <div class="flex items-center gap-3 p-3 rounded-xl bg-dark-DEFAULT border border-dark-border">
        <span class="text-2xl">${item.icon}</span>
        <div class="flex-1 min-w-0">
          <div class="font-semibold text-sm truncate">${item.name}</div>
          <div class="text-brand text-xs font-bold">${(item.price * c.qty).toFixed(0)} ETB</div>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="removeFromCart('${c.id}')"
            class="w-7 h-7 rounded-full border border-dark-border text-gray-400 hover:text-white hover:border-brand/50 flex items-center justify-center text-lg">−</button>
          <span class="font-bold text-sm w-4 text-center">${c.qty}</span>
          <button onclick="addToCart('${c.id}')"
            class="w-7 h-7 rounded-full bg-brand text-white flex items-center justify-center text-lg font-bold">+</button>
        </div>
      </div>`;
  }).join("");
  updateTotals();
}

function updateTotals() {
  const sub = cart.reduce((s, c) => {
    const item = MENU.find(i => i.id === c.id);
    return s + (item ? item.price * c.qty : 0);
  }, 0);
  const fee = orderType === "delivery" ? (sub >= 500 ? 0 : 40) : 10;
  const total = sub + fee;
  $("cart-sub").textContent   = `${sub.toFixed(2)} ETB`;
  $("cart-fee").textContent   = `${fee.toFixed(2)} ETB`;
  $("cart-total").textContent = `${total.toFixed(2)} ETB`;
  $("fee-label").textContent  = orderType === "delivery"
    ? (sub >= 500 ? "Delivery (FREE 🎉)" : "Delivery Fee")
    : "Service Fee";
}

// ── CART SIDEBAR ───────────────────────────────────────────
function openCart()  {
  $("cart-sidebar").classList.remove("translate-x-full");
  $("cart-overlay").classList.remove("hidden");
  updateCartUI();
}
function closeCart() {
  $("cart-sidebar").classList.add("translate-x-full");
  $("cart-overlay").classList.add("hidden");
}

$("cart-trigger").addEventListener("click", openCart);

document.querySelectorAll(".order-type").forEach(btn =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".order-type").forEach(b => {
      b.className = "order-type flex-1 py-2 text-sm border border-dark-border rounded-xl text-gray-400 hover:border-brand/50 transition-all";
    });
    btn.className = "order-type flex-1 btn-brand py-2 text-sm";
    orderType = btn.dataset.type;
    const df = $("delivery-fields");
    df.style.display = orderType === "delivery" ? "block" : "none";
    updateTotals();
  }));

document.querySelectorAll(".pay-method").forEach(btn =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".pay-method").forEach(b => {
      b.className = "pay-method flex-1 py-2 text-sm border border-dark-border rounded-xl text-gray-400 hover:border-brand/50 transition-all";
    });
    btn.className = "pay-method flex-1 btn-brand py-2 text-sm";
    payProvider = btn.dataset.provider;
  }));

// ── CHECKOUT ───────────────────────────────────────────────
$("checkout-btn").addEventListener("click", () => {
  if (!cart.length) return;
  const name  = $("cust-name").value.trim() || (currentUser ? `${currentUser.fname} ${currentUser.lname}` : "");
  const phone = $("cust-phone").value.trim() || (currentUser ? currentUser.phone : "");
  if (!name)  { alert("Please enter your name."); return; }
  if (!phone) { alert("Please enter your phone number."); return; }
  const total = parseFloat($("cart-total").textContent);
  closeCart();
  payProvider === "telebirr" ? showTelebirr(name, phone, total) : showCBE(name, phone, total);
  $("pay-backdrop").classList.remove("hidden");
  $("pay-backdrop").classList.add("flex");
});

// ── TELEBIRR MODAL ─────────────────────────────────────────
function showTelebirr(name, custPhone, total) {
  const orderId = `EE-${Math.floor(100000 + Math.random()*900000)}`;
  $("pay-modal").innerHTML = `
    <div class="card p-6 modal-anim w-full max-w-sm">
      <div class="flex items-center gap-3 mb-5">
        <span class="text-3xl">📱</span>
        <div>
          <div class="font-black text-lg text-brand">telebirr</div>
          <div class="text-gray-500 text-xs">Ethio Telecom Mobile Wallet</div>
        </div>
      </div>
      <div id="tb-sandbox" class="hidden mb-4 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs"></div>
      <div class="space-y-2 mb-4 text-sm">
        <div class="flex justify-between text-gray-400"><span>Merchant</span><strong class="text-white">Abiy Alemu Mengist</strong></div>
        <div class="flex justify-between text-gray-400"><span>Merchant Phone</span><strong class="text-white">0929464830</strong></div>
        <div class="flex justify-between text-gray-400"><span>Order ID</span><code class="text-brand text-xs">${orderId}</code></div>
      </div>
      <div class="bg-dark-card2 rounded-xl p-4 text-center mb-5">
        <div class="text-gray-400 text-xs mb-1">AMOUNT TO PAY</div>
        <div class="text-4xl font-black text-brand">${total.toFixed(2)}</div>
        <div class="text-gray-500 text-xs">Ethiopian Birr (ETB)</div>
      </div>
      <div class="space-y-3 mb-4">
        <input id="tb-phone" type="tel" placeholder="Telebirr phone (09xxxxxxxx)" class="input" value="${custPhone}"/>
        <input id="tb-pin" type="password" placeholder="Telebirr PIN" class="input"/>
      </div>
      <button id="tb-otp-btn" class="btn-brand w-full py-2.5 mb-3">Send OTP to My Phone</button>
      <div id="tb-otp-area" class="hidden space-y-3 mb-4">
        <div>
          <label id="tb-otp-label" class="text-xs text-gray-500 uppercase font-bold block mb-1.5">Enter OTP</label>
          <div class="flex gap-2">
            <input id="tb-otp" type="text" maxlength="6" placeholder="6-digit OTP"
              class="input text-center text-xl font-black tracking-widest flex-1"/>
            <button id="tb-resend" class="px-3 py-2 text-xs border border-dark-border rounded-lg text-gray-400 hover:border-brand/50">↺</button>
          </div>
          <div id="tb-timer" class="text-xs text-gray-500 text-center mt-1"></div>
        </div>
        <button id="tb-pay-btn" class="btn-brand w-full py-2.5 bg-green-600">✅ Verify OTP & Pay</button>
      </div>
      <div id="tb-processing" class="hidden text-center py-4">
        <div class="text-3xl mb-2 animate-pulse">⏳</div>
        <div class="text-gray-400 text-sm">Processing payment…</div>
      </div>
      <button id="tb-cancel" class="w-full py-2 text-gray-500 text-sm hover:text-white mt-1">Cancel</button>
      <div class="text-center text-gray-600 text-xs mt-3">🔒 Secured by Ethio Telecom · OTP expires in 5 min</div>
    </div>`;

  let timerInterval = null;

  async function sendOtp() {
    const ph = $("tb-phone").value.trim();
    if (!ph || ph.length < 9) { alert("Enter a valid phone number."); return; }
    const btn = $("tb-otp-btn");
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      const data = await api("POST", "/api/otp/request", { phone: ph });
      btn.textContent = "OTP Sent ✓";
      $("tb-otp-area").classList.remove("hidden");
      if (data.dev_otp) {
        $("tb-sandbox").classList.remove("hidden");
        $("tb-sandbox").innerHTML = `<strong>SANDBOX:</strong> Your OTP is <strong class="text-2xl tracking-widest">${data.dev_otp}</strong>`;
        $("tb-otp-label").textContent = "Enter OTP (shown above):";
      }
      let s = data.expires_in || 300;
      clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        s--;
        const el = $("tb-timer");
        if (el) el.textContent = `Expires in ${Math.floor(s/60)}:${(s%60).toString().padStart(2,"0")}`;
        if (s <= 0) clearInterval(timerInterval);
      }, 1000);
    } catch (e) {
      btn.disabled = false; btn.textContent = "Send OTP to My Phone";
      alert(e.message);
    }
  }

  $("tb-otp-btn").onclick = sendOtp;
  $("tb-resend").onclick  = () => {
    $("tb-otp-area").classList.add("hidden");
    const btn = $("tb-otp-btn");
    btn.disabled = false; btn.textContent = "Send OTP to My Phone";
    sendOtp();
  };

  $("tb-pay-btn").onclick = async () => {
    const otp = $("tb-otp").value.trim();
    const ph  = $("tb-phone").value.trim();
    if (!otp) { alert("Enter the OTP code."); return; }
    const btn = $("tb-pay-btn");
    btn.disabled = true; btn.textContent = "Verifying…";
    try {
      await api("POST", "/api/otp/verify", { phone: ph, code: otp });
      clearInterval(timerInterval);
      $("tb-otp-area").classList.add("hidden");
      $("tb-cancel").classList.add("hidden");
      $("tb-processing").classList.remove("hidden");
      await api("POST", "/api/payment/telebirr/initiate", { orderId, amount: total, phone: ph });
      await completeOrder(name, custPhone, total, ph, "0929464830", "Telebirr", orderId);
    } catch (e) {
      btn.disabled = false; btn.textContent = "✅ Verify OTP & Pay";
      $("tb-otp").style.borderColor = "#ef4444";
      $("tb-otp-label").innerHTML = `<span class="text-red-400">${e.message}</span>`;
    }
  };

  $("tb-cancel").onclick = () => {
    clearInterval(timerInterval);
    $("pay-backdrop").classList.add("hidden");
    openCart();
  };
}

// ── CBE MODAL ──────────────────────────────────────────────
function showCBE(name, custPhone, total) {
  const orderId = `EE-${Math.floor(100000 + Math.random()*900000)}`;
  const txRef   = `FT26${Math.floor(100000 + Math.random()*900000)}`;
  $("pay-modal").innerHTML = `
    <div class="card p-6 modal-anim w-full max-w-sm" style="border-color:#006400;">
      <div class="flex items-center gap-3 mb-5">
        <span class="text-3xl">🏦</span>
        <div>
          <div class="font-black text-lg" style="color:#006400;">CBE Birr</div>
          <div class="text-gray-500 text-xs">Commercial Bank of Ethiopia</div>
        </div>
      </div>
      <div id="cbe-sandbox" class="hidden mb-4 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-xs"></div>
      <div class="space-y-2 mb-4 text-sm">
        <div class="flex justify-between text-gray-400"><span>Payee</span><strong class="text-green-400">Abiy Alemu Mengist</strong></div>
        <div class="flex justify-between text-gray-400"><span>Merchant A/C</span><strong class="text-green-400">1000270328702</strong></div>
      </div>
      <div class="rounded-xl p-4 text-center mb-5" style="background:#1a2e1a;">
        <div class="text-gray-400 text-xs mb-1">TRANSFER AMOUNT</div>
        <div class="text-4xl font-black text-green-400">${total.toFixed(2)}</div>
        <div class="text-gray-500 text-xs">Ethiopian Birr (ETB)</div>
      </div>
      <div class="space-y-3 mb-4">
        <input id="cbe-acc" type="text" placeholder="Your CBE Account Number" class="input"/>
        <input id="cbe-phone" type="tel" placeholder="Registered phone (for OTP)" class="input" value="${custPhone}"/>
        <input id="cbe-pin" type="password" placeholder="Mobile Banking PIN" class="input"/>
      </div>
      <button id="cbe-otp-btn" class="btn-brand w-full py-2.5 mb-3">Send OTP to My Phone</button>
      <div id="cbe-otp-area" class="hidden space-y-3 mb-4">
        <div>
          <label id="cbe-otp-label" class="text-xs text-gray-500 uppercase font-bold block mb-1.5">Enter OTP</label>
          <input id="cbe-otp" type="text" maxlength="6" placeholder="6-digit OTP"
            class="input text-center text-xl font-black tracking-widest"/>
          <div id="cbe-timer" class="text-xs text-gray-500 text-center mt-1"></div>
        </div>
        <button id="cbe-pay-btn" class="w-full py-2.5 rounded-xl font-bold text-white" style="background:#006400;">✅ Verify OTP & Transfer</button>
      </div>
      <div id="cbe-processing" class="hidden text-center py-4">
        <div class="text-3xl mb-2 animate-pulse">⏳</div>
        <div class="text-gray-400 text-sm">Processing transfer…</div>
      </div>
      <button id="cbe-cancel" class="w-full py-2 text-gray-500 text-sm hover:text-white mt-1">Cancel</button>
      <div class="text-center text-gray-600 text-xs mt-3">🔒 Powered by Commercial Bank of Ethiopia</div>
    </div>`;

  let timerInterval = null;

  async function sendCbeOtp() {
    const acc = $("cbe-acc").value.trim();
    const ph  = $("cbe-phone").value.trim();
    if (!acc || acc.length < 10) { alert("Enter a valid CBE account number."); return; }
    if (!ph  || ph.length < 9)   { alert("Enter your registered phone number."); return; }
    const btn = $("cbe-otp-btn");
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      const data = await api("POST", "/api/otp/request", { phone: ph });
      btn.textContent = "OTP Sent ✓";
      $("cbe-otp-area").classList.remove("hidden");
      if (data.dev_otp) {
        $("cbe-sandbox").classList.remove("hidden");
        $("cbe-sandbox").innerHTML = `<strong>SANDBOX:</strong> OTP = <strong class="text-2xl tracking-widest">${data.dev_otp}</strong>`;
        $("cbe-otp-label").textContent = "Enter OTP (shown above):";
      }
      let s = data.expires_in || 300;
      clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        s--;
        const el = $("cbe-timer");
        if (el) el.textContent = `Expires in ${Math.floor(s/60)}:${(s%60).toString().padStart(2,"0")}`;
        if (s <= 0) clearInterval(timerInterval);
      }, 1000);
    } catch (e) {
      btn.disabled = false; btn.textContent = "Send OTP to My Phone";
      alert(e.message);
    }
  }

  $("cbe-otp-btn").onclick = sendCbeOtp;
  $("cbe-pay-btn").onclick = async () => {
    const otp = $("cbe-otp").value.trim();
    const ph  = $("cbe-phone").value.trim();
    const acc = $("cbe-acc").value.trim();
    if (!otp) { alert("Enter the OTP code."); return; }
    const btn = $("cbe-pay-btn");
    btn.disabled = true; btn.textContent = "Verifying…";
    try {
      await api("POST", "/api/otp/verify", { phone: ph, code: otp });
      clearInterval(timerInterval);
      $("cbe-otp-area").classList.add("hidden");
      $("cbe-cancel").classList.add("hidden");
      $("cbe-processing").classList.remove("hidden");
      await api("POST", "/api/payment/cbe/initiate", { orderId, amount: total, account: acc });
      await completeOrder(name, custPhone, total, acc, "1000270328702", "CBE Birr", txRef);
    } catch (e) {
      btn.disabled = false; btn.textContent = "✅ Verify OTP & Transfer";
      $("cbe-otp").style.borderColor = "#ef4444";
      $("cbe-otp-label").innerHTML = `<span class="text-red-400">${e.message}</span>`;
    }
  };

  $("cbe-cancel").onclick = () => {
    clearInterval(timerInterval);
    $("pay-backdrop").classList.add("hidden");
    openCart();
  };
}

// ── COMPLETE ORDER ─────────────────────────────────────────
async function completeOrder(custName, custPhone, total, senderAcc, merchantAcc, provider, orderId) {
  $("pay-backdrop").classList.add("hidden");

  const items    = cart.map(c => { const m = MENU.find(i => i.id === c.id); return `${c.qty}x ${m.name}`; });
  const statuses = cart.map(c => { const m = MENU.find(i => i.id === c.id); return `${c.qty}x ${m.name} (${m.time})`; });
  const date     = new Date().toLocaleString("en-ET", { timeZone: "Africa/Addis_Ababa" });
  const addr     = $("cust-addr") ? $("cust-addr").value.trim() : "";

  const order = {
    orderId, txRef: orderId, custName, phone: custPhone, provider,
    senderAcc, merchantAcc, items, statuses,
    total: parseFloat(total.toFixed(2)),
    orderType, address: addr || (orderType === "takeaway" ? "Takeaway" : ""),
    status: "confirmed", date,
  };

  // Save to MongoDB via FastAPI
  try {
    await api("POST", "/api/orders/", order);
  } catch {
    // Fallback to localStorage if server offline
    const local = JSON.parse(localStorage.getItem("ee_orders") || "[]");
    local.unshift(order);
    localStorage.setItem("ee_orders", JSON.stringify(local));
  }

  // Clear cart
  cart = [];
  updateCartUI();

  // Show success
  showSuccess(order);
  renderOrderHistory();
}

// ── SUCCESS SCREEN ─────────────────────────────────────────
function showSuccess(order) {
  $("pay-modal").innerHTML = `
    <div class="card p-8 text-center modal-anim">
      <div class="text-6xl mb-4">✅</div>
      <h2 class="text-2xl font-black mb-2 text-green-400">Order Placed!</h2>
      <p class="text-gray-400 text-sm mb-6">Your order has been sent to the kitchen.</p>
      <div class="bg-dark-card2 rounded-xl p-4 text-left space-y-2 text-sm mb-6">
        <div class="flex justify-between"><span class="text-gray-500">Order ID</span><code class="text-brand font-bold">${order.orderId}</code></div>
        <div class="flex justify-between"><span class="text-gray-500">Total</span><strong class="text-green-400">${order.total.toFixed(2)} ETB</strong></div>
        <div class="flex justify-between"><span class="text-gray-500">Payment</span><strong>${order.provider} ✅</strong></div>
        <div class="flex justify-between"><span class="text-gray-500">Type</span><strong>${order.orderType === "delivery" ? "🛵 Delivery" : "🏃 Takeaway"}</strong></div>
      </div>
      <p class="text-gray-500 text-xs mb-6">Save your Order ID: <code class="text-brand">${order.orderId}</code><br/>Use it to track your order below.</p>
      <button onclick="document.getElementById('pay-backdrop').classList.add('hidden');document.getElementById('pay-backdrop').classList.remove('flex')"
        class="btn-brand w-full py-3">Done 🎉</button>
    </div>`;
  $("pay-backdrop").classList.remove("hidden");
  $("pay-backdrop").classList.add("flex");
}

// ── TRACKING ───────────────────────────────────────────────
let trackMode = "id";

document.querySelectorAll(".track-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".track-tab").forEach(b => {
      b.className = "track-tab px-6 py-2.5 text-sm border border-dark-border rounded-xl text-gray-400 hover:border-brand/50 hover:text-white transition-all";
    });
    btn.className = "track-tab btn-brand px-6 py-2.5 text-sm";
    trackMode = btn.dataset.mode;
    $("track-result").innerHTML = "";
    $("track-id-panel").classList.toggle("hidden", trackMode !== "id");
    $("track-phone-panel").classList.toggle("hidden", trackMode !== "phone");
  });
});

$("track-id-btn").addEventListener("click", async () => {
  const id  = $("track-ref").value.trim().toUpperCase();
  const res = $("track-result");
  if (!id) { res.innerHTML = trackError("Please enter an Order ID."); return; }
  try {
    const order = await api("GET", `/api/orders/track/${id}`);
    res.innerHTML = trackCard(order);
  } catch {
    // Fallback to localStorage
    const local = JSON.parse(localStorage.getItem("ee_orders") || "[]");
    const order = local.find(o => o.orderId.toUpperCase() === id || o.txRef?.toUpperCase() === id);
    res.innerHTML = order ? trackCard(order) : trackError(`No order found for <strong>${id}</strong>. Try searching by phone instead.`);
  }
});

$("track-ref").addEventListener("keydown", e => { if (e.key === "Enter") $("track-id-btn").click(); });

$("track-phone-btn").addEventListener("click", async () => {
  const ph  = $("track-phone").value.trim();
  const res = $("track-result");
  if (!ph || ph.length < 9) { res.innerHTML = trackError("Enter a valid phone number."); return; }
  try {
    const orders = await api("GET", `/api/orders/my/${ph}`);
    if (!orders.length) throw new Error("No orders found.");
    res.innerHTML = `
      <div class="text-xs text-gray-500 mb-3">Found <strong class="text-brand">${orders.length} order${orders.length>1?"s":""}</strong> for ${ph}</div>
      ${orders.map(o => `
        <div class="p-3 rounded-xl bg-dark-DEFAULT border border-dark-border mb-2 flex justify-between items-start">
          <div>
            <div class="font-mono text-xs text-brand font-bold">${o.orderId}</div>
            <div class="text-xs text-gray-400 mt-0.5">${(o.items||[]).slice(0,2).join(", ")}</div>
            <div class="text-xs text-gray-600 mt-0.5">${o.date}</div>
          </div>
          <div class="text-right">
            <div class="font-bold text-sm">${(o.total||0).toFixed(0)} ETB</div>
            <span class="status-pill s-${o.status} mt-1 block">${o.status}</span>
          </div>
        </div>`).join("")}`;
  } catch {
    const local = JSON.parse(localStorage.getItem("ee_orders") || "[]");
    const matches = local.filter(o => (o.phone||"").replace(/\s|-/g,"") === ph.replace(/\s|-/g,""));
    if (!matches.length) { res.innerHTML = trackError("No orders found for that number."); return; }
    res.innerHTML = matches.map(o => `
      <div class="p-3 rounded-xl bg-dark-DEFAULT border border-dark-border mb-2">
        <code class="text-brand text-xs">${o.orderId}</code> — ${(o.total||0).toFixed(0)} ETB
        <span class="status-pill s-${o.status} ml-2">${o.status}</span>
      </div>`).join("");
  }
});

$("track-phone").addEventListener("keydown", e => { if (e.key === "Enter") $("track-phone-btn").click(); });

function trackError(msg) {
  return `<div class="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">${msg}</div>`;
}

function trackCard(o) {
  return `
    <div class="p-4 rounded-xl bg-dark-DEFAULT border border-brand/20 text-sm space-y-2">
      <div class="flex justify-between"><span class="text-gray-500">Order ID</span><code class="text-brand font-bold">${o.orderId}</code></div>
      <div class="flex justify-between"><span class="text-gray-500">Customer</span><span>${o.custName}</span></div>
      <div class="flex justify-between"><span class="text-gray-500">Phone</span><span>${o.phone||"—"}</span></div>
      <div class="flex justify-between"><span class="text-gray-500">Payment</span><span>${o.provider} ✅</span></div>
      <div class="flex justify-between"><span class="text-gray-500">Type</span><span>${o.orderType==="delivery"?"🛵 Delivery":"🏃 Takeaway"}</span></div>
      <div class="flex justify-between"><span class="text-gray-500">Total</span><strong class="text-brand">${(o.total||0).toFixed(2)} ETB</strong></div>
      <div class="flex justify-between items-center"><span class="text-gray-500">Status</span><span class="status-pill s-${o.status}">${o.status}</span></div>
    </div>`;
}

// ── ORDER HISTORY ──────────────────────────────────────────
function renderOrderHistory() {
  const el = $("order-history");
  const orders = JSON.parse(localStorage.getItem("ee_orders") || "[]").slice(0, 5);
  if (!orders.length) {
    el.innerHTML = `<div class="text-gray-600 text-sm text-center py-8">No orders yet.<br/>Your history appears here after ordering.</div>`;
    return;
  }
  el.innerHTML = orders.map(o => `
    <div class="flex justify-between items-start p-3 rounded-lg bg-dark-DEFAULT border border-dark-border mb-2 text-xs">
      <div>
        <div class="font-mono text-brand font-bold">${o.orderId}</div>
        <div class="text-gray-500 mt-0.5">${(o.items||[]).slice(0,2).join(", ")}</div>
      </div>
      <div class="text-right">
        <div class="font-bold text-sm">${(o.total||0).toFixed(0)} ETB</div>
        <span class="status-pill s-${o.status}">${o.status}</span>
      </div>
    </div>`).join("");
}

// ── AUTH ───────────────────────────────────────────────────
function openAuth(tab = "login") {
  $("auth-backdrop").classList.remove("hidden");
  $("auth-backdrop").classList.add("flex");
  switchAuth(tab);
}

function closeAuth() {
  $("auth-backdrop").classList.add("hidden");
  $("auth-backdrop").classList.remove("flex");
}

function switchAuth(tab) {
  $("auth-login").classList.toggle("hidden", tab !== "login");
  $("auth-signup").classList.toggle("hidden", tab !== "signup");
  $("tab-login").className  = `flex-1 pb-3 font-bold text-sm border-b-2 ${tab==="login"  ? "text-brand border-brand" : "text-gray-500 border-transparent"}`;
  $("tab-signup").className = `flex-1 pb-3 font-bold text-sm border-b-2 ${tab==="signup" ? "text-brand border-brand" : "text-gray-500 border-transparent"}`;
}

function updateAuthUI() {
  const btn = $("auth-btn");
  if (currentUser) {
    btn.textContent = `👤 ${currentUser.fname}`;
    btn.onclick = () => { window.location.href = "/account"; };
  } else {
    btn.textContent = "Sign In";
    btn.onclick = () => openAuth("login");
  }
}

$("login-btn").addEventListener("click", async () => {
  const phone = $("login-phone").value.trim();
  const pass  = $("login-pass").value;
  const err   = $("login-err");
  err.classList.add("hidden");
  try {
    const data = await api("POST", "/api/auth/login", { phone, password: pass });
    currentUser = data.user;
    localStorage.setItem("ee_user", JSON.stringify(currentUser));
    closeAuth();
    updateAuthUI();
  } catch (e) {
    err.textContent = e.message;
    err.classList.remove("hidden");
  }
});

$("reg-btn").addEventListener("click", async () => {
  const err = $("reg-err");
  err.classList.add("hidden");
  const body = {
    fname:    $("reg-fname").value.trim(),
    lname:    $("reg-lname").value.trim(),
    phone:    $("reg-phone").value.trim(),
    email:    $("reg-email").value.trim(),
    password: $("reg-pass").value,
  };
  if (!body.fname || !body.phone || !body.password) {
    err.textContent = "Please fill in all required fields.";
    err.classList.remove("hidden"); return;
  }
  try {
    const data = await api("POST", "/api/auth/register", body);
    currentUser = data.user;
    localStorage.setItem("ee_user", JSON.stringify(currentUser));
    closeAuth();
    updateAuthUI();
    alert(`Welcome, ${currentUser.fname}! Account created.`);
  } catch (e) {
    err.textContent = e.message;
    err.classList.remove("hidden");
  }
});

// ── CONTACT ────────────────────────────────────────────────
$("contact-btn").addEventListener("click", () => {
  const name = $("c-name").value.trim();
  const msg  = $("c-msg").value.trim();
  const stat = $("contact-status");
  if (!name || !msg) { alert("Please fill in all fields."); return; }
  stat.className = "mt-3 text-center text-sm text-green-400";
  stat.textContent = "✅ Message sent! We'll get back to you soon.";
  stat.classList.remove("hidden");
  $("c-name").value = $("c-phone").value = $("c-subject").value = $("c-msg").value = "";
});

// ── INIT ───────────────────────────────────────────────────
renderMenu();
renderOrderHistory();
updateAuthUI();
