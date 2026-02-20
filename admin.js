const ORDER_STORAGE_KEY = "restaurantOrders";
const PRODUCT_CATALOG = [
  { id: "berger", name: "Crispy Veg Burger", price: 220 },
  { id: "berger1", name: "Classic Burger Bites", price: 240 },
  { id: "noodles", name: "Hakka Noodles", price: 320 },
  { id: "noodles1", name: "Spicy Noodles Bowl", price: 340 },
  { id: "pizza", name: "Cheese Burst Pizza", price: 390 },
  { id: "icreame", name: "Vanilla Ice Cream", price: 160 },
  { id: "icrease2", name: "Chocolate Ice Cream", price: 180 },
  { id: "colddrink", name: "Cold Drink Combo", price: 120 },
  { id: "cooldrink", name: "Cool Drink", price: 110 },
];

const viewTitle = document.getElementById("admin-view-title");
const viewContent = document.getElementById("admin-view-content");
const navButtons = document.querySelectorAll(".admin-nav-btn");
const modifyOrderModal = document.getElementById("modify-order-modal");
const modifyOrderIdEl = document.getElementById("modify-order-id");
const modifyItemSelect = document.getElementById("modify-item-select");
const modifyItemQty = document.getElementById("modify-item-qty");
const modifyAddBtn = document.getElementById("modify-add-btn");
const modifyItemsList = document.getElementById("modify-items-list");
const modifyOrderTotal = document.getElementById("modify-order-total");
const closeModifyModalBtn = document.getElementById("close-modify-modal-btn");
let currentView = "notifications";
let editingOrderId = null;

function formatInr(amount) {
  return `INR ${amount}`;
}

function formatDate(isoDate) {
  const date = new Date(isoDate);
  return date.toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getOrders() {
  return JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) || "[]");
}

function saveOrders(orders) {
  localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders));
}

function calculateOrderTotal(order) {
  const total = (order.items || []).reduce((sum, item) => sum + (item.price || 0) * (item.qty || 0), 0);
  order.total = total;
  return total;
}

function getOrderById(orderId) {
  const orders = getOrders();
  return orders.find((order) => order.id === orderId) || null;
}

function closeModifyModal() {
  if (!modifyOrderModal) return;
  modifyOrderModal.classList.add("hidden");
  modifyOrderModal.setAttribute("aria-hidden", "true");
  editingOrderId = null;
}

function renderModifyItems() {
  if (!editingOrderId || !modifyItemsList || !modifyOrderTotal || !modifyOrderIdEl) return;
  const order = getOrderById(editingOrderId);
  if (!order) {
    closeModifyModal();
    return;
  }

  calculateOrderTotal(order);
  saveOrders(getOrders().map((o) => (o.id === order.id ? order : o)));

  modifyOrderIdEl.textContent = `Order: ${order.id} | Customer: ${order.customerName}`;
  modifyOrderTotal.textContent = `Total: ${formatInr(order.total || 0)}`;

  if (!order.items || order.items.length === 0) {
    modifyItemsList.innerHTML = `<p class="admin-empty">No items in this order.</p>`;
    return;
  }

  modifyItemsList.innerHTML = order.items
    .map(
      (item) => `
      <div class="modify-item-row" data-item-id="${item.id}">
        <span>${item.name}</span>
        <span>${formatInr(item.price)} x ${item.qty}</span>
        <span>${formatInr((item.price || 0) * (item.qty || 0))}</span>
        <div class="modify-item-actions">
          <button class="order-action-btn" data-modify-action="decrease" data-item-id="${item.id}" type="button">-</button>
          <button class="order-action-btn" data-modify-action="increase" data-item-id="${item.id}" type="button">+</button>
          <button class="order-action-btn danger" data-modify-action="remove" data-item-id="${item.id}" type="button">Remove</button>
        </div>
      </div>
    `
    )
    .join("");
}

function openModifyModal(orderId) {
  if (!modifyOrderModal || !modifyItemSelect) return;
  editingOrderId = orderId;
  modifyItemSelect.innerHTML = PRODUCT_CATALOG.map(
    (item) => `<option value="${item.id}">${item.name} - ${formatInr(item.price)}</option>`
  ).join("");
  if (modifyItemQty) modifyItemQty.value = "1";
  renderModifyItems();
  modifyOrderModal.classList.remove("hidden");
  modifyOrderModal.setAttribute("aria-hidden", "false");
}

