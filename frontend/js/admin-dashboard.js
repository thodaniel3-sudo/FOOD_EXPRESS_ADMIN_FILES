/* ==========================================================
   FOOD EXPRESS ADMIN DASHBOARD
   Clean replacement frontend
   Uses existing /api/admin/* backend.
   NEVER put a Supabase service-role key here.
   ========================================================== */
"use strict";

const API_BASE = "http://localhost:5000";
const TOKEN_KEY = "plidas_admin_token";
const ADMIN_KEY = "plidas_admin";

const state = {
    section: "dashboard",
    admin: null,
    dashboard: null,
    orders: [],
    customers: [],
    riders: [],
    tickets: [],
    loading: false,
    theme: localStorage.getItem("food_express_admin_theme") || "light"
};

const $ = (id) => document.getElementById(id);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function token() {
    return localStorage.getItem(TOKEN_KEY) ||
           sessionStorage.getItem(TOKEN_KEY) || "";
}

function storedAdmin() {
    try {
        const raw = localStorage.getItem(ADMIN_KEY) || sessionStorage.getItem(ADMIN_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function money(value) {
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        minimumFractionDigits: 2
    }).format(Number(value) || 0);
}

function number(value) {
    return new Intl.NumberFormat("en-NG").format(Number(value) || 0);
}

function dateTime(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-NG", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(d);
}

function dateOnly(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-NG", {
        day: "2-digit", month: "short", year: "numeric"
    }).format(d);
}

function statusText(value) {
    return String(value || "unknown").replaceAll("_", " ");
}

function statusClass(value) {
    return String(value || "unknown").toLowerCase().replaceAll(" ", "_");
}

function initials(name) {
    const parts = String(name || "Administrator").trim().split(/\s+/).filter(Boolean);
    return (parts.slice(0, 2).map(x => x[0]).join("") || "A").toUpperCase();
}

function notify(message, type = "success") {
    const el = $("notification");
    el.textContent = message;
    el.className = `notification show ${type}`;
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => el.classList.remove("show"), 3200);
}

function setLoading(value) {
    state.loading = value;
    $("globalLoading").hidden = !value;
}

async function api(path, options = {}) {
    const accessToken = token();

    if (!accessToken) {
        redirectLogin();
        throw new Error("Administrator session is missing.");
    }

    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        ...(options.headers || {})
    };

    let response;
    try {
        response = await fetch(`${API_BASE}${path}`, {
            ...options,
            headers
        });
    } catch (error) {
        setConnection(false);
        throw new Error("Cannot connect to the Food Express backend. Make sure the server is running on port 5000.");
    }

    if (response.status === 401 || response.status === 403) {
        clearAdminSession();
        redirectLogin();
        throw new Error("Your administrator session has expired.");
    }

    let data = {};
    try { data = await response.json(); } catch {}

    if (!response.ok || data.success === false) {
        throw new Error(data.message || `Request failed (${response.status}).`);
    }

    setConnection(true);
    return data;
}

function redirectLogin() {
    window.location.href = "./admin-login.html";
}

function clearAdminSession() {
    [
        "plidas_admin_token",
        "plidas_admin_refresh_token",
        "plidas_admin_expires_at",
        "plidas_admin"
    ].forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
    });
}

function setConnection(ok) {
    const dot = $("connectionDot");
    const text = $("connectionText");
    const api = $("systemApi");
    if (dot) dot.style.background = ok ? "#16a34a" : "#dc2626";
    if (text) text.textContent = ok ? "API connected" : "API unavailable";
    if (api) api.textContent = ok ? "Online" : "Unavailable";
}

function navigate(section) {
    if (!$(section + "Section")) return;

    state.section = section;
    $$(".section").forEach(s => s.classList.remove("active"));
    $(`#${section}Section`).classList.add("active");

    $$(".nav-item").forEach(item => {
        item.classList.toggle("active", item.dataset.section === section);
    });

    const titles = {
        dashboard: "Dashboard",
        orders: "Orders",
        customers: "Customers",
        riders: "Riders",
        deliveries: "Deliveries",
        payments: "Payments",
        tickets: "Meal Tickets",
        database: "System Status",
        profile: "My Profile"
    };

    $("pageTitle").textContent = titles[section] || "Dashboard";

    closeSidebar();

    if (section === "orders" && !state.orders.length) loadOrders();
    if (section === "customers" && !state.customers.length) loadCustomers();
    if (section === "riders" && !state.riders.length) loadRiders();
    if (section === "tickets" && !state.tickets.length) loadTickets();
}

