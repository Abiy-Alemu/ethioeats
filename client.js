// ============================================================
// ETHIOEATS EXPRESS — client.js  (Restaurant Admin Dashboard)
// Features: Accept/Reject orders, real-time polling, alerts
// ============================================================

const MENU_ITEMS = [
  { id:"m1",  name:"Double Smash Burger",   cat:"burgers",  price:280, icon:"🍔", speed:"fast",    popular:true  },
  { id:"m2",  name:"Classic Cheeseburger",  cat:"burgers",  price:220, icon:"🍔", speed:"fast",    popular:false },
  { id:"m3",  name:"BBQ Bacon Burger",      cat:"burgers",  price:310, icon:"🍔", speed:"fast",    popular:false },
  { id:"m4",  name:"Spicy Chicken Wings",   cat:"chicken",  price:350, icon:"🍗", speed:"fast",    popular:true  },
  { id:"m5",  name:"Crispy Fried Chicken",  cat:"chicken",  price:290, icon:"🍗", speed:"fast",    popular:false },
  { id:"m6",  name:"Chicken Sandwich",      cat:"chicken",  price:245, icon:"🍗", speed:"instant", popular:false },
  { id:"m7",  name:"Pepperoni Feast Pizza", cat:"pizza",    price:480, icon:"🍕", speed:"medium",  popular:true  },
  { id:"m8",  name:"Margherita Pizza",      cat:"pizza",    price:390, icon:"🍕", speed:"medium",  popular:false },
  { id:"m9",  name:"BBQ Chicken Pizza",     cat:"pizza",    price:450, icon:"🍕", speed:"medium",  popular:false },
  { id:"m10", name:"Golden French Fries",   cat:"sides",    price:150, icon:"🍟", speed:"instant", popular:false },
  { id:"m11", name:"Onion Rings",           cat:"sides",    price:160, icon:"🧅", speed:"fast",    popular:false },
  { id:"m12", name:"Loaded Nachos",         cat:"sides",    price:195, icon:"🌽", speed:"instant", popular:false },
  { id:"m13", name:"Cold Mango Juice",      cat:"drinks",   price:90,  icon:"🥤", speed:"instant", popular:false },
  { id:"m14", name:"Strawberry Milkshake",  cat:"drinks",   price:135, icon:"🥤", speed:"instant", popular:false },
  { id:"m15", name:"Soft Drink (330ml)",    cat:"drinks",   price:60,  icon:"🥤", speed:"instant", popular:false },
  { id:"m16", name:"Double Fudge Brownie",  cat:"desserts", price:120, icon:"🍰", speed:"instant", popular:false },
  { id:"m17", name:"Ice Cream Sundae",      cat:"desserts", price:110, icon:"🍨", speed:"instant", popular:false },
  { id:"m18", name:"Cinnamon Donut",        cat:"desserts", price:80,  icon:"🍩", speed:"instant", popular:false },
];

const $ = id => document.getElementById(id);
let allOrders    = [];
let allCustomers = [];
let currentView  = "overview";
let lastOrderCount = 0;
let newOrderAlert  = false;

// ── CLOCK ──────────────────────────────────────────────────
function updateClock() {
  const now = new Date().toLocaleString("en-ET", {
    timeZone:"Africa/Addis_Ababa", hour12:true,
    weekday:"short", hour:"2-digit", minute:"2-digit"
  });
  $("current-time").textContent = now;
}
updateClock();
setInterval(updateClock, 30000);

// ── NOTIFICATION TOAST ─────────────────────────────────────
function showToast(msg, type = "info") {
  let toast = document.getElementById("admin-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "admin-toast";
    toast.style.cssText = `
      position:fixed;top:72px;right:1.5rem;z-index:9999;
      background:var(--card2);border:1px solid var(--border);
      padding:0.9rem 1.4rem;border-radius:12px;
      font-family:var(--font);font-size:0.88rem;font-weight:600;
      box-shadow:0 8px 30px rgba(0,0,0,0.4);
      display:flex;align-items:center;gap:0.65rem;
      transition:all 0.3s ease;max-width:320px;
    `;
    document.body.appendChild(toast);
  }
  const colors = { info:"#3b82f6", success:"#10b981", warning:"#f59e0b", error:"#ef4444", new:"#ff6b2b" };
  toast.style.borderColor = colors[type] || "#3b82f6";
  toast.innerHTML = `<span style="font-size:1.3rem;">${
    {info:"ℹ️",success:"✅",warning:"⚠️",error:"❌",new:"🔔"}[type]||"ℹ️"
  }</span><span>${msg}</span>`;
  toast.style.opacity = "1";
  toast.style.transform = "translateX(0)";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.style.opacity = "0"; }, 3500);
}

