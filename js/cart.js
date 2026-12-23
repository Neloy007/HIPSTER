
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
    let activeAnimation = null;
    let animationTimer = null;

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

        const total = cart.reduce((sum, item) => {
            return sum + (Number(item.quantity) || 0);
        }, 0);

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
                <span class="success-icon">✓</span>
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

        const root = document.getElementById("hipsterQuickView");
        const card = root?.querySelector(".quick-view-modal");
        const backdrop = root?.querySelector(".quick-view-backdrop");

        if (card) {
            card.style.transform = "";
            card.style.opacity = "";
            card.style.filter = "";
            card.style.transformOrigin = "";
            card.style.willChange = "";
        }

        if (backdrop) {
            backdrop.style.opacity = "";
            backdrop.style.transition = "";
        }

        if (root) {
            root.style.pointerEvents = "";
        }

        closeQuickView();

        isAnimating = false;

        animateBagFeedback();

        if (showSuccess) {
            showAddedToBagToast();
        }

        notifyAnimationFinished();
    }

    /* =====================================================
       FULL CARD TO BAG ANIMATION
    ===================================================== */

    function animateCardToBag() {
        const root = document.getElementById("hipsterQuickView");
        const card = root?.querySelector(".quick-view-modal");
        const backdrop = root?.querySelector(".quick-view-backdrop");
        const bagButton = document.getElementById("bagButton");

        if (!root || !card || !bagButton) {
            finishAnimation(true);
            return;
        }

        const cardRect = card.getBoundingClientRect();
        const bagRect = bagButton.getBoundingClientRect();

        if (!cardRect.width || !cardRect.height || !bagRect.width) {
            finishAnimation(true);
            return;
        }

        if (typeof card.animate !== "function") {
            finishAnimation(true);
            return;
        }

        const startX = cardRect.left + cardRect.width / 2;
        const startY = cardRect.top + cardRect.height / 2;

        const endX = bagRect.left + bagRect.width / 2;
        const endY = bagRect.top + bagRect.height / 2;

        const moveX = endX - startX;
        const moveY = endY - startY;

        const originalTransform = card.style.transform;
        const originalOpacity = card.style.opacity;
        const originalFilter = card.style.filter;
        const originalOrigin = card.style.transformOrigin;
        const originalWillChange = card.style.willChange;

        const originalBackdropOpacity = backdrop
            ? backdrop.style.opacity
            : "";

        const originalBackdropTransition = backdrop
            ? backdrop.style.transition
            : "";

        root.style.pointerEvents = "none";

        card.style.transformOrigin = "center center";
        card.style.willChange = "transform, opacity, filter";

        if (backdrop) {
            backdrop.style.transition = "opacity 650ms ease";
            backdrop.style.opacity = "0";
        }

        const keyframes = [
            {
                transform: originalTransform || "translate3d(0,0,0) scale(1)",
                opacity: 1,
                filter: "blur(0px)"
            },
            {
                transform:
                    `translate3d(${moveX * 0.35}px, ${moveY * 0.20}px, 0) scale(.78)`,
                opacity: .95,
                filter: "blur(0px)",
                offset: .35
            },
            {
                transform:
                    `translate3d(${moveX * 0.78}px, ${moveY * 0.85}px, 0) scale(.22)`,
                opacity: .7,
                filter: "blur(1px)",
                offset: .78
            },
            {
                transform:
                    `translate3d(${moveX}px, ${moveY}px, 0) scale(.015)`,
                opacity: 0,
                filter: "blur(2px)"
            }
        ];

        try {
            activeAnimation = card.animate(keyframes, {
                duration: ANIMATION_DURATION,
                easing: "cubic-bezier(.65, 0, .35, 1)",
                fill: "forwards"
            });

            animationTimer = setTimeout(() => {
                finishAnimation(true);
            }, ANIMATION_DURATION + 250);

            activeAnimation.onfinish = () => {
                finishAnimation(true);
            };

            activeAnimation.oncancel = () => {
                // Cleanup is handled by finishAnimation().
            };

        } catch (error) {
            console.error("Bag animation error:", error);

            card.style.transform = originalTransform;
            card.style.opacity = originalOpacity;
            card.style.filter = originalFilter;
            card.style.transformOrigin = originalOrigin;
            card.style.willChange = originalWillChange;

            if (backdrop) {
                backdrop.style.opacity = originalBackdropOpacity;
                backdrop.style.transition = originalBackdropTransition;
            }

            finishAnimation(true);
        }
    }

    /* =====================================================
       ADD PRODUCT TO BAG
    ===================================================== */

    function addToBag(product, quantity = 1, size = "", color = "", imageElement = null) {
        if (isAnimating) {
            return false;
        }

        if (!product) {
            console.error("Product not found.");
            return false;
        }

        const productId = String(
            product._id || product.id || product.sku || product.name
        );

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

        const cart = getCart();

        const existingItem = cart.find(item =>
            String(item.productId) === productId &&
            String(item.size || "") === String(size || "") &&
            String(item.color || "") === String(color || "")
        );

        const safeQuantity = Math.max(1, Number(quantity) || 1);

        if (existingItem) {
            existingItem.quantity =
                (Number(existingItem.quantity) || 0) + safeQuantity;
        } else {
            cart.push({
                productId: productId,
                name: product.name || "Product",
                price: price,
                image: image,
                quantity: safeQuantity,
                size: size || "",
                color: color || ""
            });
        }

        try {
            saveCart(cart);
        } catch (error) {
            console.error("Could not save cart:", error);
            return false;
        }

        isAnimating = true;

        animateCardToBag();

        return true;
    }

    /* =====================================================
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
