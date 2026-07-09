// ============================================================
// ETHIOEATS EXPRESS v2 — client.js (Admin Dashboard)
// Connects to FastAPI backend
// ============================================================

const API = window.API_BASE || "http://localhost:8000";
const $   = id => document.getElementById(id);

let allOrders    = [];
let allCustomers = [];
let lastOrderCount = -1;

// ── CLOCK ──────────────────────────────────────────────────
function updateClock() {
  $("current-time").textContent = new Date().toLocaleString("en-ET", {
    timeZone:"Africa/Addis_Ababa", hour12:true,
    weekday:"short", hour:"2-digit", minute:"2-digit"
  });
}
updateClock(); setInterval(updateClock, 30000);

// ── TOASTS ─────────────────────────────────────────────────
function showToast(msg, type = "info") {
  const container = $("toast-container");
  const t = document.createElement("div");
  const colors = { info:"border-blue-500", success:"border-green-500", error:"border-red-500", new:"border-brand" };
  const icons  = { info:"ℹ️", success:"✅", error:"❌", new:"🔔" };
  t.className = `flex items-center gap-3 bg-dark-card2 border ${colors[type]||colors.info} p-3 rounded-xl shadow-xl transform translate-x-full transition-transform duration-300 max-w-sm`;
  t.innerHTML = `<span class="text-xl">${icons[type]||"ℹ️"}</span><span class="text-sm font-semibold">${msg}</span>`;
  container.appendChild(t);
  setTimeout(() => t.classList.remove("translate-x-full"), 10);
  setTimeout(() => {
    t.classList.add("translate-x-full");
    setTimeout(() => t.remove(), 300);
  }, 4000);
}

// ── VIEW SWITCHING ─────────────────────────────────────────
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".view-panel").forEach(v => v.classList.add("hidden"));
    $(`view-${btn.dataset.view}`).classList.remove("hidden");
    
    const titles = { overview:"Dashboard Overview", "new-orders":"🔔 Action Required", orders:"All Orders", customers:"Customers", revenue:"Revenue" };
    $("topbar-title").textContent = titles[btn.dataset.view];
    
    if (btn.dataset.view === "orders") renderOrders();
    if (btn.dataset.view === "customers") renderCustomers();
  });
});

// ── API HELPERS ────────────────────────────────────────────
async function apiGet(path) {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error();
  return await res.json();
}
async function apiPost(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : null
  });
  if (!res.ok) throw new Error();
  return await res.json();
}
async function apiPut(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error();
  return await res.json();
}

// ── LOAD DATA ──────────────────────────────────────────────
async function loadData() {
  try {
    allOrders = await apiGet("/api/orders");
  } catch {
    allOrders = JSON.parse(localStorage.getItem("ee_orders") || "[]");
  }

  try {
    allCustomers = await apiGet("/api/users");
  } catch {
    allCustomers = [];
  }

  // Pending
  const pending = allOrders.filter(o => o.status === "confirmed" || o.status === "pending");
  const badge = $("new-orders-badge");
  badge.textContent = pending.length;
  badge.classList.toggle("hidden", pending.length === 0);

  if (lastOrderCount !== -1 && pending.length > lastOrderCount) {
    showToast(`${pending.length - lastOrderCount} new order(s)!`, "new");
  }
  lastOrderCount = pending.length;

  renderOverview();
  renderNewOrders(pending);
  if (!$("view-orders").classList.contains("hidden")) renderOrders();
  if (!$("view-revenue").classList.contains("hidden")) renderRevenue();
}

// ── OVERVIEW ───────────────────────────────────────────────
function renderOverview() {
  const total   = allOrders.length;
  const revenue = allOrders.reduce((s,o) => s+(o.total||0), 0);
  const pending = allOrders.filter(o => o.status==="confirmed"||o.status==="pending").length;

  $("s-orders").textContent    = total;
  $("s-revenue").textContent   = revenue.toFixed(0);
  $("s-customers").textContent = allCustomers.length;
  $("s-pending").textContent   = pending;

  const tbody = $("recent-orders-body");
  const recent = allOrders.slice(0, 7);
  if (!recent.length) tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-gray-500">No orders yet.</td></tr>`;
  else tbody.innerHTML = recent.map(o => `
    <tr class="hover:bg-dark-card transition-colors">
      <td class="p-3 font-mono text-brand">${o.orderId}</td>
      <td class="p-3">${o.custName}</td>
      <td class="p-3 font-bold">${(o.total||0).toFixed(2)}</td>
      <td class="p-3 text-gray-400">${o.orderType==="delivery"?"🛵":"🏃"}</td>
      <td class="p-3"><span class="status-pill s-${o.status}">${o.status}</span></td>
    </tr>`).join("");
}

