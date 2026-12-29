/* =========================================================
   HIPSTER ADMIN - TRASHED ORDERS
========================================================= */

const TRASH_API_BASE =
    "https://hipster-iota.vercel.app/api/orders/admin";

const trashTableBody = document.getElementById("trashTableBody");
const trashLoading = document.getElementById("trashLoading");
const trashError = document.getElementById("trashError");
const trashErrorText = document.getElementById("trashErrorText");
const trashEmpty = document.getElementById("trashEmpty");
const trashTableWrapper = document.getElementById("trashTableWrapper");
const trashCountText = document.getElementById("trashCountText");
const trashDateFilter = document.getElementById("trashDateFilter");
const trashSearch = document.getElementById("trashSearch");

let trashedOrders = [];
let visibleTrashOrders = [];

function getTrashHeaders() {
    const token = localStorage.getItem("hipsterAdminToken");

    if (!token) {
        throw new Error("Admin session not found. Please log in again.");
    }

    return {
        Authorization: `Bearer ${token}`
    };
}

function escapeTrashHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getTrashCustomer(order) {
    return order.customer || {};
}

function getTrashOrderNumber(order) {
    return order.orderNumber || order._id || "N/A";
}

function getTrashDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString();
}

function getTrashStatus(order) {
    const status = String(order.status || "pending").toLowerCase();

    return escapeTrashHTML(
        status.charAt(0).toUpperCase() + status.slice(1)
    );
}

function showTrashState(state) {
    trashLoading.hidden = state !== "loading";
    trashError.hidden = state !== "error";
    trashEmpty.hidden = state !== "empty";
    trashTableWrapper.hidden = state !== "table";
}

async function loadTrashOrders() {
    showTrashState("loading");

    try {
        const range = trashDateFilter.value || "all";

        const response = await fetch(
            `${TRASH_API_BASE}/trash?range=${encodeURIComponent(range)}`,
            {
                method: "GET",
                headers: getTrashHeaders()
            }
        );

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("hipsterAdminToken");
            localStorage.removeItem("hipsterAdminUser");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(result.message || "Unable to load Trash.");
        }

        trashedOrders = Array.isArray(result.orders) ? result.orders : [];

        renderTrashOrders();

    } catch (error) {
        showTrashState("error");
        trashErrorText.textContent =
            error.message || "Unable to load trashed orders.";

        console.error("Trash loading error:", error);
    }
}

function renderTrashOrders() {
    const search = (trashSearch.value || "").trim().toLowerCase();

    visibleTrashOrders = trashedOrders.filter(order => {
        const customer = getTrashCustomer(order);

        const searchable = [
            getTrashOrderNumber(order),
            customer.name,
            customer.phone,
            customer.email,
            order._id
        ].join(" ").toLowerCase();

        return !search || searchable.includes(search);
    });

    trashCountText.textContent =
        `${visibleTrashOrders.length} trashed order(s)`;

    if (!visibleTrashOrders.length) {
        trashTableBody.innerHTML = "";
        showTrashState("empty");
        return;
    }

    trashTableBody.innerHTML = visibleTrashOrders.map(order => {
        const customer = getTrashCustomer(order);

        const total = Number(order.total || 0).toLocaleString();

        return `
            <tr>
                <td>
                    <span class="order-number">
                        #${escapeTrashHTML(getTrashOrderNumber(order))}
                    </span>
                </td>

                <td>
                    <span class="order-customer-name">
                        ${escapeTrashHTML(customer.name || "Customer")}
                    </span>
                    <span class="order-customer-phone">
                        ${escapeTrashHTML(customer.phone || "")}
                    </span>
                </td>

                <td>
                    <span class="order-date">
                        ${escapeTrashHTML(getTrashDate(order.createdAt))}
                    </span>
                </td>

                <td>
                    <span class="order-date">
                        ${escapeTrashHTML(getTrashDate(order.trashedAt))}
                    </span>
                </td>

                <td>
                    <span class="order-total">৳${escapeTrashHTML(total)}</span>
                </td>

                <td>
                    <span class="trash-status">
                        ${getTrashStatus(order)}
                    </span>
                </td>

                <td>
                    <div class="trash-row-actions">
                        <button type="button"
                            class="trash-restore-button"
                            data-action="restore"
                            data-order-id="${escapeTrashHTML(order._id)}">
                            Restore
                        </button>

                        <button type="button"
                            class="trash-delete-button"
                            data-action="delete"
                            data-order-id="${escapeTrashHTML(order._id)}">
                            Permanently Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");

    showTrashState("table");
}

async function performTrashAction(button, action, orderId) {
    if (!orderId) return;

    const isRestore = action === "restore";

    const confirmed = await window.HipsterConfirm({
        title: isRestore ? "Restore Order?" : "Permanently Delete?",
        message: isRestore
            ? "This order will return to the main Orders list."
            : "This will permanently delete the order from the database. This action cannot be undone.",
        confirmText: isRestore ? "Restore Order" : "Delete Permanently",
        danger: !isRestore
    });

    if (!confirmed) return;

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = action === "restore" ? "Restoring..." : "Deleting...";

    try {
        const endpoint = action === "restore"
            ? `${TRASH_API_BASE}/${encodeURIComponent(orderId)}/restore`
            : `${TRASH_API_BASE}/${encodeURIComponent(orderId)}/permanent`;

        const response = await fetch(endpoint, {
            method: action === "restore" ? "PATCH" : "DELETE",
            headers: getTrashHeaders()
        });

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("hipsterAdminToken");
            localStorage.removeItem("hipsterAdminUser");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(result.message || "Trash action failed.");
        }

        trashedOrders = trashedOrders.filter(
            order => String(order._id) !== String(orderId)
        );

        renderTrashOrders();

        window.HipsterToast(
            action === "restore"
                ? "Order restored successfully."
                : "Order permanently deleted.",
            "success"
        );

    } catch (error) {
        window.HipsterToast(
            error.message || "Could not complete the action.",
            "error"
        );
        button.disabled = false;
        button.textContent = originalText;
    }
}

trashTableBody.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    performTrashAction(
        button,
        button.dataset.action,
        button.dataset.orderId
    );
});

trashDateFilter.addEventListener("change", loadTrashOrders);
trashSearch.addEventListener("input", renderTrashOrders);

document.getElementById("retryTrash").addEventListener(
    "click",
    loadTrashOrders
);

document.addEventListener("DOMContentLoaded", loadTrashOrders);