
/* =========================================================
   HIPSTER - CHECKOUT SYSTEM
   REAL BACKEND ORDER API
   CASH ON DELIVERY
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    const API_URL = `${HIPSTER_API_BASE_URL}/orders`;

    const form = document.getElementById("checkoutForm");
    const itemsContainer = document.getElementById("checkoutItems");
    const subtotalElement = document.getElementById("checkoutSubtotal");
    const totalElement = document.getElementById("checkoutTotal");
    const messageElement = document.getElementById("checkoutMessage");
    const submitButton = document.getElementById("confirmOrderButton");
    let currentCustomer = null;

    // Prevent checkout submission until account verification finishes.
    submitButton.disabled = true;

    if (!form) {
        console.error("Checkout form not found.");
        return;
    }

    /* =====================================================
       CART
    ===================================================== */

    function getCart() {
        try {
            const cart = JSON.parse(
                localStorage.getItem("cart") || "[]"
            );

            return Array.isArray(cart) ? cart : [];
        } catch (error) {
            console.error("Cart reading error:", error);
            return [];
        }
    }

    /* =====================================================
       HELPERS
    ===================================================== */

    function formatPrice(price) {
        return "\u09F3" + Number(price || 0).toLocaleString("en-BD");
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }

    function showMessage(message, type = "error") {
        messageElement.textContent = message;
        messageElement.style.display = "block";
        messageElement.style.color =
            type === "success" ? "#16803c" : "#dc2626";
    }

    /* =====================================================
       RENDER CHECKOUT SUMMARY
    ===================================================== */

    function renderCheckout() {
        const cart = getCart();

        if (!cart.length) {
            itemsContainer.innerHTML =
                "<p>Your bag is empty.</p>";

            subtotalElement.textContent = formatPrice(0);
            totalElement.textContent = formatPrice(0);

            submitButton.disabled = true;
            submitButton.textContent = "YOUR BAG IS EMPTY";

            return;
        }

        let subtotal = 0;

        itemsContainer.innerHTML = cart.map(item => {
            const price = Number(item.price) || 0;
            const quantity = Math.max(
                1,
                Number(item.quantity) || 1
            );

            const itemTotal = price * quantity;
            subtotal += itemTotal;

            return `
                <div class="checkout-item"
                     style="display:flex;gap:12px;align-items:center;margin-bottom:15px;">

                    <img
                        src="${escapeHTML(item.image || "")}"
                        alt="${escapeHTML(item.name || "Product")}"
                        style="width:65px;height:75px;object-fit:cover;"
                        onerror="this.style.display='none'"
                    >

                    <div style="flex:1;">
                        <strong>${escapeHTML(item.name || "Product")}</strong>

                        <p>Quantity: ${quantity}</p>

                        ${item.size ? `
                            <p>Size: ${escapeHTML(item.size)}</p>
                        ` : ""}

                        ${item.color ? `
                            <p>Color: ${escapeHTML(
                                typeof item.color === "string"
                                    ? item.color
                                    : item.color.name
                            )}</p>
                        ` : ""}
                    </div>

                    <strong>${formatPrice(itemTotal)}</strong>

                </div>
            `;
        }).join("");

        subtotalElement.textContent = formatPrice(subtotal);

        // Current backend delivery charge is 0.
        totalElement.textContent = formatPrice(subtotal);
    }

    /* =====================================================
       PREPARE ORDER ITEMS
    ===================================================== */

    function prepareOrderItems(cart) {
        const objectIdPattern = /^[a-f\d]{24}$/i;

        return cart.map(item => {
            const productId = String(item.productId || "");
            const quantity = Number(item.quantity) || 1;

            if (!objectIdPattern.test(productId)) {
                throw new Error(
                    `Invalid Product ID for "${item.name}". Please remove this product and add it again.`
                );
            }

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 99
            ) {
                throw new Error(
                    `Invalid quantity for "${item.name}".`
                );
            }

            const orderItem = {
                productId,
                quantity
            };

            if (item.size) {
                orderItem.size = String(item.size);
            }

            if (item.color) {
                const colorName =
                    typeof item.color === "string"
                        ? item.color
                        : item.color.name;

                if (colorName) {
                    orderItem.color = {
                        name: String(colorName)
                    };
                }
            }

            return orderItem;
        });
    }


    /* =====================================================
       CUSTOMER INVOICE - FRONTEND ONLY
    ===================================================== */

    function renderOrderInvoice(order, orderData, cart) {
        const invoiceSection = document.getElementById("invoiceSection");
        if (!invoiceSection) return;

        const customer = order?.customer || orderData.customer || {};
        const address = order?.shippingAddress || orderData.shippingAddress || {};

        const orderItems =
            Array.isArray(order?.items) && order.items.length
                ? order.items
                : cart;

        const invoiceItems = orderItems.map((item, index) => {
            const fallback = cart[index] || {};

            const name =
                item.name ||
                item.productName ||
                item.title ||
                fallback.name ||
                fallback.title ||
                fallback.product?.name ||
                "Product";

            const price = Number(
                item.price ??
                item.unitPrice ??
                fallback.price ??
                0
            );

            const quantity = Number(
                item.quantity ??
                fallback.quantity ??
                1
            );

            const size = item.size ?? fallback.size ?? "";

            const rawColor = item.color ?? fallback.color ?? "";
            const color =
                typeof rawColor === "object"
                    ? (rawColor.name || "")
                    : rawColor;

            const lineTotal = Number(
                item.subtotal ??
                item.total ??
                (price * quantity)
            );

            return {
                name,
                price,
                quantity,
                size,
                color,
                lineTotal
            };
        });

        const calculatedSubtotal = invoiceItems.reduce(
            (sum, item) => sum + item.lineTotal,
            0
        );

        const subtotal = Number(
            order?.subtotal ?? calculatedSubtotal
        );

        const deliveryCharge = Number(
            order?.deliveryCharge ??
            order?.shippingCharge ??
            0
        );

        const total = Number(
            order?.total ??
            order?.grandTotal ??
            (subtotal + deliveryCharge)
        );

        const invoiceNumber =
            "HST-INV-" +
            Date.now().toString().slice(-10);

        const orderNumber =
            order?.orderNumber ||
            order?._id ||
            "Confirmed";

        const orderDate = order?.createdAt
            ? new Date(order.createdAt)
            : new Date();

        const formattedDate = orderDate.toLocaleString("en-BD", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });

        const fullAddress = [
            address.address,
            address.area,
            address.city,
            address.postalCode
        ].filter(Boolean).join(", ");

        const paymentMethodRaw = String(
            order?.paymentMethod || orderData.paymentMethod || "cod"
        ).toLowerCase();

        const paymentMethod = paymentMethodRaw === "cod"
            ? "Cash on Delivery"
            : paymentMethodRaw.replace(/[_-]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());

        const orderStatus = String(
            order?.status || "Placed"
        ).replace(/[_-]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());

        const rows = invoiceItems.map(item => `
            <tr>
                <td>
                    <span class="invoice-product-name">${escapeHTML(item.name)}</span>
                    <span class="invoice-product-option">
                        ${item.size ? "Size: " + escapeHTML(item.size) : ""}
                        ${item.size && item.color ? " Â· " : ""}
                        ${item.color ? "Color: " + escapeHTML(item.color) : ""}
                    </span>
                </td>
                <td>${formatPrice(item.price)}</td>
                <td>${item.quantity}</td>
                <td>${formatPrice(item.lineTotal)}</td>
            </tr>
        `).join("");

        invoiceSection.innerHTML = `
            <style>
    #invoiceCloseButton {
        position: fixed;
        top: 18px;
        right: 22px;
        z-index: 10000;
        width: 42px;
        height: 42px;
        border: none;
        border-radius: 50%;
        background: #111;
        color: #fff;
        font-size: 30px;
        line-height: 1;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    @media print {
        #invoiceCloseButton {
            display: none !important;
        }
    }
</style>

<button type="button" id="invoiceCloseButton"
        aria-label="Close invoice" title="Back to homepage">×</button>

<div class="invoice-top">
                <div>
                    <div class="invoice-brand">HIPSTER</div>
                    <div class="invoice-label">FASHION & LIFESTYLE</div>
                </div>
                <div class="invoice-heading">
                    <h2>INVOICE</h2>
                    <p><strong>Invoice:</strong> ${escapeHTML(invoiceNumber)}</p>
                    <p><strong>Date:</strong> ${escapeHTML(formattedDate)}</p>
                </div>
            </div>

            <div class="invoice-meta">
                <div class="invoice-info">
                    <h3>BILLED TO</h3>
                    <strong>${escapeHTML(customer.name || "Customer")}</strong>
                    <p>${escapeHTML(customer.phone || "")}</p>
                    <p>${escapeHTML(customer.email || "")}</p>
                </div>

                <div class="invoice-info">
                    <h3>DELIVERY ADDRESS</h3>
                    <strong>${escapeHTML(fullAddress || "Not provided")}</strong>
                    <p>Bangladesh</p>
                </div>

                <div class="invoice-info">
                    <h3>ORDER DETAILS</h3>
                    <strong>${escapeHTML(orderNumber)}</strong>
                    <p>Status: ${escapeHTML(orderStatus)}</p>
                </div>
            </div>

            <div class="invoice-table-wrap">
                <table class="invoice-table">
                    <thead>
                        <tr>
                            <th>PRODUCT</th>
                            <th>UNIT PRICE</th>
                            <th>QTY</th>
                            <th>AMOUNT</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                    </tbody>
                </table>
            </div>

            <div class="invoice-totals">
                <div class="invoice-total-row">
                    <span>Subtotal</span>
                    <strong>${formatPrice(subtotal)}</strong>
                </div>
                <div class="invoice-total-row">
                    <span>Delivery Charge</span>
                    <strong>${formatPrice(deliveryCharge)}</strong>
                </div>
                <div class="invoice-total-row invoice-grand-total">
                    <span>GRAND TOTAL</span>
                    <strong>${formatPrice(total)}</strong>
                </div>
            </div>

            <div class="invoice-payment">
                <span><strong>Payment:</strong> ${escapeHTML(paymentMethod)}</span>
                <span><strong>Order Status:</strong> ${escapeHTML(orderStatus)}</span>
            </div>

            <div class="invoice-thanks">
                <strong>THANK YOU FOR SHOPPING WITH HIPSTER!</strong>
                <p>This is your customer order invoice. Please keep it for your records.</p>
            </div>

            <div class="invoice-actions">
                <button type="button" class="invoice-action-btn" id="invoicePrintButton">
                    PRINT INVOICE
                </button>
                <button type="button" class="invoice-action-btn secondary" id="invoiceDownloadButton">
                    SAVE AS PDF
                </button>
            </div>
        `;

        document.body.classList.add("invoice-ready");

        document.getElementById("invoicePrintButton")
            ?.addEventListener("click", () => window.print());

        document.getElementById("invoiceDownloadButton")
            ?.addEventListener("click", () => window.print());

        document.getElementById("invoiceCloseButton")
    ?.addEventListener("click", () => {
        window.location.replace("index.html");
    });