// ── NEW ORDERS ─────────────────────────────────────────────
function renderNewOrders(pending) {
  const container = $("new-orders-list");
  if (!pending.length) {
    container.innerHTML = `<div class="text-center py-12 text-gray-500 text-sm">✅ All caught up! No pending orders.</div>`;
    return;
  }
  container.innerHTML = pending.map(o => `
    <div class="card p-5 border-brand/20 bg-dark-card2 relative">
      <div class="flex justify-between items-start mb-4">
        <div>
          <div class="font-mono text-brand font-bold text-lg">${o.orderId}</div>
          <div class="text-xs text-gray-500">${o.date}</div>
        </div>
        <div class="text-right">
          <div class="font-black text-green-400 text-lg">${(o.total||0).toFixed(2)} ETB</div>
          <div class="text-xs text-gray-400">via ${o.provider}</div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4 text-sm mb-4">
        <div><span class="text-xs text-gray-500 uppercase font-bold block">Customer</span>${o.custName} <br/><span class="text-gray-400">${o.phone||"—"}</span></div>
        <div><span class="text-xs text-gray-500 uppercase font-bold block">Type</span>${o.orderType==="delivery"?"🛵 Delivery to: "+(o.address||"—"):"🏃 Takeaway"}</div>
      </div>
      <div class="mb-4">
        <span class="text-xs text-gray-500 uppercase font-bold block mb-1">Items</span>
        <div class="flex flex-wrap gap-2">
          ${(o.statuses||o.items||[]).map(i => `<span class="bg-dark-DEFAULT border border-dark-border px-2 py-1 rounded text-xs">${i}</span>`).join("")}
        </div>
      </div>
      <div class="flex gap-2 border-t border-dark-border pt-4">
        <button onclick="acceptOrder('${o.orderId}')" class="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-2 rounded-lg text-sm transition-colors">✅ Accept</button>
        <button onclick="openRejectModal('${o.orderId}')" class="flex-1 bg-red-600/10 hover:bg-red-600/20 text-red-500 border border-red-500/20 font-bold py-2 rounded-lg text-sm transition-colors">❌ Reject</button>
      </div>
    </div>`).join("");
}

async function acceptOrder(id) {
  try { await apiPost(`/api/orders/accept/${id}`); } catch { updateLocalStatus(id, "preparing"); }
  showToast(`Order ${id} accepted!`, "success");
  loadData();
}

// ── REJECT MODAL ───────────────────────────────────────────
let currentRejectId = null;
function openRejectModal(id) {
  currentRejectId = id;
  $("reject-order-id").textContent = id;
  const m = $("reject-modal");
  const c = $("reject-modal-card");
  m.classList.remove("hidden");
  setTimeout(() => { c.classList.remove("scale-95","opacity-0"); }, 10);
}
function closeRejectModal() {
  const m = $("reject-modal");
  const c = $("reject-modal-card");
  c.classList.add("scale-95","opacity-0");
  setTimeout(() => { m.classList.add("hidden"); }, 200);
}
$("confirm-reject-btn").addEventListener("click", async () => {
  const selected = document.querySelector('input[name="reason"]:checked');
  let reason = selected ? selected.value : "Order rejected.";
  if (reason === "custom") reason = $("custom-reason-inp").value.trim() || "Order rejected.";
  
  try { await apiPost(`/api/orders/reject/${currentRejectId}?reason=${encodeURIComponent(reason)}`); } 
  catch { updateLocalStatus(currentRejectId, "cancelled"); }
  
  showToast(`Order ${currentRejectId} rejected.`, "error");
  closeRejectModal();
  loadData();
});

