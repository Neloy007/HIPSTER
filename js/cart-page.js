
/* =========================================================
   HIPSTER - SHOPPING BAG PAGE
   REAL CART DATA FROM LOCAL STORAGE
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    renderCartPage();
    initializeReservationCountdown();

    document.addEventListener("hipsterStockReservationUpdated", () => {
        updateReservationCountdown();
    });

    const cartItems = document.getElementById("cartItems");

    cartItems.addEventListener("click", handleCartActions);
document.getElementById("checkoutButton")
    .addEventListener("click", () => {
        const cart = getCart();

        if (!cart.length) {
            alert("Your bag is empty.");
            return;
        }

        if (!getCustomerToken()) {
            window.location.href =
                "login.html?redirect=checkout.html";
            return;
        }

        window.location.href = "checkout.html";
    });
});


/* =========================================================
   GET CART
========================================================= */

/* =========================================================
   STOCK RESERVATION COUNTDOWN
========================================================= */

let reservationCountdownInterval = null;

function initializeReservationCountdown() {
    updateReservationCountdown();

    if (reservationCountdownInterval) {
        clearInterval(reservationCountdownInterval);
    }

    reservationCountdownInterval = setInterval(
        updateReservationCountdown,
        1000
    );
}

function updateReservationCountdown() {
    const container = document.getElementById("reservationCountdown");
    const label = document.getElementById("reservationCountdownLabel");
    const time = document.getElementById("reservationCountdownTime");

    if (!container || !label || !time) return;

    const cart = getCart();
    const expiresAt = localStorage.getItem("hipsterReservationExpiresAt");

    if (!cart.length || !expiresAt) {
        container.style.display = "none";
        return;
    }

    const expiryTime = Date.parse(expiresAt);

    if (Number.isNaN(expiryTime)) {
        container.style.display = "none";
        return;
    }

    const remainingSeconds = Math.max(
        0,
        Math.ceil((expiryTime - Date.now()) / 1000)
    );

    container.style.display = "block";

    if (remainingSeconds <= 0) {
        label.textContent = "Your stock reservation has expired.";
        time.textContent = "00:00";
        time.style.color = "#b00020";
        return;
    }

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    label.textContent = "Your items are reserved for";
    time.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");

    time.style.color = "inherit";
}

function getCart() {
    try {
        const cart = JSON.parse(localStorage.getItem("cart"));
        return Array.isArray(cart) ? cart : [];
    } catch (error) {
        return [];
    }
}


/* =========================================================
   SAVE CART
========================================================= */

function saveCart(cart) {
    localStorage.setItem("cart", JSON.stringify(cart));
}


/* =========================================================
   PRICE FORMAT
========================================================= */

function formatPrice(price) {
    return "\u09F3" + (Number(price) || 0).toLocaleString("en-BD");
}


/* =========================================================
   RENDER CART PAGE
========================================================= */

function renderCartPage() {
    const cart = getCart();

    const cartItems = document.getElementById("cartItems");
    const cartLayout = document.getElementById("cartLayout");
    const emptyCart = document.getElementById("emptyCart");

    const subtotalElement = document.getElementById("cartSubtotal");
    const totalElement = document.getElementById("cartTotal");
    const subtitle = document.getElementById("cartSubtitle");

    if (!cart.length) {
        cartLayout.style.display = "none";
        emptyCart.style.display = "block";

        subtotalElement.textContent = formatPrice(0);
        totalElement.textContent = formatPrice(0);
        subtitle.textContent = "Your bag is currently empty.";

        return;
    }

    cartLayout.style.display = "grid";
    emptyCart.style.display = "none";

    let subtotal = 0;
    let totalQuantity = 0;

    cartItems.innerHTML = cart.map((item, index) => {
        const price = Number(item.price) || 0;
        const quantity = Math.max(1, Number(item.quantity) || 1);

        subtotal += price * quantity;
        totalQuantity += quantity;

        const image = item.image || "";

        return `
            <article class="cart-item" data-index="${index}">

                <img
                    src="${escapeHTML(image)}"
                    alt="${escapeHTML(item.name || "Product")}"
                    onerror="this.style.visibility='hidden'"
                >

                <div class="item-info">

                    <h3>${escapeHTML(item.name || "Product")}</h3>

                    ${item.size ? `
                        <p>Size: ${escapeHTML(item.size)}</p>
                    ` : ""}

                    ${item.color ? `
                        <p>Color: ${escapeHTML(item.color)}</p>
                    ` : ""}

                    <div class="quantity-control">
                        <button data-action="decrease" data-index="${index}" aria-label="Decrease quantity">&#8722;</button>

                        <span>${quantity}</span>

                        <button data-action="increase" data-index="${index}" aria-label="Increase quantity">+</button>
                    </div>

                    <button
                        class="remove-item"
                        data-action="remove"
                        data-index="${index}"
                    >
                        Remove
                    </button>

                </div>

                <div class="item-price">
                    ${formatPrice(price * quantity)}
                </div>

            </article>
        `;
    }).join("");

    subtotalElement.textContent = formatPrice(subtotal);
    totalElement.textContent = formatPrice(subtotal);

    subtitle.textContent =
        `${totalQuantity} item${totalQuantity === 1 ? "" : "s"} in your bag`;
}


let isCartActionPending = false;

/* =========================================================
   CART ACTIONS
========================================================= */

async function handleCartActions(event) {
    if (isCartActionPending) return;

    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const index = Number(button.dataset.index);

    const previousCart = getCart();

    if (!Number.isInteger(index) || !previousCart[index]) return;
    if (!["increase", "decrease", "remove"].includes(action)) return;

    if (typeof syncStockReservations !== "function") {
        alert("Stock reservation service is unavailable. Please refresh the page.");
        return;
    }

    const candidateCart = previousCart.map(item => ({ ...item }));

    if (action === "increase") {
        const nextQuantity = (Number(candidateCart[index].quantity) || 1) + 1;

        if (nextQuantity > 99) {
            alert("Maximum quantity per product is 99.");
            return;
        }

        candidateCart[index].quantity = nextQuantity;
    }

    if (action === "decrease") {
        candidateCart[index].quantity =
            (Number(candidateCart[index].quantity) || 1) - 1;

        if (candidateCart[index].quantity <= 0) {
            candidateCart.splice(index, 1);
        }
    }

    if (action === "remove") {
        candidateCart.splice(index, 1);
    }

    isCartActionPending = true;

    // Update the Bag immediately without waiting for the server.
    saveCart(candidateCart);
    renderCartPage();

    try {
        await syncStockReservations(candidateCart);

        // The server has released this cart's reservations.
        // Remove its ID only after successful synchronization.
        if (candidateCart.length === 0) {
            localStorage.removeItem("hipsterCartId");
        }

        document.dispatchEvent(
            new CustomEvent("hipsterStockReservationUpdated")
        );

    } catch (error) {
        console.error("Cart update failed:", error);

        // Restore the previous Bag if server synchronization fails.
        saveCart(previousCart);
        renderCartPage();

        alert(error.message || "Could not update your bag. Please try again.");

    } finally {
        isCartActionPending = false;
    }
}
/* =========================================================
   HTML ESCAPE
========================================================= */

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