function applyAdmin(admin) {
    state.admin = admin || storedAdmin() || {};
    const name = state.admin.full_name || state.admin.name || "Administrator";
    $("adminName").textContent = name;
    $("adminRole").textContent = state.admin.role || "Administrator";
    $("adminInitial").textContent = initials(name);
    $("welcomeName").textContent = name.split(" ")[0] || "Administrator";

    $("profileName").textContent = name;
    $("profileEmail").textContent = state.admin.email || "—";
    $("profileRole").textContent = state.admin.role || "admin";
    $("profileStatus").textContent = state.admin.status || "active";
    $("profileStatus").className = `status ${statusClass(state.admin.status || "active")}`;
    $("profileId").textContent = state.admin.id || "—";
    $("profileAvatar").textContent = initials(name);
}

async function verifySession() {
    const local = storedAdmin();
    if (local) applyAdmin(local);

    if (!token()) {
        redirectLogin();
        return false;
    }

    try {
        const data = await api("/api/admin/me");
        applyAdmin(data.admin);
        $("systemAuth").textContent = "Authenticated";
        return true;
    } catch {
        return false;
    }
}

async function loadDashboard() {
    const data = await api("/api/admin/dashboard");
    state.dashboard = data;

    const s = data.statistics || {};
    const o = data.orders || {};

    $("statOrders").textContent = number(o.total);
    $("statOrdersSub").textContent = `${number(o.pending)} pending`;
    $("statCustomers").textContent = number(s.customers);
    $("statCustomersSub").textContent = `${number(s.active_customers)} active`;
    $("statRiders").textContent = number(s.riders);
    $("statRidersSub").textContent = `${number(s.active_riders)} active`;
    $("statAdmins").textContent = number(s.administrators);

    const orderValue = state.orders.length
        ? state.orders.reduce((sum, x) => sum + Number(x.total_amount || 0), 0)
        : null;
    $("statValue").textContent = orderValue === null ? "—" : money(orderValue);

    $("statAttention").textContent = number((o.pending || 0) + (o.cancelled || 0));

    const statuses = [
        ["pending", "Pending"],
        ["confirmed", "Confirmed"],
        ["preparing", "Preparing"],
        ["ready", "Ready"],
        ["assigned", "Assigned"],
        ["out_for_delivery", "Out for delivery"],
        ["delivered", "Delivered"],
        ["cancelled", "Cancelled"]
    ];

    const total = Number(o.total) || 0;
    $("pipeline").innerHTML = statuses.map(([key, label]) => {
        const count = Number(o[key]) || 0;
        const pct = total ? Math.min(100, (count / total) * 100) : 0;
        return `
            <div class="pipeline-row">
                <span>${escapeHtml(label)}</span>
                <div class="pipeline-track"><div class="pipeline-fill" style="width:${pct}%"></div></div>
                <strong>${number(count)}</strong>
            </div>`;
    }).join("");

    if (data.admin) applyAdmin(data.admin);
}

async function loadCustomers() {
    const data = await api("/api/admin/customers");
    state.customers = Array.isArray(data.customers) ? data.customers : [];
    renderCustomers();
}

async function loadOrders() {
    const data = await api("/api/admin/orders");
    state.orders = Array.isArray(data.orders) ? data.orders : [];
    renderOrders();
    renderRecentOrders();
    renderDeliveries();
    renderPaymentOverview();
    $("navOrderCount").textContent = number(state.orders.length);
    await loadDashboard().catch(() => {});
}

async function loadRiders() {
    const data = await api("/api/admin/riders");
    state.riders = Array.isArray(data.riders) ? data.riders : [];
    renderRiders();
}

