/* =========================================================
   HIPSTER ADMIN - ORDERS MANAGEMENT
   REAL API DATA ONLY
   API: GET /api/orders/admin/all
========================================================= */

const ORDERS_API_URL =
    "https://hipster-iota.vercel.app/api/orders/admin/all";

const ORDERS_STATUS_API_BASE = "https://hipster-iota.vercel.app/api/orders/admin";
const ORDERS_PER_PAGE = 10;

let allOrders = [];
let filteredOrders = [];
let currentOrdersPage = 1;
let activeOrderId = null;

/* DOM ELEMENTS */

const totalOrdersEl = document.getElementById("totalOrders");
const pendingOrdersEl = document.getElementById("pendingOrders");
const processingOrdersEl = document.getElementById("processingOrders");
const deliveredOrdersEl = document.getElementById("deliveredOrders");

const ordersTableBody = document.getElementById("ordersTableBody");
const ordersLoading = document.getElementById("ordersLoading");
const ordersError = document.getElementById("ordersError");
const ordersErrorText = document.getElementById("ordersErrorText");
const ordersEmpty = document.getElementById("ordersEmpty");
const ordersTableWrapper = document.getElementById("ordersTableWrapper");
const ordersTableFooter = document.getElementById("ordersTableFooter");

const refreshOrdersButton = document.getElementById("refreshOrders");
const retryOrdersButton = document.getElementById("retryOrders");

const orderSearch = document.getElementById("orderSearch");
const orderStatusFilter = document.getElementById("orderStatusFilter");

const orderCountText = document.getElementById("orderCountText");
const ordersPaginationText = document.getElementById("ordersPaginationText");
const ordersPageNumber = document.getElementById("ordersPageNumber");
const ordersPrevPage = document.getElementById("ordersPrevPage");
const ordersNextPage = document.getElementById("ordersNextPage");

const orderModal = document.getElementById("orderModal");
const orderModalBody = document.getElementById("orderModalBody");
const modalOrderNumber = document.getElementById("modalOrderNumber");
const closeOrderModalButton = document.getElementById("closeOrderModal");
const closeOrderModalBottom = document.getElementById("closeOrderModalBottom");

/* INITIALIZE */

document.addEventListener("DOMContentLoaded", () => {
    setupOrdersEvents();
    loadOrders();
});

/* =========================================================
   AUTHENTICATION
========================================================= */

function getAdminToken() {
    return localStorage.getItem("hipsterAdminToken");
}

function getOrdersAuthHeaders() {
    const token = getAdminToken();

    if (!token) {
        throw new Error("Admin session not found. Please log in again.");
    }

    return {
        Authorization: `Bearer ${token}`
    };
}

function handleOrdersUnauthorized() {
    localStorage.removeItem("hipsterAdminToken");
    localStorage.removeItem("hipsterAdminUser");

    window.location.href = "login.html";
}

/* =========================================================
   EVENT LISTENERS
========================================================= */