// ── VIEW SWITCHING ─────────────────────────────────────────
function switchView(viewId) {
  document.querySelectorAll("[id^='view-']").forEach(el => el.style.display = "none");
  document.querySelectorAll(".dash-nav-item").forEach(btn => btn.classList.remove("active"));
  $(`view-${viewId}`).style.display = "block";
  const navBtn = document.querySelector(`.dash-nav-item[data-view="${viewId}"]`);
  if (navBtn) navBtn.classList.add("active");
  currentView = viewId;
  const titles = {
    overview:"Dashboard Overview", orders:"All Orders", "new-orders":"🔔 New Orders — Action Required",
    customers:"Customers", "menu-mgr":"Menu Manager", revenue:"Revenue"
  };
  $("topbar-title").textContent = titles[viewId] || "Dashboard";
  if (viewId === "orders")      renderAllOrders();
  if (viewId === "new-orders")  renderNewOrders();
  if (viewId === "customers")   renderCustomers();
  if (viewId === "menu-mgr")    renderMenuMgr();
  if (viewId === "revenue")     renderRevenue();
}

document.querySelectorAll(".dash-nav-item[data-view]").forEach(btn =>
  btn.addEventListener("click", () => switchView(btn.dataset.view)));

// ── LOAD DATA ──────────────────────────────────────────────
async function loadData(silent = false) {
  try {
    const res = await fetch("/api/orders");
    if (res.ok) allOrders = await res.json();
    else throw new Error();
  } catch {
    allOrders = JSON.parse(localStorage.getItem("ee_orders") || "[]");
  }
  try {
    const res2 = await fetch("/api/users");
    if (res2.ok) allCustomers = await res2.json();
    else throw new Error();
  } catch {
    allCustomers = JSON.parse(localStorage.getItem("ee_users") || "[]");
  }

  // Check for new orders since last poll
  const pendingOrders = allOrders.filter(o => o.status === "confirmed" || o.status === "pending");
  if (!silent && pendingOrders.length > lastOrderCount && lastOrderCount >= 0) {
    const diff = pendingOrders.length - lastOrderCount;
    if (diff > 0 && lastOrderCount !== -1) {
      showToast(`${diff} new order${diff > 1 ? "s" : ""} need your attention!`, "new");
      updateNewOrderBadge(pendingOrders.length);
      // Try browser notification
      if (Notification.permission === "granted") {
        new Notification("🔥 EthioEats — New Order!", {
          body: `${diff} new order${diff > 1 ? "s" : ""} waiting for acceptance.`,
          icon: "/favicon.ico",
        });
      }
    }
  }
  lastOrderCount = pendingOrders.length;

  renderOverview();
  if (currentView === "orders")     renderAllOrders();
  if (currentView === "new-orders") renderNewOrders();
  if (currentView === "revenue")    renderRevenue();
}

// ── NEW ORDER BADGE ────────────────────────────────────────
function updateNewOrderBadge(count) {
  let badge = document.getElementById("new-orders-badge");
  const navItem = document.querySelector('.dash-nav-item[data-view="new-orders"]');
  if (!navItem) return;
  if (!badge) {
    badge = document.createElement("span");
    badge.id = "new-orders-badge";
    badge.style.cssText = `
      background:var(--grad);color:#fff;font-size:0.6rem;font-weight:800;
      padding:0.15rem 0.45rem;border-radius:50px;margin-left:auto;
    `;
    navItem.appendChild(badge);
  }
  badge.textContent = count;
  badge.style.display = count > 0 ? "inline-block" : "none";
}