function updateOrderItems(orderId, updater) {
  const orders = getOrders();
  const index = orders.findIndex((o) => o.id === orderId);
  if (index === -1) return null;
  const order = orders[index];
  updater(order);
  calculateOrderTotal(order);
  orders[index] = order;
  saveOrders(orders);
  return order;
}

function isSameDay(dateA, dateB) {
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

function getOrdersByRange(type) {
  const orders = getOrders();
  const now = new Date();
  const getOrderDate = (order) => new Date(order.doneAt || order.createdAt);

  if (type === "today") {
    return orders.filter((order) => order.status === "done" && isSameDay(getOrderDate(order), now));
  }

  if (type === "yesterday") {
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    return orders.filter((order) => order.status === "done" && isSameDay(getOrderDate(order), yesterday));
  }

  if (type === "weekly") {
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);
    return orders.filter((order) => order.status === "done" && getOrderDate(order) >= sevenDaysAgo);
  }

  if (type === "monthly") {
    return orders.filter((order) => {
      const d = getOrderDate(order);
      return order.status === "done" && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  }

  return orders;
}

function renderOrderCards(orders) {
  if (!viewContent) return;
  if (orders.length === 0) {
    viewContent.innerHTML = `<p class="admin-empty">No orders found.</p>`;
    return;
  }

  viewContent.innerHTML = orders
    .map((order) => {
      const itemsHtml = (order.items || [])
        .map((item) => `<li>${item.name} x ${item.qty} <span>${formatInr(item.lineTotal)}</span></li>`)
        .join("");

      return `
        <article class="admin-order-card" data-order-id="${order.id}">
          <div class="admin-order-head">
            <h3>${order.id}</h3>
            <p>${formatDate(order.createdAt)}</p>
          </div>
          <p><strong>Name:</strong> ${order.customerName}</p>
          <p><strong>Phone:</strong> ${order.phone}</p>
          <p><strong>Status:</strong> ${order.status || "done"}</p>
          <ul class="admin-item-list">${itemsHtml}</ul>
          <p class="admin-total"><strong>Total:</strong> ${formatInr(order.total || 0)}</p>
        </article>
      `;
    })
    .join("");
}

function renderNotifications() {
  if (!viewContent) return;
  const orders = getOrders().filter((order) => (order.status || "pending") !== "done");

  if (orders.length === 0) {
    viewContent.innerHTML = `<p class="admin-empty">No notifications yet.</p>`;
    return;
  }

  const sortedOrders = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  viewContent.innerHTML = sortedOrders
    .map((order) => {
      const status = order.status || "pending";
      const canManage = status !== "done" && status !== "cancelled";
      const itemsHtml = (order.items || [])
        .map((item) => `<li>${item.name} x ${item.qty} <span>${formatInr(item.lineTotal)}</span></li>`)
        .join("");

      return `
        <article class="admin-note-card">
          <p><strong>Order:</strong> ${order.id}</p>
          <span>${formatDate(order.createdAt)}</span>
          <p><strong>Name:</strong> ${order.customerName}</p>
          <p><strong>Phone:</strong> ${order.phone}</p>
          <p><strong>Status:</strong> ${status}</p>
          <ul class="admin-item-list">${itemsHtml}</ul>
          <p class="admin-total"><strong>Total:</strong> ${formatInr(order.total || 0)}</p>
          ${
            canManage
              ? `
            <div class="admin-order-actions">
              <button class="order-action-btn" data-order-id="${order.id}" data-action="modify" type="button">Modify</button>
              <button class="order-action-btn" data-order-id="${order.id}" data-action="done" type="button">Done</button>
              <button class="order-action-btn danger" data-order-id="${order.id}" data-action="cancelled" type="button">Cancel</button>
              <button class="order-action-btn danger" data-order-id="${order.id}" data-action="delete" type="button">Delete</button>
            </div>
          `
              : `<p><strong>Handled:</strong> ${status}</p>`
          }
        </article>
      `;
    })
    .join("");
}

function renderReports() {
  if (!viewContent) return;
  const todayOrders = getOrdersByRange("today");
  const weekOrders = getOrdersByRange("weekly");
  const monthOrders = getOrdersByRange("monthly");

  const sum = (arr) => arr.reduce((acc, order) => acc + (order.total || 0), 0);

  viewContent.innerHTML = `
    <div class="report-grid">
      <article class="report-card">
        <h3>Today's Orders</h3>
        <p>${todayOrders.length}</p>
        <span>${formatInr(sum(todayOrders))}</span>
      </article>
      <article class="report-card">
        <h3>Weekly Orders</h3>
        <p>${weekOrders.length}</p>
        <span>${formatInr(sum(weekOrders))}</span>
      </article>
      <article class="report-card">
        <h3>Monthly Orders</h3>
        <p>${monthOrders.length}</p>
        <span>${formatInr(sum(monthOrders))}</span>
      </article>
    </div>
  `;
}

function setView(view) {
  if (!viewTitle) return;
  currentView = view;

  if (view === "notifications") {
    viewTitle.textContent = "Notifications";
    renderNotifications();
    return;
  }

  if (view === "today") {
    viewTitle.textContent = "Today's Orders";
    renderOrderCards(getOrdersByRange("today"));
    return;
  }

  if (view === "yesterday") {
    viewTitle.textContent = "Yesterday's Orders";
    renderOrderCards(getOrdersByRange("yesterday"));
    return;
  }

  if (view === "weekly") {
    viewTitle.textContent = "Weekly Orders";
    renderOrderCards(getOrdersByRange("weekly"));
    return;
  }

  if (view === "monthly") {
    viewTitle.textContent = "Monthly Orders";
    renderOrderCards(getOrdersByRange("monthly"));
    return;
  }

  if (view === "reports") {
    viewTitle.textContent = "Reports";
    renderReports();
  }
}

function applyOrderAction(orderId, action) {
  const orders = getOrders();
  const orderIndex = orders.findIndex((order) => order.id === orderId);
  if (orderIndex === -1) return;

  const order = orders[orderIndex];

  if (action === "delete") {
    orders.splice(orderIndex, 1);
    saveOrders(orders);
    return;
  }

  order.status = action;
  if (action === "done") {
    order.doneAt = new Date().toISOString();
  }

  saveOrders(orders);
}

if (viewContent) {
  viewContent.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.classList.contains("order-action-btn")) return;

    const action = target.dataset.action;
    const directOrderId = target.dataset.orderId;
    const card = target.closest(".admin-order-card");
    const orderId = directOrderId || (card ? card.getAttribute("data-order-id") : null);
    if (!orderId || !action) return;

    if (action === "modify") {
      openModifyModal(orderId);
      return;
    }

    applyOrderAction(orderId, action);
    setView(currentView);
  });
}

