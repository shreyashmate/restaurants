const products = [
  { id: "berger", name: "Crispy Veg Burger", category: "Starter", categoryKey: "starters", price: 220, img: "img/berger.jpg" },
  { id: "berger1", name: "Classic Burger Bites", category: "Starter", categoryKey: "starters", price: 240, img: "img/berger1.jpg" },
  { id: "noodles", name: "Hakka Noodles", category: "Main Course", categoryKey: "main", price: 320, img: "img/noodles.jpg" },
  { id: "noodles1", name: "Spicy Noodles Bowl", category: "Main Course", categoryKey: "main", price: 340, img: "img/noodles1.jpg" },
  { id: "pizza", name: "Cheese Burst Pizza", category: "Main Course", categoryKey: "main", price: 390, img: "img/pizza.jpg" },
  { id: "icreame", name: "Vanilla Ice Cream", category: "Dessert", categoryKey: "desserts", price: 160, img: "img/icreame.jpg" },
  { id: "icrease2", name: "Chocolate Ice Cream", category: "Dessert", categoryKey: "desserts", price: 180, img: "img/icrease2.jpg" },
  { id: "colddrink", name: "Cold Drink Combo", category: "Drink", categoryKey: "drinks", price: 120, img: "img/Cold_Drink.jpg" },
  { id: "cooldrink", name: "Cool Drink", category: "Drink", categoryKey: "drinks", price: 110, img: "img/cooldrink.jpg" },
];

const productGrid = document.getElementById("all-products-grid");
const orderList = document.getElementById("order-list");
const orderTotal = document.getElementById("order-total");
const placeOrderBtn = document.getElementById("place-order-btn");
const orderModal = document.getElementById("order-modal");
const confirmModal = document.getElementById("confirm-modal");
const orderForm = document.getElementById("order-form");
const customerNameInput = document.getElementById("customer-name");
const customerPhoneInput = document.getElementById("customer-phone");
const orderFormError = document.getElementById("order-form-error");
const cancelOrderBtn = document.getElementById("cancel-order-btn");
const closeConfirmBtn = document.getElementById("close-confirm-btn");
const confirmMessage = document.getElementById("confirm-message");
const orderState = new Map();
const ORDER_STORAGE_KEY = "restaurantOrders";
const allowedCategories = new Set(["all", "starters", "main", "desserts", "drinks"]);
const selectedCategory = (() => {
  const rawCategory = new URLSearchParams(window.location.search).get("category") || "all";
  return allowedCategories.has(rawCategory) ? rawCategory : "all";
})();

function formatInr(amount) {
  return `INR ${amount}`;
}

function getCurrentOrderItemsAndTotal() {
  const items = [];
  let total = 0;

  orderState.forEach((entry) => {
    const lineTotal = entry.price * entry.qty;
    total += lineTotal;
    items.push({
      id: entry.id,
      name: entry.name,
      price: entry.price,
      qty: entry.qty,
      lineTotal,
    });
  });

  return { items, total };
}

function saveOrderRecord(orderRecord) {
  const existing = JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) || "[]");
  existing.unshift(orderRecord);
  localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(existing));
}