function setupOrdersEvents() {

    if (ordersTableBody) {
        ordersTableBody.addEventListener("click", async (event) => {

            const trashButton = event.target.closest(".order-trash-button");

            if (trashButton) {
                event.preventDefault();

                const orderId = trashButton.dataset.orderId;

                if (!orderId) return;

                const confirmed = await window.HipsterConfirm({
                    title: "Move to Trash?",
                    message: "This order will be moved out of the main Orders list. You can restore it later from Trash.",
                    confirmText: "Move to Trash",
                    danger: true
                });

                if (!confirmed) return;

                trashButton.disabled = true;
                trashButton.textContent = "Moving...";

                try {
                    const response = await fetch(
                        `${ORDERS_STATUS_API_BASE}/${encodeURIComponent(orderId)}/trash`,
                        {
                            method: "PATCH",
                            headers: getOrdersAuthHeaders()
                        }
                    );

                    const result = await response.json();

                    if (response.status === 401) {
                        handleOrdersUnauthorized();
                        return;
                    }

                    if (!response.ok) {
                        throw new Error(result.message || "Could not move order to Trash.");
                    }

                    allOrders = allOrders.filter(
                        order => String(order._id) !== String(orderId)
                    );

                    updateOrdersSummary();
                    handleOrdersSearch();
                    window.HipsterToast("Order moved to Trash.", "success");

                } catch (error) {
                    window.HipsterToast(
                        error.message || "Failed to move order to Trash.",
                        "error"
                    );
                    trashButton.disabled = false;
                    trashButton.textContent = "Move to Trash";
                }

                return;
            }
            const option = event.target.closest(".order-status-option");

            if (option) {
                event.preventDefault();

                const menu = option.closest(".order-status-menu");

                if (menu?.dataset.updating === "true") {
                    return;
                }

                if (menu) {
                    menu.dataset.updating = "true";

                    menu.querySelectorAll(".order-status-option").forEach(btn => {
                        btn.disabled = true;
                    });
                }

                const originalHTML = option.innerHTML;

                option.classList.add("is-saving");
                option.innerHTML = `
                    <span class="status-loading-spinner"></span>
                    <span>Saving...</span>
                `;

                try {
                    await saveOrderStatus(
                        option.dataset.orderId,
                        option.dataset.status
                    );
                } finally {
                    option.innerHTML = originalHTML;
                    option.classList.remove("is-saving");

                    if (menu) {
                        menu.dataset.updating = "false";

                        menu.querySelectorAll(".order-status-option").forEach(btn => {
                            btn.disabled = false;
                        });
                    }
                }

                return;
            }

            const toggle = event.target.closest(".order-status-button");

            if (toggle) {
                event.preventDefault();
                event.stopPropagation();

                const control = toggle.closest(".order-status-control");
                const menu = control?.querySelector(".order-status-menu");

                if (!menu) return;

                document.querySelectorAll(".order-status-menu").forEach(item => {
                    if (item !== menu) item.hidden = true;
                });

                menu.hidden = !menu.hidden;

                if (!menu.hidden) {
                    const rect = toggle.getBoundingClientRect();
                    const menuWidth = Math.min(590, window.innerWidth - 24);

                    menu.style.position = "fixed";
                    menu.style.width = `${menuWidth}px`;
                    menu.style.left = `${Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12))}px`;
                    menu.style.right = "auto";
                    menu.style.bottom = "auto";
                    menu.style.top = "8px";
                    menu.style.zIndex = "100000";

                    requestAnimationFrame(() => {
                        const menuHeight = menu.getBoundingClientRect().height;
                        menu.style.top = `${Math.max(8, rect.top - menuHeight - 8)}px`;
                    });
                }
                toggle.setAttribute("aria-expanded", String(!menu.hidden));
            }
        });
    }

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".order-status-control")) {
            document.querySelectorAll(".order-status-menu").forEach(menu => {
                menu.hidden = true;

                const button = menu.parentElement?.querySelector(".order-status-button");
                button?.setAttribute("aria-expanded", "false");
            });
        }
    });

    if (refreshOrdersButton) {
        refreshOrdersButton.addEventListener("click", loadOrders);
    }

    if (retryOrdersButton) {
        retryOrdersButton.addEventListener("click", loadOrders);
    }

    if (orderSearch) {
        orderSearch.addEventListener("input", handleOrdersSearch);
    }

    if (orderStatusFilter) {
        orderStatusFilter.addEventListener("change", handleOrdersSearch);
    }

    if (ordersPrevPage) {
        ordersPrevPage.addEventListener("click", () => {
            if (currentOrdersPage > 1) {
                currentOrdersPage--;
                renderOrders();
            }
        });
    }

    if (ordersNextPage) {
        ordersNextPage.addEventListener("click", () => {
            const totalPages = getOrdersTotalPages();

            if (currentOrdersPage < totalPages) {
                currentOrdersPage++;
                renderOrders();
            }
        });
    }

    if (closeOrderModalButton) {
        closeOrderModalButton.addEventListener("click", closeOrderModal);
    }

    if (closeOrderModalBottom) {
        closeOrderModalBottom.addEventListener("click", closeOrderModal);
    }

    if (orderModal) {
        orderModal.addEventListener("click", (event) => {
            if (event.target === orderModal) {
                closeOrderModal();
            }
        });
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeOrderModal();
        }
    });

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            localStorage.removeItem("hipsterAdminToken");
            localStorage.removeItem("hipsterAdminUser");
            window.location.href = "login.html";
        });
    }
}

/* =========================================================
   SAVE ORDER STATUS
========================================================= */