async function loadTickets() {
    const data = await api("/api/admin/meal-tickets");
    state.tickets = data?.data?.tickets || data.tickets || [];
    renderTickets();
}

function filteredOrders() {
    const search = $("orderSearch").value.trim().toLowerCase();
    const status = $("orderStatus").value;
    const sort = $("orderSort").value;

    let list = state.orders.filter(order => {
        const customer = order.customer || {};
        const rider = order.rider_profile || order.rider || order.assigned_rider || {};
        const hay = [
            order.order_number, order.id,
            customer.full_name, customer.email, customer.phone,
            rider.full_name, rider.email, rider.phone,
            order.delivery_address
        ].join(" ").toLowerCase();

        return (!search || hay.includes(search)) &&
               (status === "all" || String(order.status) === status);
    });

    list.sort((a,b) => {
        if (sort === "highest") return Number(b.total_amount || 0) - Number(a.total_amount || 0);
        if (sort === "lowest") return Number(a.total_amount || 0) - Number(b.total_amount || 0);
        const da = new Date(a.created_at || 0).getTime();
        const db = new Date(b.created_at || 0).getTime();
        return sort === "oldest" ? da - db : db - da;
    });

    return list;
}

function renderOrders() {
    const list = filteredOrders();
    $("orderMeta").textContent = `${number(list.length)} order${list.length === 1 ? "" : "s"}`;
    $("orderFilterMeta").textContent = list.length !== state.orders.length ? `Showing ${number(list.length)} of ${number(state.orders.length)}` : "";

    const body = $("ordersBody");
    const empty = $("ordersEmpty");
    empty.classList.toggle("visible", !list.length);
    body.innerHTML = list.map(order => {
        const customer = order.customer || {};
        const rider = order.rider_profile || order.rider || order.assigned_rider || {};
        const items = order.items || order.fe_order_items || order.order_items || [];
        const itemCount = items.reduce((n, x) => n + Number(x.quantity || 1), 0);

        return `
        <tr>
            <td><span class="order-link" data-order-id="${escapeHtml(order.id)}">${escapeHtml(order.order_number || order.id)}</span></td>
            <td><div class="person-cell"><strong>${escapeHtml(customer.full_name || "Unknown customer")}</strong><span>${escapeHtml(customer.phone || customer.email || "—")}</span></div></td>
            <td>${number(itemCount)} item${itemCount === 1 ? "" : "s"}</td>
            <td><strong>${money(order.total_amount)}</strong></td>
            <td><span class="status ${statusClass(order.status)}">${escapeHtml(statusText(order.status))}</span></td>
            <td>${escapeHtml(rider.full_name || rider.name || "Not assigned")}</td>
            <td>${dateOnly(order.created_at)}</td>
            <td><button class="action-btn" data-order-id="${escapeHtml(order.id)}" title="View order"><i class="fa-solid fa-eye"></i></button></td>
        </tr>`;
    }).join("");
}