// ── REQUEST BROWSER NOTIFICATIONS ─────────────────────────
function requestNotificationPermission() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

// ── ACCEPT / REJECT ORDER ──────────────────────────────────
async function acceptOrder(orderId) {
  await changeOrderStatus(orderId, "preparing");
  showToast(`Order ${orderId} accepted — now preparing!`, "success");
  renderNewOrders();
  renderOverview();
}

async function rejectOrder(orderId, reason) {
  await changeOrderStatus(orderId, "cancelled");
  // Optionally send rejection reason via API
  try {
    await fetch("/api/order-reject", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, reason: reason || "Restaurant is currently unavailable." }),
    });
  } catch {}
  showToast(`Order ${orderId} rejected.`, "warning");
  renderNewOrders();
  renderOverview();
}

async function changeOrderStatus(orderId, status) {
  // Update local state
  const order = allOrders.find(o => o.orderId === orderId);
  if (order) order.status = status;

  // Persist locally
  localStorage.setItem("ee_orders", JSON.stringify(allOrders));

  // Sync to server
  try {
    await fetch("/api/order-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
  } catch {}
}

// ── REJECT MODAL ───────────────────────────────────────────
function showRejectModal(orderId) {
  let modal = document.getElementById("reject-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "reject-modal";
    modal.style.cssText = `
      position:fixed;inset:0;background:rgba(0,0,0,0.75);backdrop-filter:blur(6px);
      z-index:500;display:flex;align-items:center;justify-content:center;padding:1rem;
    `;
    document.body.appendChild(modal);
  }
  modal.innerHTML = `
    <div style="background:var(--card);border:1px solid var(--border);border-radius:16px;
      padding:2rem;width:min(420px,100%);animation:scaleIn 0.25s ease;">
      <h3 style="margin-bottom:0.5rem;">Reject Order <span style="color:var(--orange);">${orderId}</span></h3>
      <p style="color:var(--muted);font-size:0.85rem;margin-bottom:1.25rem;">
        The customer will be notified. Please select a reason:
      </p>
      <div style="display:flex;flex-direction:column;gap:0.5rem;margin-bottom:1.25rem;" id="reject-reasons">
        <label style="display:flex;align-items:center;gap:0.65rem;font-size:0.88rem;cursor:pointer;">
          <input type="radio" name="reason" value="Kitchen is closed right now."/> Kitchen is closed right now
        </label>
        <label style="display:flex;align-items:center;gap:0.65rem;font-size:0.88rem;cursor:pointer;">
          <input type="radio" name="reason" value="Ingredients unavailable for this order."/> Ingredients unavailable
        </label>
        <label style="display:flex;align-items:center;gap:0.65rem;font-size:0.88rem;cursor:pointer;">
          <input type="radio" name="reason" value="We are too busy right now. Please order again later."/> Too busy right now
        </label>
        <label style="display:flex;align-items:center;gap:0.65rem;font-size:0.88rem;cursor:pointer;">
          <input type="radio" name="reason" value="Delivery not available to your area."/> Delivery area unavailable
        </label>
        <label style="display:flex;align-items:center;gap:0.65rem;font-size:0.88rem;cursor:pointer;">
          <input type="radio" name="reason" value="custom"/> Other reason:
        </label>
        <input id="custom-reason-inp" type="text" placeholder="Type your reason..."
          class="finput" style="margin-left:1.5rem;font-size:0.82rem;"/>
      </div>
      <div style="display:flex;gap:0.75rem;">
        <button class="btn-primary" style="flex:1;background:linear-gradient(135deg,#ef4444,#b91c1c);"
          id="confirm-reject-btn">Confirm Rejection</button>
        <button class="btn-ghost" style="flex:1;" onclick="document.getElementById('reject-modal').remove();">
          Cancel
        </button>
      </div>
    </div>`;

  document.getElementById("confirm-reject-btn").onclick = () => {
    const selected = modal.querySelector('input[name="reason"]:checked');
    let reason = selected ? selected.value : "Order rejected by restaurant.";
    if (reason === "custom") {
      reason = document.getElementById("custom-reason-inp").value.trim() || "Order rejected by restaurant.";
    }
    modal.remove();
    rejectOrder(orderId, reason);
  };
}

// ── RENDER NEW ORDERS (Action Queue) ──────────────────────
function renderNewOrders() {
  const container = $("new-orders-list");
  if (!container) return;

  const pending = allOrders.filter(o =>
    o.status === "confirmed" || o.status === "pending"
  );

  // Update badge
  updateNewOrderBadge(pending.length);
  lastOrderCount = pending.length;

  if (!pending.length) {
    container.innerHTML = `
      <div style="text-align:center;padding:4rem 2rem;color:var(--muted);">
        <div style="font-size:3.5rem;margin-bottom:1rem;">✅</div>
        <h3 style="margin-bottom:0.5rem;">All caught up!</h3>
        <p style="font-size:0.88rem;">No pending orders. New orders will appear here instantly.</p>
      </div>`;
    return;
  }

  container.innerHTML = pending.map(o => `
    <div class="new-order-card" id="noc-${o.orderId}">
      <div class="noc-header">
        <div>
          <span class="noc-id">${o.orderId}</span>
          <span class="noc-time">${o.date}</span>
        </div>
        <div style="display:flex;align-items:center;gap:0.65rem;">
          <span class="status-pill status-confirmed">Awaiting Accept</span>
          <span style="font-size:0.85rem;color:var(--muted);">${o.provider}</span>
        </div>
      </div>

      <div class="noc-body">
        <div class="noc-section">
          <div class="noc-label">Customer</div>
          <div class="noc-value">${o.custName} &nbsp;|&nbsp; 📱 ${o.phone || "—"}</div>
        </div>
        <div class="noc-section">
          <div class="noc-label">Order Type</div>
          <div class="noc-value">${o.orderType === "delivery" ? "🛵 Delivery to: " + (o.address || "—") : "🏃 Takeaway (in-store)"}</div>
        </div>
        <div class="noc-section">
          <div class="noc-label">Items Ordered</div>
          <div class="noc-items-list">
            ${(o.statuses || o.items || []).map(item => `<span class="noc-item-chip">${item}</span>`).join("")}
          </div>
        </div>
        <div class="noc-section">
          <div class="noc-label">Payment</div>
          <div class="noc-value">
            <strong style="color:var(--green);">✅ PAID — ${(o.total||0).toFixed(2)} ETB</strong>
            &nbsp; via ${o.provider}
          </div>
        </div>
      </div>

      <div class="noc-actions">
        <button class="noc-accept-btn" onclick="acceptOrder('${o.orderId}')">
          ✅ Accept Order
        </button>
        <button class="noc-reject-btn" onclick="showRejectModal('${o.orderId}')">
          ❌ Reject / Can't Fulfil
        </button>
        <select class="status-select" style="margin-left:auto;" onchange="changeOrderStatus('${o.orderId}', this.value).then(() => loadData(true))">
          <option value="confirmed"  selected>confirmed</option>
          <option value="preparing">preparing</option>
          <option value="ready">ready</option>
          <option value="delivered">delivered</option>
          <option value="cancelled">cancelled</option>
        </select>
      </div>
    </div>`).join("");
}

// ── OVERVIEW ───────────────────────────────────────────────
function renderOverview() {
  const total   = allOrders.length;
  const revenue = allOrders.reduce((s, o) => s + (o.total || 0), 0);
  const pending = allOrders.filter(o => o.status === "confirmed" || o.status === "pending").length;

  $("s-orders").textContent    = total;
  $("s-revenue").textContent   = revenue.toFixed(0) + " ETB";
  $("s-customers").textContent = allCustomers.length;
  $("s-pending").textContent   = pending;

  const tbody = $("recent-orders-body");
  const recent = allOrders.slice(0, 8);
  if (!recent.length) {
    tbody.innerHTML = `<tr class="no-data-row"><td colspan="8">No orders yet.</td></tr>`;
  } else {
    tbody.innerHTML = recent.map(o => `
      <tr>
        <td><span class="order-id">${o.orderId}</span></td>
        <td>${o.custName}</td>
        <td>${(o.items||[]).slice(0,2).join(", ")}${(o.items||[]).length>2?"…":""}</td>
        <td><strong>${(o.total||0).toFixed(2)} ETB</strong></td>
        <td>${o.provider}</td>
        <td>${o.orderType === "delivery" ? "🛵 Delivery" : "🏃 Takeaway"}</td>
        <td><span class="status-pill status-${o.status}">${o.status}</span></td>
        <td style="color:var(--muted);font-size:0.78rem;">${o.date}</td>
      </tr>`).join("");
  }

  const tele = allOrders.filter(o => o.provider === "Telebirr").length;
  const cbe  = allOrders.filter(o => o.provider === "CBE Birr").length;
  $("pay-breakdown").innerHTML = total ? `
    <div style="display:flex;flex-direction:column;gap:0.75rem;">
      <div style="display:flex;justify-content:space-between;font-size:0.85rem;">
        <span>📱 Telebirr</span><strong>${tele} orders (${total?((tele/total)*100).toFixed(0):0}%)</strong>
      </div>
      <div style="background:rgba(255,107,43,0.12);border-radius:4px;height:8px;">
        <div style="width:${total?(tele/total)*100:0}%;background:var(--grad);height:100%;border-radius:4px;"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:0.85rem;">
        <span>🏦 CBE Birr</span><strong>${cbe} orders (${total?((cbe/total)*100).toFixed(0):0}%)</strong>
      </div>
      <div style="background:rgba(59,130,246,0.12);border-radius:4px;height:8px;">
        <div style="width:${total?(cbe/total)*100:0}%;background:#3b82f6;height:100%;border-radius:4px;"></div>
      </div>
    </div>` : "<span style='color:var(--muted);font-size:0.85rem;'>No data yet</span>";

  const deli = allOrders.filter(o => o.orderType === "delivery").length;
  const tkwy = allOrders.filter(o => o.orderType === "takeaway").length;
  $("type-breakdown").innerHTML = total ? `
    <div style="display:flex;flex-direction:column;gap:0.75rem;">
      <div style="display:flex;justify-content:space-between;font-size:0.85rem;">
        <span>🛵 Delivery</span><strong>${deli} orders</strong>
      </div>
      <div style="background:rgba(16,185,129,0.12);border-radius:4px;height:8px;">
        <div style="width:${total?(deli/total)*100:0}%;background:var(--green);height:100%;border-radius:4px;"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:0.85rem;">
        <span>🏃 Takeaway</span><strong>${tkwy} orders</strong>
      </div>
      <div style="background:rgba(245,158,11,0.12);border-radius:4px;height:8px;">
        <div style="width:${total?(tkwy/total)*100:0}%;background:#f59e0b;height:100%;border-radius:4px;"></div>
      </div>
    </div>` : "<span style='color:var(--muted);font-size:0.85rem;'>No data yet</span>";
}

// ── ALL ORDERS ─────────────────────────────────────────────
function renderAllOrders(filter = "", statusFilter = "all") {
  const tbody = $("all-orders-body");
  let orders = allOrders;
  if (statusFilter !== "all") orders = orders.filter(o => o.status === statusFilter);
  if (filter) orders = orders.filter(o =>
    o.orderId.toLowerCase().includes(filter) ||
    o.custName.toLowerCase().includes(filter) ||
    (o.phone||"").includes(filter));

  if (!orders.length) {
    tbody.innerHTML = `<tr class="no-data-row"><td colspan="10">No orders found.</td></tr>`;
    return;
  }
  tbody.innerHTML = orders.map(o => `
    <tr>
      <td><span class="order-id">${o.orderId}</span></td>
      <td>${o.custName}</td>
      <td style="font-size:0.78rem;color:var(--muted);">${o.phone||"—"}</td>
      <td style="font-size:0.78rem;">${(o.items||[]).join(", ")}</td>
      <td><strong>${(o.total||0).toFixed(2)} ETB</strong></td>
      <td>${o.provider}</td>
      <td>${o.orderType==="delivery"?"🛵 Delivery":"🏃 Takeaway"}</td>
      <td><span class="status-pill status-${o.status}">${o.status}</span></td>
      <td style="color:var(--muted);font-size:0.75rem;">${o.date}</td>
      <td>
        ${(o.status==="confirmed"||o.status==="pending") ? `
          <div style="display:flex;gap:0.35rem;">
            <button class="noc-accept-btn" style="padding:0.3rem 0.65rem;font-size:0.72rem;"
              onclick="acceptOrder('${o.orderId}')">✅ Accept</button>
            <button class="noc-reject-btn" style="padding:0.3rem 0.65rem;font-size:0.72rem;"
              onclick="showRejectModal('${o.orderId}')">❌ Reject</button>
          </div>` :
          `<select class="status-select" data-index="${allOrders.indexOf(o)}" onchange="updateStatus(this)">
            <option value="confirmed"  ${o.status==="confirmed" ?"selected":""}>confirmed</option>
            <option value="preparing"  ${o.status==="preparing" ?"selected":""}>preparing</option>
            <option value="ready"      ${o.status==="ready"     ?"selected":""}>ready</option>
            <option value="delivered"  ${o.status==="delivered" ?"selected":""}>delivered</option>
            <option value="cancelled"  ${o.status==="cancelled" ?"selected":""}>cancelled</option>
          </select>`
        }
      </td>
    </tr>`).join("");
}

function updateStatus(select) {
  const idx = parseInt(select.dataset.index);
  changeOrderStatus(allOrders[idx].orderId, select.value).then(() => {
    renderAllOrders($("orders-search").value.toLowerCase(), $("status-filter").value);
    renderOverview();
  });
}

$("orders-search").addEventListener("input", e =>
  renderAllOrders(e.target.value.toLowerCase(), $("status-filter").value));
$("status-filter").addEventListener("change", e =>
  renderAllOrders($("orders-search").value.toLowerCase(), e.target.value));

// ── CUSTOMERS ─────────────────────────────────────────────
function renderCustomers(filter = "") {
  const tbody = $("customers-body");
  let custs = allCustomers;
  if (filter) custs = custs.filter(c =>
    (c.fname + " " + c.lname).toLowerCase().includes(filter) || c.phone.includes(filter));
  if (!custs.length) {
    tbody.innerHTML = `<tr class="no-data-row"><td colspan="6">No registered customers yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = custs.map(c => `
    <tr>
      <td><strong>${c.fname} ${c.lname}</strong></td>
      <td>${c.phone}</td>
      <td style="color:var(--muted);">${c.email||"—"}</td>
      <td style="color:var(--muted);font-size:0.78rem;">${c.address||"—"}</td>
      <td><span class="loyalty-pts">⭐ ${c.points||0} pts</span></td>
      <td style="color:var(--muted);font-size:0.78rem;">${c.joined?new Date(c.joined).toLocaleDateString():"—"}</td>
    </tr>`).join("");
}
$("customers-search").addEventListener("input", e => renderCustomers(e.target.value.toLowerCase()));

// ── MENU MANAGER ──────────────────────────────────────────
function renderMenuMgr() {
  $("menu-mgr-body").innerHTML = MENU_ITEMS.map(m => `
    <tr>
      <td style="font-size:1.5rem;">${m.icon}</td>
      <td><strong>${m.name}</strong></td>
      <td style="text-transform:capitalize;">${m.cat}</td>
      <td><strong style="color:var(--orange);">${m.price} ETB</strong></td>
      <td><span class="status-pill ${m.speed==="instant"?"status-delivered":m.speed==="fast"?"status-ready":"status-preparing"}">${m.speed}</span></td>
      <td>${m.popular?'<span class="loyalty-pts">Hot</span>':'<span style="color:var(--muted);">—</span>'}</td>
    </tr>`).join("");
}

// ── REVENUE ───────────────────────────────────────────────
function renderRevenue() {
  const total = allOrders.reduce((s,o) => s+(o.total||0), 0);
  const tele  = allOrders.filter(o => o.provider==="Telebirr").reduce((s,o) => s+(o.total||0), 0);
  const cbe   = allOrders.filter(o => o.provider==="CBE Birr").reduce((s,o) => s+(o.total||0), 0);
  const avg   = allOrders.length ? total/allOrders.length : 0;

  $("rev-total").textContent = total.toFixed(0)+" ETB";
  $("rev-tele").textContent  = tele.toFixed(0)+" ETB";
  $("rev-cbe").textContent   = cbe.toFixed(0)+" ETB";
  $("rev-avg").textContent   = avg.toFixed(0)+" ETB";

  const tbody = $("revenue-body");
  if (!allOrders.length) {
    tbody.innerHTML = `<tr class="no-data-row"><td colspan="6">No revenue data yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = allOrders.map(o => `
    <tr>
      <td><span class="order-id">${o.orderId}</span></td>
      <td>${o.custName}</td>
      <td>${o.provider}</td>
      <td><strong style="color:var(--green);">+${(o.total||0).toFixed(2)} ETB</strong></td>
      <td style="font-size:0.78rem;color:var(--muted);">${o.merchantAcc||"—"}</td>
      <td style="font-size:0.75rem;color:var(--muted);">${o.date}</td>
    </tr>`).join("");
}

// ── STYLES for new-order cards ─────────────────────────────
const style = document.createElement("style");
style.textContent = `
  .new-order-card {
    background: var(--card);
    border: 1.5px solid rgba(255,107,43,0.2);
    border-radius: 16px;
    margin-bottom: 1.25rem;
    overflow: hidden;
    transition: all 0.25s ease;
    animation: cardIn 0.35s ease;
  }
  .new-order-card:hover { border-color: rgba(255,107,43,0.45); box-shadow: 0 8px 30px rgba(0,0,0,0.3); }
  .noc-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 1rem 1.5rem; background: var(--card2); border-bottom: 1px solid var(--border);
  }
  .noc-id   { font-family: monospace; font-size: 1rem; font-weight: 800; color: var(--orange); margin-right: 0.75rem; }
  .noc-time { font-size: 0.75rem; color: var(--muted); }
  .noc-body { padding: 1.25rem 1.5rem; display: flex; flex-direction: column; gap: 0.85rem; }
  .noc-section { display: flex; flex-direction: column; gap: 0.2rem; }
  .noc-label { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--muted); }
  .noc-value { font-size: 0.9rem; font-weight: 500; }
  .noc-items-list { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.2rem; }
  .noc-item-chip {
    background: rgba(255,107,43,0.08); border: 1px solid rgba(255,107,43,0.18);
    color: var(--text); padding: 0.25rem 0.65rem; border-radius: 50px; font-size: 0.78rem; font-weight: 600;
  }
  .noc-actions {
    display: flex; align-items: center; gap: 0.65rem;
    padding: 1rem 1.5rem; border-top: 1px solid var(--border); background: var(--card2);
    flex-wrap: wrap;
  }
  .noc-accept-btn {
    background: linear-gradient(135deg,#10b981,#059669);
    color: #fff; border: none; padding: 0.65rem 1.5rem; border-radius: 8px;
    font-family: var(--font); font-size: 0.88rem; font-weight: 700; cursor: pointer;
    transition: all 0.2s ease; box-shadow: 0 4px 14px rgba(16,185,129,0.3);
  }
  .noc-accept-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(16,185,129,0.5); }
  .noc-reject-btn {
    background: rgba(239,68,68,0.1); color: #ef4444;
    border: 1px solid rgba(239,68,68,0.3); padding: 0.65rem 1.5rem; border-radius: 8px;
    font-family: var(--font); font-size: 0.88rem; font-weight: 700; cursor: pointer;
    transition: all 0.2s ease;
  }
  .noc-reject-btn:hover { background: rgba(239,68,68,0.18); border-color: rgba(239,68,68,0.5); }
`;
document.head.appendChild(style);

// ── INIT ──────────────────────────────────────────────────
requestNotificationPermission();
lastOrderCount = -1; // sentinel so first load doesn't trigger toast
loadData(true).then(() => { lastOrderCount = allOrders.filter(o => o.status==="confirmed"||o.status==="pending").length; });

// Real-time polling every 10 seconds
setInterval(() => loadData(false), 10000);