window.scrollTo({ top: 0, behavior: "smooth" });
    }
    /* =====================================================
       SUBMIT ORDER
    ===================================================== */

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (submitButton.disabled) return;

        const cart = getCart();

        if (!cart.length) {
            showMessage("Your bag is empty.");
            return;
        }

        messageElement.style.display = "none";

        try {
            const formData = new FormData(form);

            const orderItems = prepareOrderItems(cart);

            const orderData = {
                customer: {
                    name: String(currentCustomer?.name || formData.get("name") || "").trim(),
                    phone: String(formData.get("phone") || "").trim(),
                    email: String(currentCustomer?.email || "").trim()
                },

                shippingAddress: {
                    address: String(
                        formData.get("address") || ""
                    ).trim(),

                    city: String(
                        formData.get("city") || ""
                    ).trim(),

                    area: String(
                        formData.get("area") || ""
                    ).trim(),

                    postalCode: String(
                        formData.get("postalCode") || ""
                    ).trim()
                },

                items: orderItems,

                reservationCartId: getReservationCartId(),
                paymentMethod: "cod"
            };

            if (
                !orderData.customer.name ||
                !orderData.customer.phone ||
                !orderData.shippingAddress.address ||
                !orderData.shippingAddress.city
            ) {
                throw new Error(
                    "Please complete all required customer and address fields."
                );
            }

            submitButton.disabled = true;
            submitButton.textContent = "PLACING YOUR ORDER...";

            const response = await fetch(API_URL, {
                method: "POST",

                headers: getCustomerAuthHeaders(),

                body: JSON.stringify(orderData)
            });

            const result = await response.json();

            if (!response.ok || result.success !== true) {
                throw new Error(
                    result.message || "Failed to place your order."
                );
            }

            /* =============================================
               ORDER SUCCESS
            ============================================= */

            /* SAVE LAST ORDER FOR TRACKING */

            if (result.order?.orderNumber && orderData.customer.phone) {
                localStorage.setItem(
                    "hipsterLastOrderTracking",
                    JSON.stringify({
                        orderNumber: result.order.orderNumber,
                        phone: orderData.customer.phone
                    })
                );
            }

            renderOrderInvoice(result.order || {}, orderData, cart);

            localStorage.removeItem("cart");
            localStorage.removeItem("hipsterReservationExpiresAt");
            localStorage.removeItem("hipsterCartId");

            showMessage(
                "Your order has been placed successfully! Order ID: " +
                (result.order?.orderNumber || result.order?._id || "Confirmed"),
                "success"
            );

            form.reset();

            form.querySelectorAll("input, textarea, button, select")
                .forEach(element => {
                    element.disabled = true;
                });

            submitButton.textContent = "ORDER PLACED";

        } catch (error) {
            console.error("Checkout error:", error);

            showMessage(
                error.message || "Something went wrong. Please try again."
            );

            submitButton.disabled = false;
            submitButton.textContent = "CONFIRM ORDER";
        }
    });

    /* =====================================================
       INITIALIZE
    ===================================================== */

    async function initializeCheckout() {
        try {
            if (!getCustomerToken()) {
                window.location.href = "login.html?redirect=checkout.html";
                return;
            }

            currentCustomer = await getCurrentCustomer();

            if (!currentCustomer || currentCustomer.role !== "CUSTOMER") {
                removeCustomerToken();
                window.location.href = "login.html?redirect=checkout.html";
                return;
            }

            const nameInput = document.getElementById("customerName");

            if (nameInput && !nameInput.value.trim()) {
                nameInput.value = currentCustomer.name || "";
            }

            renderCheckout();

            if (getCart().length) {
                submitButton.disabled = false;
            }

        } catch (error) {
            console.error("Customer verification failed:", error);

            showMessage(
                error.message ||
                "Unable to verify your account. Please try again."
            );

            // Keep the customer on checkout during temporary errors.
            submitButton.disabled = true;
        }
    }

    initializeCheckout();
});