async function saveOrderStatus(orderId, newStatus) {

    const allowedStatuses = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ];

    if (!orderId || !allowedStatuses.includes(newStatus)) {
        return;
    }

    const order = allOrders.find(
        item => String(item._id) === String(orderId)
    );

    if (!order) {
        window.HipsterToast("Order not found.", "error");
        return;
    }

    const previousStatus = order.status;

    try {

        const response = await fetch(
            `${ORDERS_STATUS_API_BASE}/${encodeURIComponent(orderId)}/status`,
            {
                method: "PATCH",
                headers: {
                    ...getOrdersAuthHeaders(),
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message || "Failed to update order status."
            );
        }

        // Update local data only after backend confirms success.
        order.status = result.order?.status || newStatus;

        updateOrdersSummary();
        handleOrdersSearch();

        if (
            activeOrderId &&
            String(activeOrderId) === String(orderId) &&
            orderModal &&
            !orderModal.hidden
        ) {
            openOrderDetails(order);
        }

        console.log(
            "Order status saved successfully:",
            orderId,
            order.status
        );

    } catch (error) {

        order.status = previousStatus;

        updateOrdersSummary();
        handleOrdersSearch();

        console.error("Order status update failed:", error);

        window.HipsterToast(
            error.message || "Unable to save order status.",
            "error"
        );
    }
}
/* =========================================================
   LOAD ORDERS FROM BACKEND
========================================================= */

async function loadOrders() {

    showOrdersLoading();

    if (refreshOrdersButton) {
        refreshOrdersButton.disabled = true;
        refreshOrdersButton.innerHTML = "<span>↻</span> Loading...";
    }

    try {

        if (!getAdminToken()) {
            handleOrdersUnauthorized();
            return;
        }

        const response = await fetch(ORDERS_API_URL, {
            method: "GET",
            headers: getOrdersAuthHeaders()
        });

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error("Invalid server response.");
        }

        if (response.status === 401) {
            handleOrdersUnauthorized();
            return;
        }

        if (response.status === 403) {
            throw new Error(
                result.message || "You do not have permission to view orders."
            );
        }

        if (!response.ok) {
            throw new Error(
                result.message || "Failed to load orders."
            );
        }

        const hiddenOrderNumbers = new Set([
            "HIP-1798551334041-7671",
            "HIP-1798551311706-2973",
            "HIP-1798551170453-2099",
            "HIP-1798551106795-3750",
            "HIP-1798549109505-8139",
            "HIP-1798549023474-4812",
            "HIP-1798544576914-7320",
            "HIP-1798488420209-1004",
            "HIP-1798488332786-1098",
            "HIP-1798442867835-5869"
        ]);

        allOrders = extractOrders(result).filter(order => {
            const orderNumber = String(getOrderNumber(order))
                .replace(/^#/, "")
                .trim();

            return !hiddenOrderNumbers.has(orderNumber);
        });

        filteredOrders = [...allOrders];
        currentOrdersPage = 1;

        updateOrdersSummary();
        renderOrders();

    } catch (error) {

        console.error("Load orders error:", error);

        showOrdersError(
            error.message || "Unable to load orders."
        );

    } finally {

        if (refreshOrdersButton) {
            refreshOrdersButton.disabled = false;
            refreshOrdersButton.innerHTML = "<span>↻</span> Refresh Orders";
        }

    }
}

/* =========================================================
   EXTRACT ORDERS
   Backend response:
   { success: true, count: 0, orders: [] }
========================================================= */

function extractOrders(result) {

    if (result && Array.isArray(result.orders)) {
        return result.orders;
    }

    if (result && result.data && Array.isArray(result.data.orders)) {
        return result.data.orders;
    }

    return [];
}

/* =========================================================
   SAFE HTML
========================================================= */

function escapeOrderHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

/* =========================================================
   FORMATTERS
========================================================= */

function formatOrderMoney(amount) {

    const number = Number(amount) || 0;

    try {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            maximumFractionDigits: 0
        }).format(number);
    } catch {
        return "৳" + number.toLocaleString("en-BD");
    }
}