function renderRecentOrders() {
    const list = state.orders.slice().sort((a,b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6);
    $("recentOrders").innerHTML = list.length ? list.map(order => {
        const customer = order.customer || {};
        return `<div class="recent-row" data-order-id="${escapeHtml(order.id)}">
            <div class="recent-main"><strong>${escapeHtml(order.order_number || order.id)}</strong><span>${escapeHtml(customer.full_name || "Customer")} · ${dateTime(order.created_at)}</span></div>
            <span class="status ${statusClass(order.status)}">${escapeHtml(statusText(order.status))}</span>
        </div>`;
    }).join("") : `<div class="empty-state visible"><p>No orders loaded.</p></div>`;
}

function filteredCustomers() {
    const search = $("customerSearch").value.trim().toLowerCase();
    const status = $("customerStatus").value;
    return state.customers.filter(c => {
        const hay = [c.full_name, c.email, c.phone, c.address].join(" ").toLowerCase();
        return (!search || hay.includes(search)) &&
               (status === "all" || String(c.status || "").toLowerCase() === status);
    });
}

function renderCustomers() {
    const list = filteredCustomers();
    $("customerMeta").textContent = `${number(list.length)} customer${list.length === 1 ? "" : "s"}`;
    $("customersEmpty").classList.toggle("visible", !list.length);

    $("customersBody").innerHTML = list.map(c => `
        <tr>
            <td><div class="person-cell"><strong>${escapeHtml(c.full_name || "Unknown")}</strong><span>${escapeHtml(c.email || "No email")}</span></div></td>
            <td>${escapeHtml(c.phone || "—")}</td>
            <td>${escapeHtml(c.address || "—")}</td>
            <td><span class="status ${statusClass(c.status)}">${escapeHtml(statusText(c.status))}</span></td>
            <td>${dateOnly(c.created_at)}</td>
            <td><button class="action-btn person-view" data-person-type="customer" data-person-id="${escapeHtml(c.id)}"><i class="fa-solid fa-eye"></i></button></td>
        </tr>`).join("");
}

function filteredRiders() {
    const search = $("riderSearch").value.trim().toLowerCase();
    const status = $("riderStatus").value;
    return state.riders.filter(r => {
        const hay = [r.full_name, r.email, r.phone, r.rider_code, r.vehicle_type, r.vehicle_reference].join(" ").toLowerCase();
        const riderStatus = r.rider_status || r.status || "unknown";
        return (!search || hay.includes(search)) &&
               (status === "all" || String(riderStatus).toLowerCase() === status);
    });
}

function renderRiders() {
    const list = filteredRiders();
    $("riderMeta").textContent = `${number(list.length)} rider${list.length === 1 ? "" : "s"}`;
    $("ridersEmpty").classList.toggle("visible", !list.length);

    $("ridersBody").innerHTML = list.map(r => {
        const rs = r.rider_status || r.status || "unknown";
        return `
        <tr>
            <td><div class="person-cell"><strong>${escapeHtml(r.full_name || "Unknown rider")}</strong><span>${escapeHtml(r.email || "No email")}</span></div></td>
            <td class="mono">${escapeHtml(r.rider_code || "—")}</td>
            <td>${escapeHtml(r.phone || "—")}</td>
            <td>${escapeHtml([r.vehicle_type, r.vehicle_reference].filter(Boolean).join(" · ") || "—")}</td>
            <td><span class="status ${statusClass(rs)}">${escapeHtml(statusText(rs))}</span></td>
            <td>${dateOnly(r.joined_at || r.created_at)}</td>
            <td><button class="action-btn person-view" data-person-type="rider" data-person-id="${escapeHtml(r.id)}"><i class="fa-solid fa-eye"></i></button></td>
        </tr>`;
    }).join("");
}

function deliveryAssignment(order) {
    return order.rider_assignment || order.assignment || order.fe_rider_assignments || order.riderAssignment || null;
}

function renderDeliveries() {
    const deliveryStatuses = new Set(["assigned", "out_for_delivery", "delivered"]);
    const list = state.orders.filter(o => deliveryStatuses.has(String(o.status)));

    const waiting = state.orders.filter(o => ["pending","confirmed"].includes(String(o.status))).length;
    const preparing = state.orders.filter(o => ["preparing","ready"].includes(String(o.status))).length;
    const assigned = state.orders.filter(o => String(o.status) === "assigned").length;
    const transit = state.orders.filter(o => String(o.status) === "out_for_delivery").length;

    $("deliveryWaiting").textContent = number(waiting);
    $("deliveryPreparing").textContent = number(preparing);
    $("deliveryAssigned").textContent = number(assigned);
    $("deliveryTransit").textContent = number(transit);
    $("deliveryMeta").textContent = `${number(list.length)} active/completed delivery order${list.length === 1 ? "" : "s"}`;
    $("deliveriesEmpty").classList.toggle("visible", !list.length);

    $("deliveriesBody").innerHTML = list.map(o => {
        const c = o.customer || {};
        const rider = o.rider_profile || o.rider || o.assigned_rider || {};
        const assignment = deliveryAssignment(o);
        return `<tr>
            <td><span class="order-link" data-order-id="${escapeHtml(o.id)}">${escapeHtml(o.order_number || o.id)}</span></td>
            <td>${escapeHtml(c.full_name || "Unknown")}</td>
            <td>${escapeHtml(rider.full_name || rider.name || "Not assigned")}</td>
            <td>${escapeHtml(o.delivery_address || c.address || "—")}</td>
            <td><span class="status ${statusClass(o.status)}">${escapeHtml(statusText(o.status))}</span></td>
            <td>${escapeHtml(assignment?.status || "—")}</td>
            <td>${dateOnly(o.created_at)}</td>
            <td><button class="action-btn" data-order-id="${escapeHtml(o.id)}"><i class="fa-solid fa-eye"></i></button></td>
        </tr>`;
    }).join("");
}

function renderPaymentOverview() {
    const total = state.orders.reduce((sum,o) => sum + Number(o.total_amount || 0), 0);
    const delivered = state.orders.filter(o => o.status === "delivered").reduce((sum,o) => sum + Number(o.total_amount || 0), 0);
    const pending = state.orders.filter(o => o.status === "pending").reduce((sum,o) => sum + Number(o.total_amount || 0), 0);
    $("paymentOrderValue").textContent = money(total);
    $("paymentDeliveredValue").textContent = money(delivered);
    $("paymentPendingValue").textContent = money(pending);
    $("statValue").textContent = money(total);
}

function filteredTickets() {
    const search = $("ticketSearch").value.trim().toLowerCase();
    const status = $("ticketStatus").value;
    return state.tickets.filter(t => {
        const hay = [t.ticket_number, t.id, t.order_id, t.customer_id].join(" ").toLowerCase();
        return (!search || hay.includes(search)) &&
               (status === "all" || String(t.status || "").toLowerCase() === status);
    });
}

function renderTickets() {
    const list = filteredTickets();
    $("ticketMeta").textContent = `${number(list.length)} ticket${list.length === 1 ? "" : "s"}`;
    $("ticketsEmpty").classList.toggle("visible", !list.length);

    $("ticketsBody").innerHTML = list.map(t => `
        <tr>
            <td><strong>${escapeHtml(t.ticket_number || t.id)}</strong></td>
            <td class="mono">${escapeHtml(t.order_id || "—")}</td>
            <td class="mono">${escapeHtml(t.customer_id || "—")}</td>
            <td><span class="status ${statusClass(t.status)}">${escapeHtml(statusText(t.status))}</span></td>
            <td>${dateTime(t.created_at)}</td>
            <td>${dateTime(t.scanned_at)}</td>
            <td>${dateTime(t.delivered_at)}</td>
        </tr>`).join("");
}

function openOrder(id) {
    const order = state.orders.find(x => String(x.id) === String(id));
    if (!order) return notify("Order details are not available.", "error");

    const c = order.customer || {};
    const r = order.rider_profile || order.rider || order.assigned_rider || {};
    const items = order.items || order.fe_order_items || order.order_items || [];

    $("modalOrderNumber").textContent = order.order_number || `Order ${order.id}`;
    $("modalOrderDate").textContent = dateTime(order.created_at);
    $("modalOrderStatus").textContent = statusText(order.status);
    $("modalOrderStatus").className = `status ${statusClass(order.status)}`;

    $("modalCustomer").innerHTML = `<strong>${escapeHtml(c.full_name || "Unknown customer")}</strong><br>${escapeHtml(c.email || "—")}<br>${escapeHtml(c.phone || "—")}`;
    $("modalRider").innerHTML = r.full_name ? `<strong>${escapeHtml(r.full_name)}</strong><br>${escapeHtml(r.phone || r.email || "—")}` : "Not assigned";
    $("modalAddress").textContent = order.delivery_address || c.address || "—";
    $("modalAmount").textContent = money(order.total_amount);

    $("modalItems").innerHTML = items.length ? items.map(i => `
        <div class="item-row"><span>${escapeHtml(i.product_name || i.name || "Meal")} × ${number(i.quantity || 1)}</span><strong>${money(i.line_total ?? i.total ?? ((Number(i.unit_price)||0) * (Number(i.quantity)||1)))}</strong></div>
    `).join("") : `<span class="muted">No order items were returned.</span>`;

    const flow = ["pending","confirmed","preparing","ready","assigned","out_for_delivery","delivered"];
    const current = flow.indexOf(String(order.status || "").toLowerCase());
    $("modalTimeline").innerHTML = flow.map((step,i) => `
        <div class="timeline-step ${i < current ? "done" : ""} ${i === current ? "current" : ""}">
            ${i < current ? "✓ " : i === current ? "● " : "○ "}${escapeHtml(statusText(step))}
        </div>`).join("");

    openModal("orderModal");
}

function openPerson(type, id) {
    const list = type === "customer" ? state.customers : state.riders;
    const person = list.find(x => String(x.id) === String(id));
    if (!person) return;

    const riderStatus = person.rider_status || person.status;
    const isRider = type === "rider";
    $("personModalContent").innerHTML = `
        <span class="eyebrow">${isRider ? "DELIVERY RIDER" : "CUSTOMER PROFILE"}</span>
        <h2>${escapeHtml(person.full_name || "Unknown")}</h2>
        <p class="muted">${escapeHtml(person.email || "No email")}</p>
        <div class="profile-grid" style="margin-top:18px">
            <div><span>Phone</span><strong>${escapeHtml(person.phone || "—")}</strong></div>
            <div><span>Status</span><strong>${escapeHtml(statusText(riderStatus || "unknown"))}</strong></div>
            <div><span>Address</span><strong>${escapeHtml(person.address || "—")}</strong></div>
            <div><span>${isRider ? "Rider Code" : "Registered"}</span><strong>${escapeHtml(isRider ? (person.rider_code || "—") : dateTime(person.created_at))}</strong></div>
            ${isRider ? `
            <div><span>Vehicle</span><strong>${escapeHtml([person.vehicle_type,person.vehicle_reference].filter(Boolean).join(" · ") || "—")}</strong></div>
            <div><span>Joined</span><strong>${escapeHtml(dateTime(person.joined_at || person.created_at))}</strong></div>` : ""}
        </div>`;
    openModal("personModal");
}

function openModal(id) {
    const el = $(id);
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
}

function closeModal(id) {
    const el = $(id);
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
}

function csvEscape(value) {
    const s = String(value ?? "");
    return `"${s.replaceAll('"', '""')}"`;
}

function downloadCSV(filename, rows) {
    if (!rows.length) return notify("There is no data to export.", "error");
    const headers = Object.keys(rows[0]);
    const csv = [
        headers.map(csvEscape).join(","),
        ...rows.map(row => headers.map(h => csvEscape(row[h])).join(","))
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {type: "text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify(`${number(rows.length)} records exported.`);
}

function exportOrders() {
    const rows = filteredOrders().map(o => {
        const c = o.customer || {};
        const r = o.rider_profile || o.rider || o.assigned_rider || {};
        return {
            order_number: o.order_number || o.id,
            customer: c.full_name || "",
            email: c.email || "",
            phone: c.phone || "",
            status: o.status || "",
            amount: Number(o.total_amount || 0).toFixed(2),
            rider: r.full_name || "",
            address: o.delivery_address || "",
            created_at: o.created_at || ""
        };
    });
    downloadCSV("food-express-orders.csv", rows);
}

function exportCustomers() {
    downloadCSV("food-express-customers.csv", filteredCustomers().map(c => ({
        full_name: c.full_name || "",
        email: c.email || "",
        phone: c.phone || "",
        address: c.address || "",
        status: c.status || "",
        created_at: c.created_at || ""
    })));
}

function exportRiders() {
    downloadCSV("food-express-riders.csv", filteredRiders().map(r => ({
        full_name: r.full_name || "",
        email: r.email || "",
        phone: r.phone || "",
        rider_code: r.rider_code || "",
        vehicle_type: r.vehicle_type || "",
        vehicle_reference: r.vehicle_reference || "",
        status: r.rider_status || r.status || "",
        joined_at: r.joined_at || r.created_at || ""
    })));
}

async function refreshAll() {
    setLoading(true);
    try {
        await Promise.all([
            loadDashboard(),
            loadCustomers(),
            loadOrders(),
            loadRiders(),
            loadTickets()
        ]);
        renderAll();
        notify("Dashboard refreshed successfully.");
    } catch (error) {
        notify(error.message, "error");
        console.error("[ADMIN DASHBOARD]", error);
    } finally {
        setLoading(false);
    }
}

async function healthCheck() {
    try {
        await api("/api/admin/me");
        $("systemAuth").textContent = "Authenticated";
        $("systemDb").textContent = "Reachable through backend";
        setConnection(true);
        notify("Administrator API connection is healthy.");
    } catch (error) {
        $("systemAuth").textContent = "Failed";
        setConnection(false);
        notify(error.message, "error");
    }
}

async function logout() {
    try {
        if (token()) {
            await fetch(`${API_BASE}/api/admin/logout`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token()}` }
            }).catch(() => {});
        }
    } finally {
        clearAdminSession();
        redirectLogin();
    }
}

function renderAll() {
    renderOrders();
    renderCustomers();
    renderRiders();
    renderDeliveries();
    renderTickets();
    renderRecentOrders();
    renderPaymentOverview();
}

function setupEvents() {
    $$(".nav-item").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.section)));

    $$("[data-section-link]").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.sectionLink)));
    $$("[data-action='refresh']").forEach(btn => btn.addEventListener("click", refreshAll));

    $("refreshButton").addEventListener("click", refreshAll);
    $("logoutButton").addEventListener("click", logout);
    $("themeButton").addEventListener("click", toggleTheme);
    $("menuButton").addEventListener("click", () => $("sidebar").classList.add("open"));
    $("sidebarOverlay").addEventListener("click", closeSidebar);

    $$("[data-close-modal]").forEach(btn => btn.addEventListener("click", () => closeModal(btn.dataset.closeModal)));
    $$(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m) closeModal(m.id); }));

    $("orderSearch").addEventListener("input", renderOrders);
    $("orderStatus").addEventListener("change", renderOrders);
    $("orderSort").addEventListener("change", renderOrders);

    $("customerSearch").addEventListener("input", renderCustomers);
    $("customerStatus").addEventListener("change", renderCustomers);

    $("riderSearch").addEventListener("input", renderRiders);
    $("riderStatus").addEventListener("change", renderRiders);

    $("ticketSearch").addEventListener("input", renderTickets);
    $("ticketStatus").addEventListener("change", renderTickets);

    document.addEventListener("click", e => {
        const order = e.target.closest("[data-order-id]");
        if (order) openOrder(order.dataset.orderId);

        const person = e.target.closest(".person-view");
        if (person) openPerson(person.dataset.personType, person.dataset.personId);

        const action = e.target.closest("[data-action]");
        if (!action) return;
        if (action.dataset.action === "export-orders") exportOrders();
        if (action.dataset.action === "export-customers") exportCustomers();
        if (action.dataset.action === "export-riders") exportRiders();
        if (action.dataset.action === "health") healthCheck();
    });

    document.addEventListener("keydown", e => {
        if (e.key === "Escape") {
            $$(".modal.open").forEach(m => closeModal(m.id));
            closeSidebar();
        }
    });
}

function closeSidebar() {
    $("sidebar").classList.remove("open");
    $("sidebarOverlay").classList.remove("open");
}

function toggleTheme() {
    state.theme = state.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = state.theme;
    localStorage.setItem("food_express_admin_theme", state.theme);
    $("themeButton").innerHTML = state.theme === "dark"
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
}

async function init() {
    document.documentElement.dataset.theme = state.theme;
    if (state.theme === "dark") $("themeButton").innerHTML = '<i class="fa-solid fa-sun"></i>';

    if (!(await verifySession())) return;

    setupEvents();

    try {
        setLoading(true);
        await Promise.all([
            loadDashboard(),
            loadOrders(),
            loadCustomers(),
            loadRiders(),
            loadTickets()
        ]);
        renderAll();
        setConnection(true);
    } catch (error) {
        console.error("[ADMIN DASHBOARD] Initialization failed:", error);
        notify(error.message, "error");
    } finally {
        setLoading(false);
    }
}

document.addEventListener("DOMContentLoaded", init);
