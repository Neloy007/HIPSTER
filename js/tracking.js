/* =====================================================
   HIPSTER - ACCOUNT ORDER HISTORY AND TRACKING
   Orders are loaded only through the authenticated
   customer account endpoint.
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    const loginUrl = "login.html?redirect=tracking.html";
    const message = document.getElementById("trackingMessage");
    const resultSection = document.getElementById("trackingResult");
    const ordersList = document.getElementById("ordersList");
    const ordersCount = document.getElementById("ordersCount");
    const ordersEmpty = document.getElementById("ordersEmpty");

    const statusSteps = [
        {
            id: "pending",
            title: "Order Pending",
            description: "Your order has been received and is waiting for confirmation."
        },
        {
            id: "confirmed",
            title: "Order Confirmed",
            description: "Your order has been confirmed by the HIPSTER team."
        },
        {
            id: "processing",
            title: "Processing",
            description: "Your order is being prepared."
        },
        {
            id: "shipped",
            title: "Shipped",
            description: "Your order has been shipped."
        },
        {
            id: "delivered",
            title: "Delivered",
            description: "Your order has been delivered successfully."
        }
    ];

    const allowedStatuses = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ];

    let customerOrders = [];

    function formatDate(value) {
        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleString("en-BD", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function formatMoney(value) {
        return "\u09F3" + Number(value || 0).toLocaleString("en-BD");
    }

    function safeText(value, fallback = "\u2014") {
        if (value === null || value === undefined || value === "") {
            return fallback;
        }

        return String(value);
    }

    function showMessage(text, type = "error") {
        message.textContent = text;
        message.className = "tracking-message " + type;
        message.hidden = false;
    }

    function hideMessage() {
        message.hidden = true;
        message.textContent = "";
    }

    function showLoginPrompt() {
        message.replaceChildren();
        message.className = "tracking-message tracking-login-prompt";

        const promptText = document.createElement("p");
        promptText.textContent = "Log in to manage your orders";

        const loginButton = document.createElement("a");
        loginButton.className = "tracking-login-button";
        loginButton.textContent = "LOG IN";
        loginButton.href = "account.html?redirect=tracking.html";

        message.append(promptText, loginButton);
        message.hidden = false;

        const accountName = document.getElementById("trackingAccountName");
        if (accountName) {
            accountName.hidden = true;
            accountName.textContent = "";
        }
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined && text !== null) {
            element.textContent = String(text);
        }

        return element;
    }

    function renderTimeline(status, order) {
        const timeline = document.getElementById("trackingTimeline");
        timeline.replaceChildren();

        const cancelled = status === "cancelled";

        const currentIndex = statusSteps.findIndex(
            step => step.id === status
        );

        if (cancelled) {
            const panel = createElement(
                "div",
                "tracking-cancelled-panel",
                "This order has been cancelled. Please contact HIPSTER support if you need assistance."
            );

            timeline.appendChild(panel);
        }

        statusSteps.forEach((step, index) => {

            const row = createElement("div", "tracking-step");

            const complete = !cancelled && index <= currentIndex;
            const current = !cancelled && index === currentIndex;

            if (complete) row.classList.add("is-complete");
            if (current) row.classList.add("is-current");

            const card = createElement("div", "tracking-step-card");

            const title = createElement(
                "div",
                "tracking-step-title",
                step.title
            );

            const description = createElement(
                "div",
                "tracking-step-description",
                step.description
            );

            const time = createElement("div", "tracking-step-time");

            if (step.id === "pending") {
                time.textContent = "Placed: " + formatDate(order.createdAt);
            } else if (current) {
                time.textContent = "Current order status";
            } else if (complete) {
                time.textContent = "Completed";
            } else {
                time.textContent = "Waiting for update";
            }

            card.append(title, description, time);

            const node = createElement(
                "div",
                "tracking-step-node",
                complete ? "\u2713" : String(index + 1)
            );

            row.append(card, node);

            if (current) {
                const truck = createElement(
                    "div",
                    "tracking-truck",
                    "\u{1F69A}"
                );

                row.appendChild(truck);
            }

            timeline.appendChild(row);
        });

        const progressText =
            document.getElementById("trackingProgressText");

        if (cancelled) {
            progressText.textContent = "This order is cancelled.";
        } else if (status === "delivered") {
            progressText.textContent = "Your order has been delivered.";
        } else {
            progressText.textContent =
                "Current stage: " +
                statusSteps[Math.max(0, currentIndex)].title;
        }
    }

    function renderItems(items) {
        const container = document.getElementById("trackingItems");
        container.replaceChildren();

        const closeButton = createElement("button", "tracking-details-close", "×");
        closeButton.type = "button";
        closeButton.setAttribute("aria-label", "Close order details");
        closeButton.title = "Close details";

        closeButton.addEventListener("click", () => {
            container.hidden = true;

            const toggleButton = container.parentElement?.querySelector(".tracking-action-secondary");
            if (toggleButton) {
                toggleButton.textContent = "VIEW DETAILS";
            }
        });

        container.appendChild(closeButton);

        if (!Array.isArray(items) || !items.length) {
            container.appendChild(
                createElement("p", "", "No item details available.")
            );
            return;
        }

        items.forEach(item => {

            const row = createElement("div", "tracking-item");
            const info = createElement("div", "tracking-item-info");

            if (item.image) {
                const image = document.createElement("img");
                image.src = item.image;
                image.alt = safeText(item.name, "Product");
                image.loading = "lazy";
                image.onerror = () => {
                    image.style.display = "none";
                };

                info.appendChild(image);
            }

            const details = document.createElement("div");

            const name = createElement(
                "div",
                "tracking-item-name",
                safeText(item.name, "Product")
            );

            const meta = createElement("div", "tracking-item-meta");
            const options = [];

            if (item.size) options.push("Size: " + item.size);
            if (item.color) options.push("Color: " + item.color);

            options.push("Qty: " + safeText(item.quantity, "1"));

            meta.textContent = options.join(" \u00B7 ");

            details.append(name, meta);
            info.appendChild(details);

            const price = createElement(
                "div",
                "tracking-item-price",
                formatMoney(item.subtotal)
            );

            row.append(info, price);
            container.appendChild(row);
        });
    }

    function renderOrder(order) {

        const status = String(order.status || "pending").toLowerCase();

        if (!allowedStatuses.includes(status)) {
            throw new Error("This order has an unsupported status.");
        }

        document.getElementById("resultOrderNumber").textContent =
            safeText(order.orderNumber);

        document.getElementById("resultCustomer").textContent =
            safeText(order.customer?.name);

        document.getElementById("resultCreated").textContent =
            formatDate(order.createdAt);

        document.getElementById("resultUpdated").textContent =
            formatDate(order.updatedAt);

        const statusPill = document.getElementById("resultStatus");

        statusPill.textContent = status.toUpperCase();
        statusPill.classList.toggle("is-cancelled", status === "cancelled");

        document.getElementById("resultPayment").textContent =
            safeText(order.paymentMethod, "Cash on Delivery").toUpperCase();

        document.getElementById("resultSubtotal").textContent =
            formatMoney(order.subtotal);

        document.getElementById("resultDelivery").textContent =
            formatMoney(order.deliveryCharge);

        document.getElementById("resultTotal").textContent =
            formatMoney(order.total);

        renderTimeline(status, order);
        renderItems(order.items);

        resultSection.hidden = false;
    }

    function renderOrderDetails(order, container) {
        container.replaceChildren();

        const closeButton = createElement("button", "tracking-details-close", "×");
        closeButton.type = "button";
        closeButton.setAttribute("aria-label", "Close order details");
        closeButton.title = "Close details";

        closeButton.addEventListener("click", () => {
            container.hidden = true;

            const toggleButton = container.parentElement?.querySelector(".tracking-action-secondary");
            if (toggleButton) {
                toggleButton.textContent = "VIEW DETAILS";
            }
        });

        container.appendChild(closeButton);

        const customer = order.customer || {};
        const address = order.shippingAddress || {};
        const items = Array.isArray(order.items) ? order.items : [];

        const addSection = (title) => {
            const section = createElement("section", "tracking-detail-section");
            section.appendChild(createElement("h3", "tracking-detail-heading", title));
            container.appendChild(section);
            return section;
        };

        const addInfo = (parent, label, value) => {
            const field = createElement("div", "tracking-detail-field");
            field.appendChild(createElement("span", "", label));
            field.appendChild(createElement("strong", "", safeText(value, "Not provided")));
            parent.appendChild(field);
        };

        const customerSection = addSection("CUSTOMER INFORMATION");
        const customerGrid = createElement("div", "tracking-detail-grid");

        addInfo(customerGrid, "Customer Name", customer.name);
        addInfo(customerGrid, "Phone", customer.phone);
        addInfo(customerGrid, "Email", customer.email);

        customerSection.appendChild(customerGrid);

        const addressSection = addSection("DELIVERY ADDRESS");
        const fullAddress = [
            address.address,
            address.area,
            address.city,
            address.postalCode
        ].filter(Boolean).join(", ");

        addressSection.appendChild(
            createElement("p", "tracking-detail-address", safeText(fullAddress))
        );

        const itemSection = addSection("PRODUCT DETAILS");

        if (!items.length) {
            itemSection.appendChild(
                createElement("p", "", "No item details available.")
            );
        }

        items.forEach(item => {
            const row = createElement("div", "tracking-detail-product");

            if (item.image) {
                const image = document.createElement("img");
                image.src = item.image;
                image.alt = safeText(item.name, "Product");
                image.loading = "lazy";
                image.onerror = () => {
                    image.style.display = "none";
                };
                row.appendChild(image);
            }

            const info = createElement("div", "tracking-detail-product-info");
            info.appendChild(
                createElement("strong", "tracking-detail-product-name", safeText(item.name, "Product"))
            );

            const color = typeof item.color === "object"
                ? item.color?.name
                : item.color;

            const options = [
                item.size ? "Size: " + item.size : "",
                color ? "Color: " + color : "",
                "Quantity: " + safeText(item.quantity, "1")
            ].filter(Boolean);

            info.appendChild(
                createElement("p", "tracking-detail-product-options", options.join(" / "))
            );

            const unitPrice = Number(item.price || 0);
            const quantity = Number(item.quantity || 1);
            const lineTotal = Number(item.subtotal ?? unitPrice * quantity);

            info.appendChild(
                createElement(
                    "p",
                    "tracking-detail-unit-price",
                    formatMoney(unitPrice) + " × " + quantity
                )
            );

            row.appendChild(info);

            row.appendChild(
                createElement("strong", "tracking-detail-line-total", formatMoney(lineTotal))
            );

            itemSection.appendChild(row);
        });

        const orderSection = addSection("ORDER INFORMATION");
        const orderGrid = createElement("div", "tracking-detail-grid");

        addInfo(orderGrid, "Order Number", order.orderNumber);
        addInfo(orderGrid, "Order Date", formatDate(order.createdAt));
        addInfo(orderGrid, "Last Updated", formatDate(order.updatedAt));
        addInfo(orderGrid, "Order Status", String(order.status || "pending").toUpperCase());
        addInfo(orderGrid, "Payment Method", String(order.paymentMethod || "COD").replace(/[_-]/g, " ").toUpperCase());
        const displayedPaymentStatus =
            String(order.status || "").toLowerCase() === "delivered"
                ? "PAID"
                : String(order.paymentStatus || "pending").replace(/[_-]/g, " ").toUpperCase();

        addInfo(orderGrid, "Payment Status", displayedPaymentStatus);

        orderSection.appendChild(orderGrid);

        const totalsSection = addSection("PAYMENT SUMMARY");
        const subtotal = Number(order.subtotal || 0);
        const delivery = Number(order.deliveryCharge || 0);
        const total = Number(order.total ?? subtotal + delivery);

        const addTotal = (label, amount, className = "") => {
            const row = createElement("div", "tracking-detail-total-row " + className);
            row.appendChild(createElement("span", "", label));
            row.appendChild(createElement("strong", "", formatMoney(amount)));
            totalsSection.appendChild(row);
        };

        addTotal("Subtotal", subtotal);
        addTotal("Delivery Charge", delivery);
        addTotal("Grand Total", total, "is-grand-total");
    }
    function renderOrderList(orders) {
        ordersList.replaceChildren();

        ordersCount.textContent =
            orders.length + (orders.length === 1 ? " ORDER" : " ORDERS");

        ordersEmpty.hidden = orders.length !== 0;

        if (!orders.length) {
            resultSection.hidden = true;
            return;
        }

        orders.forEach(order => {

            const status = String(order.status || "pending").toLowerCase();

            const card = createElement("article", "tracking-order-card");

            const top = createElement("div", "tracking-order-card-top");
            const numberArea = document.createElement("div");

            numberArea.appendChild(
                createElement("span", "tracking-small-label", "ORDER NUMBER")
            );

            numberArea.appendChild(
                createElement(
                    "strong",
                    "tracking-history-number",
                    safeText(order.orderNumber)
                )
            );

            const pill = createElement(
                "span",
                "tracking-status-pill tracking-history-status",
                status.toUpperCase()
            );

            pill.classList.toggle("is-cancelled", status === "cancelled");

            top.append(numberArea, pill);

            const meta = createElement("div", "tracking-history-meta");

            meta.appendChild(
                createElement("span", "", "Placed: " + formatDate(order.createdAt))
            );

            meta.appendChild(
                createElement("strong", "", formatMoney(order.total))
            );

            const actions = createElement("div", "tracking-order-actions");

            const trackButton = createElement(
                "button",
                "tracking-action-primary",
                "TRACK ORDER"
            );

            trackButton.type = "button";

            trackButton.addEventListener("click", () => {
                try {
                    renderOrder(order);

                    resultSection.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                } catch (error) {
                    showMessage(error.message || "Unable to display this order.");
                }
            });

            const detailsButton = createElement(
                "button",
                "tracking-action-secondary",
                "VIEW DETAILS"
            );

            detailsButton.type = "button";

            const details = createElement(
                "div",
                "tracking-history-details"
            );

            details.hidden = true;

            renderOrderDetails(order, details);

            detailsButton.addEventListener("click", () => {
                details.hidden = !details.hidden;

                detailsButton.textContent =
                    details.hidden ? "VIEW DETAILS" : "HIDE DETAILS";
            });

            actions.append(trackButton, detailsButton);

            card.append(top, meta, actions, details);
            ordersList.appendChild(card);
        });
    }

    async function loadCustomerOrders() {

        hideMessage();

        if (
            typeof getCustomerToken !== "function" ||
            typeof getCurrentCustomer !== "function" ||
            typeof getCustomerAuthHeaders !== "function" ||
            typeof HIPSTER_API_BASE_URL === "undefined"
        ) {
            showMessage("Customer authentication could not be initialized.");
            return;
        }

        if (!getCustomerToken()) {
            showLoginPrompt();
            return;
        }

        try {

            const customer = await getCurrentCustomer();

            if (!customer || customer.role !== "CUSTOMER") {
                showLoginPrompt();
                return;
            }

            const accountName = document.getElementById("trackingAccountName");

            if (accountName) {
                accountName.textContent =
                    customer.name ||
                    customer.fullName ||
                    customer.email ||
                    "My Account";

                accountName.hidden = false;
            }

            const response = await fetch(
                HIPSTER_API_BASE_URL + "/orders/my",
                {
                    method: "GET",
                    headers: getCustomerAuthHeaders()
                }
            );

            let data;

            try {
                data = await response.json();
            } catch (error) {
                throw new Error("The server returned an invalid response.");
            }

            if (response.status === 401 || response.status === 403) {
                removeCustomerToken();
                showLoginPrompt();
                return;
            }

            if (!response.ok || data.success !== true) {
                throw new Error(
                    data.message || "Unable to load your orders."
                );
            }

            customerOrders = Array.isArray(data.orders)
                ? data.orders
                : (Array.isArray(data.data?.orders) ? data.data.orders : []);

            renderOrderList(customerOrders);

            if (customerOrders.length) {
                renderOrder(customerOrders[0]);
            }

        } catch (error) {
            console.error("All Orders loading error:", error);

            showMessage(
                error.message || "Unable to load your orders. Please try again."
            );
        }
    }

    loadCustomerOrders();

});