if (modifyAddBtn) {
  modifyAddBtn.addEventListener("click", () => {
    if (!editingOrderId || !modifyItemSelect || !modifyItemQty) return;
    const itemId = modifyItemSelect.value;
    const qty = Math.max(1, Number(modifyItemQty.value) || 1);
    const selectedItem = PRODUCT_CATALOG.find((item) => item.id === itemId);
    if (!selectedItem) return;

    updateOrderItems(editingOrderId, (order) => {
      if (!order.items) order.items = [];
      const existingItem = order.items.find((item) => item.id === selectedItem.id);
      if (existingItem) {
        existingItem.qty += qty;
        existingItem.lineTotal = existingItem.qty * existingItem.price;
      } else {
        order.items.push({
          id: selectedItem.id,
          name: selectedItem.name,
          price: selectedItem.price,
          qty,
          lineTotal: selectedItem.price * qty,
        });
      }
    });

    renderModifyItems();
    setView(currentView);
  });
}

if (modifyItemsList) {
  modifyItemsList.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const action = target.dataset.modifyAction;
    const itemId = target.dataset.itemId;
    if (!action || !itemId || !editingOrderId) return;

    updateOrderItems(editingOrderId, (order) => {
      if (!order.items) order.items = [];
      const itemIndex = order.items.findIndex((item) => item.id === itemId);
      if (itemIndex === -1) return;

      if (action === "remove") {
        order.items.splice(itemIndex, 1);
        return;
      }

      if (action === "increase") {
        order.items[itemIndex].qty += 1;
      }

      if (action === "decrease") {
        order.items[itemIndex].qty = Math.max(1, order.items[itemIndex].qty - 1);
      }

      order.items[itemIndex].lineTotal = order.items[itemIndex].qty * order.items[itemIndex].price;
    });

    renderModifyItems();
    setView(currentView);
  });
}

if (closeModifyModalBtn) {
  closeModifyModalBtn.addEventListener("click", closeModifyModal);
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const view = button.dataset.view;

    if (view === "clear") {
      localStorage.removeItem(ORDER_STORAGE_KEY);
      navButtons.forEach((btn) => btn.classList.remove("active"));
      const firstButton = document.querySelector('.admin-nav-btn[data-view="notifications"]');
      if (firstButton) firstButton.classList.add("active");
      setView("notifications");
      return;
    }

    navButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    setView(view);
  });
});

setView("notifications");
