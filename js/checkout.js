/* =========================================================
   HIPSTER - CHECKOUT SYSTEM
   REAL PRODUCT DATA
   CASH ON DELIVERY
   ORDER API INTEGRATION
========================================================= */

(function () {
    "use strict";

    const API_URL = `${HIPSTER_API_BASE_URL}/orders`;

    const form = document.getElementById("checkoutForm");
    const checkoutLayout = document.getElementById("checkoutLayout");
    const emptyCheckout = document.getElementById("emptyCheckout");

    const checkoutItems = document.getElementById("checkoutItems");
    const checkoutSubtotal = document.getElementById("checkoutSubtotal");
    const checkoutTotal = document.getElementById("checkoutTotal");

    const checkoutMessage = document.getElementById("checkoutMessage");
    const confirmButton = document.getElementById("confirmOrderButton");

    let cart = [];
    let products = [];
    let preparedItems = [];
    let isSubmitting = false;

    const money = new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        maximumFractionDigits: 0
    });

    /* =====================================================
       GET CART
    ===================================================== */

    function getCart() {
        try {
            const savedCart = localStorage.getItem("cart");
            const parsedCart = JSON.parse(savedCart || "[]");

            return Array.isArray(parsedCart) ? parsedCart : [];

        } catch (error) {
            console.error("Cart loading error:", error);
            return [];
        }
    }

    /* =====================================================
       SHOW MESSAGE
    ===================================================== */

    function showMessage(message, type = "error") {
        checkoutMessage.textContent = message;

        checkoutMessage.style.color =
            type === "success" ? "green" : "red";
    }

    /* =====================================================
       GET PRODUCT COLOR NAME
    ===================================================== */

    function getColorName(color) {
        if (!color) return "";

        if (typeof color === "string") {
            return color.trim();
        }

        if (typeof color === "object") {
            return String(color.name || "").trim();
        }

        return "";
    }

    /* =====================================================
       LOAD REAL PRODUCTS
    ===================================================== */

    async function loadProducts() {
        if (typeof getProducts !== "function") {
            throw new Error("Product API function is unavailable.");
        }

        products = await getProducts();

        if (!Array.isArray(products)) {
            throw new Error("Could not load products.");
        }

        prepareCartItems();
        renderCheckout();
    }

    /* =====================================================
       PREPARE CART ITEMS
    ===================================================== */

    function prepareCartItems() {
        preparedItems = [];

        for (const cartItem of cart) {
            const product = products.find(item =>
                String(item._id) === String(cartItem.productId)
            );

            if (!product) {
                throw new Error(
                    `Product "${cartItem.name}" is unavailable. Please remove it from your bag and add it again.`
                );
            }

            const quantity = Number(cartItem.quantity);

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 99
            ) {
                throw new Error("Invalid product quantity.");
            }

            const productSize = String(cartItem.size || "").trim();

            if (
                productSize &&
                !(product.sizes || []).includes(productSize)
            ) {
                throw new Error(
                    `Selected size is no longer available for ${product.name}.`
                );
            }

            const colorName = getColorName(cartItem.color);

            let selectedColor = null;

            if (colorName) {
                selectedColor = (product.colors || []).find(color =>
                    String(color.name).toLowerCase() ===
                    colorName.toLowerCase()
                );

                if (!selectedColor) {
                    throw new Error(
                        `Selected color is no longer available for ${product.name}.`
                    );
                }
            }

            const price = Number(product.price);

            if (!Number.isFinite(price) || price < 0) {
                throw new Error(
                    `Invalid price for ${product.name}.`
                );
            }

            preparedItems.push({
                productId: String(product._id),
                name: product.name,
                slug: product.slug,
                sku: product.sku,
                image:
                    product.images?.[0] ||
                    cartItem.image ||
                    "",
                price: price,
                quantity: quantity,
                size: productSize,
                color: selectedColor
                    ? {
                        name: selectedColor.name,
                        hex: selectedColor.hex
                    }
                    : null,
                subtotal: price * quantity
            });
        }
    }

    /* =====================================================
       RENDER ORDER SUMMARY
    ===================================================== */

    function renderCheckout() {
        checkoutItems.innerHTML = "";

        let subtotal = 0;

        preparedItems.forEach(item => {
            subtotal += item.subtotal;

            const row = document.createElement("div");
            row.className = "checkout-summary-item";

            const details = document.createElement("div");
            details.style.display = "flex";
            details.style.alignItems = "center";
            details.style.gap = "12px";
            details.style.flex = "1";

            if (item.image) {
                const image = document.createElement("img");

                image.src = item.image;
                image.alt = item.name;
                image.style.width = "65px";
                image.style.height = "75px";
                image.style.objectFit = "cover";

                details.appendChild(image);
            }

            const info = document.createElement("div");

            const name = document.createElement("strong");
            name.textContent = item.name;

            const quantity = document.createElement("p");
            quantity.textContent = `Qty: ${item.quantity}`;

            quantity.style.margin = "5px 0";

            info.appendChild(name);
            info.appendChild(quantity);

            if (item.size) {
                const size = document.createElement("p");
                size.textContent = `Size: ${item.size}`;
                size.style.margin = "3px 0";
                info.appendChild(size);
            }

            if (item.color) {
                const color = document.createElement("p");
                color.textContent = `Color: ${item.color.name}`;
                color.style.margin = "3px 0";
                info.appendChild(color);
            }

            details.appendChild(info);

            const price = document.createElement("strong");
            price.textContent = money.format(item.subtotal);

            row.appendChild(details);
            row.appendChild(price);

            checkoutItems.appendChild(row);
        });

        checkoutSubtotal.textContent = money.format(subtotal);
        checkoutTotal.textContent = money.format(subtotal);
    }

    /* =====================================================
       EMPTY CART
    ===================================================== */

    function showEmptyCart() {
        checkoutLayout.style.display = "none";
        emptyCheckout.style.display = "block";
    }

    /* =====================================================
       PLACE ORDER
    ===================================================== */

    async function placeOrder(event) {
        event.preventDefault();

        if (isSubmitting) return;

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        if (!preparedItems.length) {
            showMessage("Your shopping bag is empty.");
            return;
        }

        const customer = {
            name: document.getElementById("customerName").value.trim(),
            phone: document.getElementById("customerPhone").value.trim(),
            email: document.getElementById("customerEmail").value.trim()
        };

        const shippingAddress = {
            address: document.getElementById("customerAddress").value.trim(),
            city: document.getElementById("customerCity").value.trim(),
            area: document.getElementById("customerArea").value.trim(),
            postalCode: document.getElementById("customerPostal").value.trim()
        };

        const orderItems = preparedItems.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            ...(item.size ? { size: item.size } : {}),
            ...(item.color ? { color: item.color } : {})
        }));

        const orderData = {
            customer,
            shippingAddress,
            items: orderItems
        };

        isSubmitting = true;
        confirmButton.disabled = true;
        confirmButton.textContent = "PROCESSING...";

        showMessage("Please wait. Your order is being placed.", "success");

        try {
            const result = await apiRequest(
                API_URL,
                {
                    method: "POST",
                    headers: getCustomerAuthHeaders(),
                    body: JSON.stringify(orderData)
                }
            );

            if (!result.success || !result.order) {
                throw new Error(
                    result.message || "Order could not be placed."
                );
            }

            const orderNumber = result.order.orderNumber;

            // CLEAR CART ONLY AFTER SUCCESS
            localStorage.removeItem("cart");

            showMessage(
                `Your order has been placed successfully! Order Number: ${orderNumber}`,
                "success"
            );

            form.style.display = "none";

            checkoutItems.innerHTML = "";

            const successHeading = document.createElement("h2");
            successHeading.textContent = "ORDER SUCCESSFUL";

            const successText = document.createElement("p");
            successText.textContent =
                `Thank you for shopping with HIPSTER. Your Order Number is ${orderNumber}.`;

            const homeLink = document.createElement("a");
            homeLink.href = "index.html";
            homeLink.textContent = "CONTINUE SHOPPING";

            homeLink.style.display = "inline-block";
            homeLink.style.marginTop = "20px";
            homeLink.style.fontWeight = "700";

            checkoutItems.appendChild(successHeading);
            checkoutItems.appendChild(successText);
            checkoutItems.appendChild(homeLink);

            checkoutSubtotal.textContent = money.format(0);
            checkoutTotal.textContent = money.format(0);

        } catch (error) {
            console.error("Checkout error:", error);

            showMessage(
                error.message || "Failed to place order. Please try again."
            );

            isSubmitting = false;
            confirmButton.disabled = false;
            confirmButton.textContent = "CONFIRM ORDER";
        }
    }

    /* =====================================================
       INITIALIZE CHECKOUT
    ===================================================== */

    async function initializeCheckout() {
        cart = getCart();

        if (!cart.length) {
            showEmptyCart();
            return;
        }

        try {
            confirmButton.disabled = true;
            confirmButton.textContent = "LOADING...";

            await loadProducts();

            confirmButton.disabled = false;
            confirmButton.textContent = "CONFIRM ORDER";

        } catch (error) {
            console.error("Checkout initialization error:", error);

            showMessage(error.message);

            confirmButton.disabled = true;
            confirmButton.textContent = "UNAVAILABLE";
        }
    }

    /* =====================================================
       EVENTS
    ===================================================== */

    form.addEventListener("submit", placeOrder);

    initializeCheckout();

})();