function formatOrderDate(dateValue) {

    if (!dateValue) {
        return "N/A";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "N/A";
    }

    return date.toLocaleDateString("en-BD", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatOrderDateTime(dateValue) {

    if (!dateValue) {
        return "N/A";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "N/A";
    }

    return date.toLocaleString("en-BD", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getOrderNumber(order) {
    return order.orderNumber || order._id || "Unknown";
}

function getOrderStatus(order) {
    return String(order.status || "pending").toLowerCase();
}

function getOrderItems(order) {
    return Array.isArray(order.items) ? order.items : [];
}

function getOrderItemCount(order) {

    return getOrderItems(order).reduce((total, item) => {
        return total + (Number(item.quantity) || 0);
    }, 0);
}

function getOrderStatusLabel(status) {

    const labels = {
        pending: "Pending",
        confirmed: "Confirmed",
        processing: "Processing",
        shipped: "Shipped",
        delivered: "Delivered",
        cancelled: "Cancelled"
    };

    return labels[status] || status;
}

/* =========================================================
   UPDATE SUMMARY
========================================================= */

function updateOrdersSummary() {

    const total = allOrders.length;

    const pending = allOrders.filter(
        order => getOrderStatus(order) === "pending"
    ).length;

    const processing = allOrders.filter(order =>
        ["confirmed", "processing", "shipped"].includes(
            getOrderStatus(order)
        )
    ).length;

    const delivered = allOrders.filter(
        order => getOrderStatus(order) === "delivered"
    ).length;

    if (totalOrdersEl) {
        totalOrdersEl.textContent = total;
    }

    if (pendingOrdersEl) {
        pendingOrdersEl.textContent = pending;
    }

    if (processingOrdersEl) {
        processingOrdersEl.textContent = processing;
    }

    if (deliveredOrdersEl) {
        deliveredOrdersEl.textContent = delivered;
    }
}

/* =========================================================
   SEARCH AND FILTER
========================================================= */

function handleOrdersSearch() {

    const searchText = (
        orderSearch?.value || ""
    ).trim().toLowerCase();

    const selectedStatus = (
        orderStatusFilter?.value || "all"
    ).toLowerCase();

    filteredOrders = allOrders.filter(order => {

        const customer = order.customer || {};

        const searchableText = [
            getOrderNumber(order),
            customer.name,
            customer.phone,
            customer.email,
            order._id
        ].join(" ").toLowerCase();

        const matchesSearch =
            !searchText || searchableText.includes(searchText);

        const matchesStatus =
            selectedStatus === "all" ||
            getOrderStatus(order) === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    currentOrdersPage = 1;
    renderOrders();
}

/* =========================================================
   PAGINATION
========================================================= */

function getOrdersTotalPages() {
    return Math.max(
        1,
        Math.ceil(filteredOrders.length / ORDERS_PER_PAGE)
    );
}

/* =========================================================
   RENDER ORDERS
========================================================= */

function renderOrders() {

    hideOrdersStates();

    if (!filteredOrders.length) {

        if (ordersEmpty) {
            ordersEmpty.hidden = false;
        }

        if (orderCountText) {
            orderCountText.textContent = "0 orders found";
        }

        if (ordersTableBody) {
            ordersTableBody.innerHTML = "";
        }

        if (ordersTableFooter) {
            ordersTableFooter.hidden = true;
        }

        return;
    }

    const totalPages = getOrdersTotalPages();

    if (currentOrdersPage > totalPages) {
        currentOrdersPage = totalPages;
    }

    const startIndex =
        (currentOrdersPage - 1) * ORDERS_PER_PAGE;

    const pageOrders = filteredOrders.slice(
        startIndex,
        startIndex + ORDERS_PER_PAGE
    );

    if (ordersTableBody) {
        ordersTableBody.innerHTML = pageOrders.map(
            renderOrderRow
        ).join("");
    }

    if (ordersTableWrapper) {
        ordersTableWrapper.hidden = false;
    }

    if (ordersTableFooter) {
        ordersTableFooter.hidden = false;
    }

    if (orderCountText) {
        orderCountText.textContent =
            `${filteredOrders.length} orders found`;
    }

    if (ordersPaginationText) {

        const showingFrom = startIndex + 1;

        const showingTo = Math.min(
            startIndex + ORDERS_PER_PAGE,
            filteredOrders.length
        );

        ordersPaginationText.textContent =
            `Showing ${showingFrom}-${showingTo} of ${filteredOrders.length} orders`;
    }

    if (ordersPageNumber) {
        ordersPageNumber.textContent =
            `${currentOrdersPage} / ${totalPages}`;
    }

    if (ordersPrevPage) {
        ordersPrevPage.disabled = currentOrdersPage <= 1;
    }

    if (ordersNextPage) {
        ordersNextPage.disabled = currentOrdersPage >= totalPages;
    }

    /* DETAILS BUTTON EVENTS */

    document.querySelectorAll(".order-view-button").forEach(button => {

        button.addEventListener("click", () => {

            const orderIndex = Number(button.dataset.orderIndex);
            const order = pageOrders[orderIndex];

            if (order) {
                openOrderDetails(order);
            }

        });

    });
}

/* =========================================================
   ORDER TABLE ROW
========================================================= */

function renderOrderRow(order, index) {

    const customer = order.customer || {};
    const status = getOrderStatus(order);

    const orderNumber = escapeOrderHTML(
        getOrderNumber(order)
    );

    const customerName = escapeOrderHTML(
        customer.name || "Unknown Customer"
    );

    const customerPhone = escapeOrderHTML(
        customer.phone || "No phone"
    );

    const itemCount = getOrderItemCount(order);

    const date = formatOrderDate(order.createdAt);

    const total = formatOrderMoney(order.total);

    const paymentMethod = escapeOrderHTML(
        String(order.paymentMethod || "N/A").toUpperCase()
    );

    const safeStatus = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ].includes(status) ? status : "pending";

    return `
        <tr>
            <td>
                <span class="order-number">#${orderNumber}</span>
            </td>

            <td>
                <span class="order-customer-name"
                    title="${customerName}">
                    ${customerName}
                </span>

                <span class="order-customer-phone">
                    ${customerPhone}
                </span>
            </td>

            <td>
                <span class="order-date">${escapeOrderHTML(date)}</span>
            </td>

            <td>
                <span class="order-item-count">${itemCount}</span>
            </td>

            <td>
                <span class="order-total">${escapeOrderHTML(total)}</span>
            </td>

            <td>
                <span class="order-payment">${paymentMethod}</span>
            </td>

            <td>
                <div class="order-status-control">

                    <button
                        type="button"
                        class="order-status order-status-button ${safeStatus}"
                        data-order-id="${escapeOrderHTML(order._id)}"
                        aria-expanded="false">
                        ${escapeOrderHTML(getOrderStatusLabel(safeStatus))}
                        <span class="order-status-arrow">▾</span>
                    </button>

                    <div class="order-status-menu" hidden>
                        ${["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map(option => `
                            <button
                                type="button"
                                class="order-status-option ${option === safeStatus ? "active" : ""}"
                                data-order-id="${escapeOrderHTML(order._id)}"
                                data-status="${option}">
                                ${escapeOrderHTML(getOrderStatusLabel(option))}
                            </button>
                        `).join("")}
                    </div>

                </div>
            </td>

            <td>
                <button
                    type="button"
                    class="order-view-button"
                    data-order-index="${index}">
                    View Details
                </button>

                <button
                    type="button"
                    class="order-trash-button"
                    data-order-id="${escapeOrderHTML(order._id)}">
                    Move to Trash
                </button>
            </td>
        </tr>
    `;
}

/* =========================================================
   ORDER DETAILS MODAL
========================================================= */

function openOrderDetails(order) {

    activeOrderId = order._id || null;

    if (!orderModal || !orderModalBody) {
        return;
    }

    const customer = order.customer || {};
    const address = order.shippingAddress || {};
    const items = getOrderItems(order);

    const status = getOrderStatus(order);

    const safeStatus = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ].includes(status) ? status : "pending";

    const orderNumber = getOrderNumber(order);

    if (modalOrderNumber) {
        modalOrderNumber.textContent = "#" + orderNumber;
    }

    const fullAddress = [
        address.address,
        address.area,
        address.city,
        address.postalCode
    ].filter(Boolean).join(", ");

    const productHTML = items.length
        ? items.map(item => {

            const productName = escapeOrderHTML(
                item.name || "Product"
            );

            const quantity = Number(item.quantity) || 0;
            const price = Number(item.price) || 0;
            const subtotal = Number(item.subtotal);

            const calculatedSubtotal = Number.isFinite(subtotal)
                ? subtotal
                : price * quantity;

            const size = item.size
                ? "Size: " + escapeOrderHTML(item.size)
                : "";

            const colorName = item.color?.name
                ? "Color: " + escapeOrderHTML(item.color.name)
                : "";

            return `
                <div class="order-detail-product">
                    <div class="order-detail-product-info">
                        <strong>${productName}</strong>

                        <small>
                            Qty: ${quantity}
                            ${size ? " · " + size : ""}
                            ${colorName ? " · " + colorName : ""}
                        </small>

                        <small>
                            Unit price: ${escapeOrderHTML(formatOrderMoney(price))}
                        </small>
                    </div>

                    <div class="order-detail-product-price">
                        ${escapeOrderHTML(formatOrderMoney(calculatedSubtotal))}
                    </div>
                </div>
            `;

        }).join("")
        : "<p>No product information available.</p>";

    const subtotal = Number(order.subtotal) || 0;
    const deliveryCharge = Number(order.deliveryCharge) || 0;
    const grandTotal = Number(order.total) || 0;

    orderModalBody.innerHTML = `

        <!-- CUSTOMER -->

        <section class="order-detail-section">
            <h3>Customer Information</h3>

            <div class="order-detail-grid">

                <div class="order-detail-field">
                    <small>Customer Name</small>
                    <strong>${escapeOrderHTML(customer.name || "N/A")}</strong>
                </div>

                <div class="order-detail-field">
                    <small>Phone Number</small>
                    <strong>${escapeOrderHTML(customer.phone || "N/A")}</strong>
                </div>

                <div class="order-detail-field">
                    <small>Email</small>
                    <strong>${escapeOrderHTML(customer.email || "N/A")}</strong>
                </div>

                <div class="order-detail-field">
                    <small>Order Date</small>
                    <strong>${escapeOrderHTML(formatOrderDateTime(order.createdAt))}</strong>
                </div>

            </div>
        </section>

        <!-- SHIPPING -->

        <section class="order-detail-section">
            <h3>Shipping Address</h3>

            <div class="order-detail-grid">

                <div class="order-detail-field">
                    <small>Address</small>
                    <strong>${escapeOrderHTML(fullAddress || "N/A")}</strong>
                </div>

                <div class="order-detail-field">
                    <small>Postal Code</small>
                    <strong>${escapeOrderHTML(address.postalCode || "N/A")}</strong>
                </div>

            </div>
        </section>

        <!-- ORDER STATUS -->

        <section class="order-detail-section">
            <h3>Order Information</h3>

            <div class="order-detail-grid">

                <div class="order-detail-field">
                    <small>Order Number</small>
                    <strong>#${escapeOrderHTML(orderNumber)}</strong>
                </div>

                <div class="order-detail-field">
                    <small>Order Status</small>
                    <strong>
                        <span class="order-status ${safeStatus}">
                            ${escapeOrderHTML(getOrderStatusLabel(safeStatus))}
                        </span>
                    </strong>
                </div>

                <div class="order-detail-field">
                    <small>Payment Method</small>
                    <strong>${escapeOrderHTML(String(order.paymentMethod || "N/A").toUpperCase())}</strong>
                </div>

                <div class="order-detail-field">
                    <small>Payment Status</small>
                    <strong>${escapeOrderHTML(order.paymentStatus || "N/A")}</strong>
                </div>

            </div>
        </section>

        <!-- PRODUCTS -->

        <section class="order-detail-section">
            <h3>Ordered Products (${items.length})</h3>

            ${productHTML}
        </section>

        <!-- TOTALS -->

        <section class="order-detail-section">
            <h3>Order Summary</h3>

            <div class="order-detail-totals">

                <div class="order-detail-total-row">
                    <span>Subtotal</span>
                    <strong>${escapeOrderHTML(formatOrderMoney(subtotal))}</strong>
                </div>

                <div class="order-detail-total-row">
                    <span>Delivery Charge</span>
                    <strong>${escapeOrderHTML(formatOrderMoney(deliveryCharge))}</strong>
                </div>

                <div class="order-detail-total-row grand-total">
                    <span>Grand Total</span>
                    <strong>${escapeOrderHTML(formatOrderMoney(grandTotal))}</strong>
                </div>

            </div>
        </section>

    `;

    orderModal.hidden = false;
    document.body.style.overflow = "hidden";
}

function closeOrderModal() {

    if (orderModal) {
        orderModal.hidden = true;
    }

    document.body.style.overflow = "";
}

/* =========================================================
   PAGE STATES
========================================================= */

function hideOrdersStates() {

    if (ordersLoading) {
        ordersLoading.hidden = true;
    }

    if (ordersError) {
        ordersError.hidden = true;
    }

    if (ordersEmpty) {
        ordersEmpty.hidden = true;
    }

    if (ordersTableWrapper) {
        ordersTableWrapper.hidden = true;
    }

    if (ordersTableFooter) {
        ordersTableFooter.hidden = true;
    }
}

function showOrdersLoading() {

    hideOrdersStates();

    if (ordersLoading) {
        ordersLoading.hidden = false;
    }

    if (orderCountText) {
        orderCountText.textContent = "Loading orders...";
    }
}

function showOrdersError(message) {

    hideOrdersStates();

    if (ordersError) {
        ordersError.hidden = false;
    }

    if (ordersErrorText) {
        ordersErrorText.textContent = message;
    }

    if (orderCountText) {
        orderCountText.textContent = "Unable to load orders";
    }
}