// ── ALL ORDERS ─────────────────────────────────────────────
function renderOrders() {
  const search = $("orders-search").value.toLowerCase();
  const filter = $("status-filter").value;
  let o = allOrders;
  if (filter !== "all") o = o.filter(x => x.status === filter);
  if (search) o = o.filter(x => x.orderId.toLowerCase().includes(search) || x.custName.toLowerCase().includes(search));
  
  const tbody = $("all-orders-body");
  if (!o.length) { tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-gray-500">No orders found.</td></tr>`; return; }
  
  tbody.innerHTML = o.map(x => `
    <tr class="hover:bg-dark-card transition-colors">
      <td class="p-3 font-mono text-brand">${x.orderId}</td>
      <td class="p-3">${x.custName}<br/><span class="text-xs text-gray-500">${x.phone||"—"}</span></td>
      <td class="p-3 text-xs text-gray-400 max-w-[200px] truncate" title="${(x.items||[]).join(", ")}">${(x.items||[]).join(", ")}</td>
      <td class="p-3 font-bold">${(x.total||0).toFixed(2)}</td>
      <td class="p-3">
        <select class="input py-1 text-xs status-select" onchange="changeStatus('${x.orderId}', this.value)">
          <option value="confirmed" ${x.status==="confirmed"?"selected":""}>confirmed</option>
          <option value="preparing" ${x.status==="preparing"?"selected":""}>preparing</option>
          <option value="ready"     ${x.status==="ready"?"selected":""}>ready</option>
          <option value="delivered" ${x.status==="delivered"?"selected":""}>delivered</option>
          <option value="cancelled" ${x.status==="cancelled"?"selected":""}>cancelled</option>
        </select>
      </td>
      <td class="p-3 text-xs text-gray-500">${x.date}</td>
      <td class="p-3 text-right">
        ${(x.status==="confirmed"||x.status==="pending") ? 
          `<button onclick="acceptOrder('${x.orderId}')" class="text-green-400 hover:text-green-300 mr-2 text-xs font-bold">✓ Accept</button>` : ""}
      </td>
    </tr>`).join("");
}
$("orders-search").addEventListener("input", renderOrders);
$("status-filter").addEventListener("change", renderOrders);

async function changeStatus(id, status) {
  try { await apiPut("/api/orders/status", { orderId: id, status }); } 
  catch { updateLocalStatus(id, status); }
  showToast(`Order ${id} status changed to ${status}`);
  loadData();
}

function updateLocalStatus(id, status) {
  const o = allOrders.find(x => x.orderId === id);
  if (o) o.status = status;
  localStorage.setItem("ee_orders", JSON.stringify(allOrders));
}

// ── CUSTOMERS ──────────────────────────────────────────────
function renderCustomers() {
  const search = $("customers-search").value.toLowerCase();
  let c = allCustomers;
  if (search) c = c.filter(x => (x.fname+" "+x.lname).toLowerCase().includes(search) || (x.phone||"").includes(search));
  
  const tbody = $("customers-body");
  if (!c.length) { tbody.innerHTML = `<tr><td colspan="4" class="p-6 text-center text-gray-500">No customers found. Database connection required.</td></tr>`; return; }
  
  tbody.innerHTML = c.map(x => `
    <tr class="hover:bg-dark-card transition-colors">
      <td class="p-3 font-bold">${x.fname} ${x.lname}</td>
      <td class="p-3 font-mono text-gray-400">${x.phone}</td>
      <td class="p-3 text-brand font-bold">⭐ ${x.points||0}</td>
      <td class="p-3 text-gray-500 text-xs">${x.joined ? new Date(x.joined).toLocaleDateString() : "—"}</td>
    </tr>`).join("");
}
$("customers-search").addEventListener("input", renderCustomers);

// ── REVENUE ────────────────────────────────────────────────
function renderRevenue() {
  const total = allOrders.reduce((s,o) => s+(o.total||0), 0);
  const tele  = allOrders.filter(o => o.provider==="Telebirr").reduce((s,o) => s+(o.total||0), 0);
  const cbe   = allOrders.filter(o => o.provider==="CBE Birr").reduce((s,o) => s+(o.total||0), 0);
  
  $("rev-total").textContent = total.toFixed(0);
  $("rev-tele").textContent  = tele.toFixed(0);
  $("rev-cbe").textContent   = cbe.toFixed(0);
}

// ── INIT ───────────────────────────────────────────────────
loadData();
setInterval(loadData, 10000);
