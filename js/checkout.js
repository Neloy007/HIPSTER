
/* =========================================================
   HIPSTER - CHECKOUT SYSTEM
   REAL BACKEND ORDER API
   CASH ON DELIVERY
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "https://hipster-iota.vercel.app/api/orders";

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

            localStorage.removeItem("cart");

            showMessage(
                "Your order has been placed successfully! Order ID: " +
                (result.order?._id || "Confirmed"),
                "success"
            );

            itemsContainer.innerHTML =
                "<h3>Order placed successfully!</h3>";

            subtotalElement.textContent = formatPrice(0);
            totalElement.textContent = formatPrice(0);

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
                "Please sign in again to continue checkout."
            );

            submitButton.disabled = true;

            setTimeout(() => {
                window.location.href =
                    "login.html?redirect=checkout.html";
            }, 1200);
        }
    }

    initializeCheckout();
});