
/* =========================================================
   HIPSTER - SHOPPING BAG PAGE
   REAL CART DATA FROM LOCAL STORAGE
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    renderCartPage();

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
    return "৳" + (Number(price) || 0).toLocaleString("en-BD");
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
                        <button data-action="decrease" data-index="${index}" aria-label="Decrease quantity">−</button>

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


/* =========================================================
   CART ACTIONS
========================================================= */

function handleCartActions(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const index = Number(button.dataset.index);

    const cart = getCart();

    if (!Number.isInteger(index) || !cart[index]) return;

    if (action === "increase") {
        cart[index].quantity =
            (Number(cart[index].quantity) || 1) + 1;
    }

    if (action === "decrease") {
        cart[index].quantity =
            (Number(cart[index].quantity) || 1) - 1;

        if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
        }
    }

    if (action === "remove") {
        cart.splice(index, 1);
    }

    saveCart(cart);
    renderCartPage();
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