function renderProducts() {
  if (!productGrid) return;
  const filteredProducts =
    selectedCategory === "all"
      ? products
      : products.filter((product) => product.categoryKey === selectedCategory);

  productGrid.innerHTML = filteredProducts
    .map(
      (product) => `
      <article class="order-card" data-id="${product.id}">
        <img src="${product.img}" alt="${product.name}" />
        <div class="order-card-content">
          <p class="product-type">${product.category}</p>
          <h3>${product.name}</h3>
          <p class="product-price">${formatInr(product.price)}</p>
          <div class="order-controls">
            <button class="card-qty-btn" data-card-qty-action="decrease" type="button">-</button>
            <input class="qty-input" type="number" min="1" value="1" aria-label="Quantity for ${product.name}" />
            <button class="card-qty-btn" data-card-qty-action="increase" type="button">+</button>
            <button class="order-btn" type="button">Add to Order</button>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

function renderOrderSummary() {
  if (!orderList || !orderTotal) return;

  if (orderState.size === 0) {
    orderList.innerHTML = `<p class="order-empty">No products added yet.</p>`;
    orderTotal.textContent = formatInr(0);
    return;
  }

  let total = 0;
  const items = [];
  orderState.forEach((entry) => {
    const lineTotal = entry.price * entry.qty;
    total += lineTotal;
    items.push(`
      <div class="order-line">
        <p>${entry.name} x ${entry.qty} <span>${formatInr(lineTotal)}</span></p>
        <div class="order-line-actions">
          <button class="order-qty-btn" data-order-id="${entry.id}" data-qty-action="decrease" type="button">-</button>
          <button class="order-qty-btn" data-order-id="${entry.id}" data-qty-action="increase" type="button">+</button>
          <button class="order-remove-btn" data-order-id="${entry.id}" type="button">Remove</button>
        </div>
      </div>
    `);
  });

  orderList.innerHTML = items.join("");
  orderTotal.textContent = formatInr(total);
}

function showConfirmModal(message) {
  if (!confirmModal || !confirmMessage) return;
  confirmMessage.textContent = message;
  confirmModal.classList.remove("hidden");
  confirmModal.setAttribute("aria-hidden", "false");
}

function buildOrderConfirmationMessage(orderRecord) {
  const lines = orderRecord.items.map((item) => `- ${item.name} x ${item.qty}: ${formatInr(item.lineTotal)}`);

  return [
    "Order placed successfully.",
    `Order ID: ${orderRecord.id}`,
    `Name: ${orderRecord.customerName}`,
    `Phone: ${orderRecord.phone}`,
    "",
    "Order Items:",
    ...lines,
    "",
    `Total: ${formatInr(orderRecord.total)}`,
  ].join("\n");
}

function openOrderModal() {
  if (!orderModal || !orderForm || !customerNameInput || !customerPhoneInput || !orderFormError) return;
  orderForm.reset();
  orderFormError.textContent = "";
  orderModal.classList.remove("hidden");
  orderModal.setAttribute("aria-hidden", "false");
  customerNameInput.focus();
}

function closeOrderModal() {
  if (!orderModal) return;
  orderModal.classList.add("hidden");
  orderModal.setAttribute("aria-hidden", "true");
}

function closeConfirmModal() {
  if (!confirmModal) return;
  confirmModal.classList.add("hidden");
  confirmModal.setAttribute("aria-hidden", "true");
}

function setupOrderHandlers() {
  if (!productGrid) return;

  productGrid.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const card = target.closest(".order-card");
    if (!card) return;
    const qtyInput = card.querySelector(".qty-input");
    const currentQty = qtyInput instanceof HTMLInputElement ? Math.max(1, Number(qtyInput.value) || 1) : 1;

    if (target.classList.contains("card-qty-btn")) {
      const action = target.dataset.cardQtyAction;
      if (!(qtyInput instanceof HTMLInputElement)) return;
      if (action === "increase") {
        qtyInput.value = String(currentQty + 1);
      }
      if (action === "decrease") {
        qtyInput.value = String(Math.max(1, currentQty - 1));
      }
      return;
    }

    if (!target.classList.contains("order-btn")) return;

    const productId = card.getAttribute("data-id");
    const product = products.find((item) => item.id === productId);
    const qty = qtyInput instanceof HTMLInputElement ? Math.max(1, Number(qtyInput.value) || 1) : 1;
    if (!product) return;

    const current = orderState.get(product.id);
    const nextQty = (current?.qty || 0) + qty;
    orderState.set(product.id, { ...product, qty: nextQty });
    renderOrderSummary();
  });

  if (placeOrderBtn) {
    placeOrderBtn.addEventListener("click", () => {
      if (orderState.size === 0) {
        showConfirmModal("Please add at least one product to place the order.");
        return;
      }
      openOrderModal();
    });
  }

  if (orderList) {
    orderList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const orderId = target.dataset.orderId;
      if (!orderId) return;

      if (target.classList.contains("order-remove-btn")) {
        orderState.delete(orderId);
        renderOrderSummary();
        return;
      }

      if (target.classList.contains("order-qty-btn")) {
        const action = target.dataset.qtyAction;
        const current = orderState.get(orderId);
        if (!current) return;

        if (action === "increase") {
          current.qty += 1;
        }

        if (action === "decrease") {
          current.qty = Math.max(1, current.qty - 1);
        }

        orderState.set(orderId, current);
      }

      renderOrderSummary();
    });
  }

  if (cancelOrderBtn) {
    cancelOrderBtn.addEventListener("click", closeOrderModal);
  }

  if (closeConfirmBtn) {
    closeConfirmBtn.addEventListener("click", closeConfirmModal);
  }

  if (orderForm) {
    orderForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!customerNameInput || !customerPhoneInput || !orderFormError) return;

      const customerName = customerNameInput.value.trim();
      const phone = customerPhoneInput.value.trim();

      if (!customerName) {
        orderFormError.textContent = "Name is required.";
        return;
      }

      if (!/^[6-9][0-9]{9}$/.test(phone)) {
        orderFormError.textContent = "Please enter a valid 10-digit Indian mobile number (starts with 6-9).";
        return;
      }

      const { items, total } = getCurrentOrderItemsAndTotal();
      const orderRecord = {
        id: `ORD-${Date.now()}`,
        customerName,
        phone,
        items,
        total,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      saveOrderRecord(orderRecord);

      closeOrderModal();
      showConfirmModal(buildOrderConfirmationMessage(orderRecord));
      orderState.clear();
      renderOrderSummary();
    });
  }
}

renderProducts();
renderOrderSummary();
setupOrderHandlers();
