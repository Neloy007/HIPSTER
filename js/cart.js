
/* =========================================================
   HIPSTER - CART SYSTEM
   FULL QUICK VIEW CARD TO BAG ANIMATION
   ADDED TO BAG SUCCESS TOAST
========================================================= */

(function () {
    "use strict";

    const CART_KEY = "cart";
    const ANIMATION_DURATION = 850;

    let isAnimating = false;
    let isAddingToBag = false;
    let activeAnimation = null;
    let animationTimer = null;
    let activeAnimationElement = null;

    /* =====================================================
       CART STORAGE
    ===================================================== */

    function getCart() {
        try {
            const cart = JSON.parse(localStorage.getItem(CART_KEY));
            return Array.isArray(cart) ? cart : [];
        } catch (error) {
            console.error("Cart loading error:", error);
            return [];
        }
    }

    function saveCart(cart) {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
        updateBagCount();
    }

    /* =====================================================
       BAG COUNT
    ===================================================== */

    function updateBagCount() {
        const cart = getCart();

        const total = cart.length;

        document.querySelectorAll(".cart-count, #cartCount")
            .forEach(element => {
                element.textContent = total;
                element.style.display = total > 0 ? "flex" : "";
            });

        if (typeof window.updateCartCount === "function") {
            try {
                window.updateCartCount();
            } catch (error) {
                console.warn("External cart count update skipped.");
            }
        }
    }

    /* =====================================================
       STYLES
    ===================================================== */

    function addBagStyles() {
        if (document.getElementById("hipsterBagAnimationStyles")) {
            return;
        }

        const style = document.createElement("style");
        style.id = "hipsterBagAnimationStyles";

        style.textContent = `
            #hipsterBagToast {
                position: fixed;
                top: 90px;
                right: 25px;
                z-index: 9999999;
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 15px 22px;
                background: #ffffff;
                color: #171717;
                border: 1px solid #e8e8e8;
                border-radius: 12px;
                box-shadow: 0 12px 40px rgba(0,0,0,.15);
                font-size: 14px;
                font-weight: 600;
                opacity: 0;
                visibility: hidden;
                transform: translateY(-15px) scale(.95);
                pointer-events: none;
                transition:
                    opacity .3s ease,
                    transform .3s ease,
                    visibility .3s ease;
            }

            #hipsterBagToast.show {
                opacity: 1;
                visibility: visible;
                transform: translateY(0) scale(1);
            }

            #hipsterBagToast .success-icon {
                width: 25px;
                height: 25px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #ffffff;
                background: #16a34a;
                border-radius: 50%;
                font-size: 16px;
                font-weight: 800;
            }

            #bagButton.hipster-bag-bounce {
                animation: hipsterBagBounce .45s ease;
            }

            @keyframes hipsterBagBounce {
                0%   { transform: scale(1); }
                35%  { transform: scale(1.22); }
                65%  { transform: scale(.92); }
                100% { transform: scale(1); }
            }

            @media (max-width: 600px) {
                #hipsterBagToast {
                    right: 12px;
                    top: 75px;
                }
            }
        `;

        document.head.appendChild(style);
    }

    /* =====================================================
       SUCCESS NOTIFICATION
    ===================================================== */

    function showAddedToBagToast() {
        let toast = document.getElementById("hipsterBagToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "hipsterBagToast";

            toast.innerHTML = `
                <span class="success-icon">&#10003;</span>
                <span>Added to Bag</span>
            `;

            document.body.appendChild(toast);
        }

        clearTimeout(toast.hideTimer);

        toast.classList.remove("show");

        void toast.offsetWidth;

        toast.classList.add("show");

        toast.hideTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 2500);
    }

    /* =====================================================
       BAG FEEDBACK
    ===================================================== */

    function animateBagFeedback() {
        const bagButton = document.getElementById("bagButton");
    const quickViewAddButton = root?.querySelector(".quick-view-add");

        if (!bagButton) return;

        bagButton.classList.remove("hipster-bag-bounce");

        void bagButton.offsetWidth;

        bagButton.classList.add("hipster-bag-bounce");

        setTimeout(() => {
            bagButton.classList.remove("hipster-bag-bounce");
        }, 500);
    }

    /* =====================================================
       NOTIFY QUICK VIEW
    ===================================================== */

    function notifyAnimationFinished() {
        document.dispatchEvent(
            new CustomEvent("hipsterCartAnimationFinished")
        );
    }

    /* =====================================================
       CLOSE QUICK VIEW
    ===================================================== */

    function closeQuickView() {
        if (typeof window.closeProductQuickView === "function") {
            try {
                window.closeProductQuickView();
                return;
            } catch (error) {
                console.warn("Quick View close fallback used.");
            }
        }

        const root = document.getElementById("hipsterQuickView");

        if (root) {
            root.classList.remove("active", "show", "open");
            root.style.display = "none";
        }

        document.body.classList.remove("quick-view-open");
    }

    /* =====================================================
       FINISH ANIMATION
    ===================================================== */

    function finishAnimation(showSuccess = true) {
    if (animationTimer) {
        clearTimeout(animationTimer);
        animationTimer = null;
    }

    if (activeAnimation) {
        try {
            activeAnimation.cancel();
        } catch (error) {}

        activeAnimation = null;
    }

    if (activeAnimationElement) {
        activeAnimationElement.remove();
        activeAnimationElement = null;
    }

    const root = document.getElementById("hipsterQuickView");
    const backdrop = root?.querySelector(".quick-view-backdrop");

    if (backdrop) {
        backdrop.style.opacity = "";
        backdrop.style.transition = "";
    }

    if (root) {
        root.style.pointerEvents = "";
    }

    closeQuickView();

    isAnimating = false;

    if (showSuccess) {
        showAddedToBagToast();
    }

    notifyAnimationFinished();
}


/* =====================================================
   PRODUCT IMAGE TO BAG ANIMATION
===================================================== */

function animateCardToBag(showSuccess = false) {
    isAnimating = true;

    const root = document.getElementById("hipsterQuickView");
    const image = document.getElementById("quickViewMainImage");
    const backdrop = root?.querySelector(".quick-view-backdrop");
    const bagButton = document.getElementById("bagButton");
    const quickViewAddButton = root?.querySelector(".quick-view-add");

    if (
        !root ||
        !image ||
        !image.src ||
        !bagButton ||
        typeof image.animate !== "function"
    ) {
        finishAnimation(showSuccess);
        return;
    }

    const imageRect = image.getBoundingClientRect();
    const bagRect = bagButton.getBoundingClientRect();

    if (!imageRect.width || !imageRect.height || !bagRect.width) {
        finishAnimation(showSuccess);
        return;
    }

    const clone = image.cloneNode(true);

    const startX = imageRect.left + imageRect.width / 2;
    const startY = imageRect.top + imageRect.height / 2;

    const endX = bagRect.left + bagRect.width / 2;
    const endY = bagRect.top + bagRect.height / 2;

    const moveX = endX - startX;
    const moveY = endY - startY;

    const imageStyle = getComputedStyle(image);

    Object.assign(clone.style, {
        position: "fixed",
        left: `${imageRect.left}px`,
        top: `${imageRect.top}px`,
        width: `${imageRect.width}px`,
        height: `${imageRect.height}px`,
        maxWidth: "none",
        maxHeight: "none",
        margin: "0",
        objectFit: imageStyle.objectFit,
        borderRadius: imageStyle.borderRadius,
        zIndex: "10000000",
        pointerEvents: "none",
        transformOrigin: "center center",
        willChange: "transform, opacity"
    });

    document.body.appendChild(clone);
    activeAnimationElement = clone;

    // Hide the Quick View ADD TO BAG button immediately.
    if (quickViewAddButton) {
        quickViewAddButton.style.visibility = "hidden";
    }

    root.style.pointerEvents = "none";

    if (backdrop) {
        backdrop.style.transition = "opacity 650ms ease";
        backdrop.style.opacity = "0";
    }

    try {
        activeAnimation = clone.animate(
            [
                {
                    transform: "translate3d(0,0,0) scale(1)",
                    opacity: 1
                },
                {
                    transform:
                        `translate3d(${moveX * 0.55}px, ${moveY * 0.55}px, 0) scale(.55)`,
                    opacity: 0.9,
                    offset: 0.55
                },
                {
                    transform:
                        `translate3d(${moveX}px, ${moveY}px, 0) scale(.08)`,
                    opacity: 0
                }
            ],
            {
                duration: 750,
                easing: "cubic-bezier(.22,.75,.35,1)",
                fill: "forwards"
            }
        );

        animationTimer = setTimeout(() => {
            finishAnimation(showSuccess);
        }, 1000);

        activeAnimation.onfinish = () => {
            finishAnimation(showSuccess);
        };

    } catch (error) {
        console.error("Image to Bag animation error:", error);
        finishAnimation(showSuccess);
    }
}

    /* =====================================================
       ADD PRODUCT TO BAG
    ===================================================== */

    async function addToBag(product, quantity = 1, size = "", color = "", imageElement = null) {
        if (isAnimating || isAddingToBag) {
            return false;
        }

        if (!product) {
            console.error("Product not found.");
            return false;
        }

        const productId = String(product._id || product.id || "");

        if (!/^[a-f\d]{24}$/i.test(productId)) {
            alert("Invalid product ID. Please refresh the page and try again.");
            return false;
        }

        const safeQuantity = Number(quantity);

        if (!Number.isInteger(safeQuantity) || safeQuantity < 1 || safeQuantity > 99) {
            alert("Please select a valid quantity (1â€“99).");
            return false;
        }

        const price = Number(product.price) || 0;

        let image = "";

        if (imageElement && imageElement.src) {
            image = imageElement.src;
        } else if (Array.isArray(product.images) && product.images.length) {
            const firstImage = product.images[0];

            image = typeof firstImage === "string"
                ? firstImage
                : firstImage?.url || "";
        } else {
            image = product.image || product.imageUrl || "";
        }

        const previousCart = getCart();
        const candidateCart = previousCart.map(item => ({ ...item }));

        const existingItem = candidateCart.find(item =>
            String(item.productId) === productId &&
            String(item.size || "") === String(size || "") &&
            String(item.color || "") === String(color || "")
        );

        if (existingItem) {
            existingItem.quantity =
                (Number(existingItem.quantity) || 0) + safeQuantity;
        } else {
            candidateCart.push({
                productId: productId,
                name: product.name || "Product",
                price: price,
                image: image,
                quantity: safeQuantity,
                size: size || "",
                color: color || ""
            });
        }

        if (candidateCart.some(item =>
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) < 1 ||
            Number(item.quantity) > 99
        )) {
            alert("Maximum quantity per product is 99.");
            return false;
        }

        isAddingToBag = true;
        let reservationSynced = false;

        try {
            // Start a fresh reservation ID when adding to an empty bag.
            // Never reuse an ID that may already belong to a previous order.
            if (previousCart.length === 0) {
                localStorage.removeItem("hipsterCartId");
                localStorage.removeItem("hipsterReservationExpiresAt");
            }

            // Update the local bag immediately.
            saveCart(candidateCart);

            // Show success immediately.
            showAddedToBagToast();
            closeQuickView();


            // Confirm stock reservation.
            await syncStockReservations(candidateCart);
            reservationSynced = true;

            document.dispatchEvent(
                new CustomEvent("hipsterStockReservationUpdated")
            );

            return true;

        } catch (error) {
            console.error("Add to Bag failed:", error);

            if (reservationSynced) {
                try {
                    await syncStockReservations(previousCart);
                } catch (rollbackError) {
                    console.error("Reservation rollback failed:", rollbackError);
                }
            }

            // Restore the previous local bag if reservation fails.
            saveCart(previousCart);

            alert(error.message || "Could not add this product. Please try again.");
            return false;

        } finally {
            isAddingToBag = false;
        }
    }    /* =====================================================
       INITIALIZE
    ===================================================== */

    function initializeCart() {
        addBagStyles();
        updateBagCount();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeCart);
    } else {
        initializeCart();
    }

    /* =====================================================
       GLOBAL CART API
    ===================================================== */

    window.HIPSTER_CART = {
        getCart: getCart,
        saveCart: saveCart,
        updateBagCount: updateBagCount,
        addToBag: addToBag
    };

})();








