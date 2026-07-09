// ============================================================
// ETHIOEATS EXPRESS v2 — customer.js (Customer Portal)
// Connects to FastAPI backend
// ============================================================

const API = window.API_BASE || "http://localhost:8000";
const $   = id => document.getElementById(id);

let currentUser = JSON.parse(localStorage.getItem("ee_user") || "null");
let myOrders = [];

// ── VIEW SWITCHING ─────────────────────────────────────────
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".view-panel").forEach(v => v.classList.add("hidden"));
    $(`view-${btn.dataset.view}`).classList.remove("hidden");
    
    const titles = { profile:"My Profile", orders:"My Order History", loyalty:"Loyalty Points" };
    $("topbar-title").textContent = titles[btn.dataset.view];
  });
});

// ── API HELPERS ────────────────────────────────────────────
async function apiGet(path) {
  const res = await fetch(`${API}${path}`);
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

// ── INIT & AUTH CHECK ──────────────────────────────────────
async function init() {
  if (!currentUser) {
    $("view-profile").classList.add("hidden");
    $("view-gate").classList.remove("hidden");
    document.querySelectorAll(".nav-btn").forEach(b => b.style.display="none");
    return;
  }

  // Populate UI
  $("dash-user-name").textContent = currentUser.fname;
  $("dash-avatar").textContent = currentUser.fname.charAt(0).toUpperCase();
  $("profile-big-avatar").textContent = currentUser.fname.charAt(0).toUpperCase();
  $("profile-full-name").textContent = `${currentUser.fname} ${currentUser.lname}`;
  $("profile-phone-display").textContent = currentUser.phone;
  $("profile-email").textContent = currentUser.email || "—";
  $("profile-address").textContent = currentUser.address || "—";
  $("profile-joined").textContent = currentUser.joined ? new Date(currentUser.joined).toLocaleDateString() : "—";

  $("edit-fname").value = currentUser.fname;
  $("edit-lname").value = currentUser.lname;
  $("edit-phone").value = currentUser.phone;
  $("edit-email").value = currentUser.email || "";
  $("edit-address").value = currentUser.address || "";

  // Load Data
  loadLoyalty();
  loadOrders();
}

$("dash-logout-btn").addEventListener("click", () => {
  localStorage.removeItem("ee_user");
  window.location.href = "/";
});

// ── EDIT PROFILE ───────────────────────────────────────────
$("edit-profile-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("edit-msg").classList.add("hidden");
  $("edit-err").classList.add("hidden");

  const body = {
    fname: $("edit-fname").value.trim(),
    lname: $("edit-lname").value.trim(),
    email: $("edit-email").value.trim(),
    address: $("edit-address").value.trim(),
  };

  try {
    await apiPut(`/api/auth/profile/${currentUser.phone}`, body);
    Object.assign(currentUser, body);
    localStorage.setItem("ee_user", JSON.stringify(currentUser));
    init();
    $("edit-msg").classList.remove("hidden");
    setTimeout(()=>$("edit-msg").classList.add("hidden"), 3000);
  } catch (err) {
    $("edit-err").classList.remove("hidden");
  }
});

// ── LOYALTY ────────────────────────────────────────────────
async function loadLoyalty() {
  let pts = 0;
  let tier = "Bronze";
  let next = 300;
  
  try {
    const data = await apiGet(`/api/users/${currentUser.phone}/loyalty`);
    pts = data.points || 0;
    tier = data.tier || "Bronze";
    next = data.nextTier || 300;
  } catch {
    // Fallback if Mongo/backend is down
    pts = currentUser.points || 0;
    tier = pts >= 2000 ? "Platinum" : pts >= 1000 ? "Gold" : pts >= 300 ? "Silver" : "Bronze";
  }

  $("loy-points").textContent = pts;
  $("loy-value").textContent = pts + " ETB";
  $("profile-loyalty-pts").textContent = `⭐ ${pts} pts`;

  if (tier === "Platinum") {
    $("loy-tier-info").innerHTML = `🌟 You are a <strong class="text-white">Platinum Member</strong>! You have reached the highest tier.`;
  } else {
    $("loy-tier-info").innerHTML = `You are a <strong class="text-white">${tier} Member</strong>. Earn <strong class="text-white">${next} more points</strong> to reach the next tier!`;
  }
}

// ── ORDERS ─────────────────────────────────────────────────
async function loadOrders() {
  try {
    myOrders = await apiGet(`/api/orders/my/${currentUser.phone}`);
  } catch {
    const local = JSON.parse(localStorage.getItem("ee_orders") || "[]");
    myOrders = local.filter(o => o.phone === currentUser.phone);
  }
  renderOrders();
}

function renderOrders() {
  const search = $("my-orders-search").value.toLowerCase();
  let orders = myOrders;
  if (search) orders = orders.filter(x => x.orderId.toLowerCase().includes(search) || (x.items||[]).join(" ").toLowerCase().includes(search));

  const tbody = $("my-orders-body");
  if (!orders.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-gray-500">No orders found.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(x => `
    <tr class="hover:bg-dark-card transition-colors">
      <td class="p-3 font-mono text-brand font-bold">${x.orderId}</td>
      <td class="p-3 text-xs text-gray-400 max-w-[200px] truncate" title="${(x.items||[]).join(", ")}">${(x.items||[]).join(", ")}</td>
      <td class="p-3 font-bold">${(x.total||0).toFixed(2)}</td>
      <td class="p-3">${x.provider}</td>
      <td class="p-3 text-gray-400">${x.orderType==="delivery"?"🛵":"🏃"}</td>
      <td class="p-3"><span class="status-pill s-${x.status}">${x.status}</span></td>
      <td class="p-3 text-xs text-gray-500">${x.date}</td>
    </tr>`).join("");
}
$("my-orders-search").addEventListener("input", renderOrders);

// ── BOOT ───────────────────────────────────────────────────
init();
