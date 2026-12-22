
/* =========================================================
   HIPSTER
   MAIN WEBSITE JAVASCRIPT
========================================================= */


/* =========================================================
   WAIT FOR PAGE TO LOAD
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    initializeSliders();
    initializeSearch();
    initializeHeaderButtons();
    initializeNewsletter();
    initializeNavigation();

    console.log("HIPSTER WEBSITE READY");

});


/* =========================================================
   PRODUCT SLIDERS
========================================================= */

function initializeSliders() {

    document.addEventListener("click", function (event) {

        const button = event.target.closest(".slider-arrow");

        if (!button) return;

        const sliderId = button.dataset.slider;
        const direction = button.dataset.direction;

        const slider = document.getElementById(sliderId);

        if (!slider) return;

        const card = slider.querySelector(".product-card");

        if (!card) return;

        const gap = parseFloat(
            getComputedStyle(slider).columnGap
        ) || 0;

        const cardWidth =
            card.getBoundingClientRect().width + gap;

        slider.scrollBy({
            left: direction === "next" ? cardWidth : -cardWidth,
            behavior: "smooth"
        });

    });

    initializeSliderDots("latestProducts", "latestDots");

}


/* =========================================================
   SLIDER DOTS
========================================================= */

function initializeSliderDots(sliderId, dotsId) {

    const slider = document.getElementById(sliderId);
    const dotsContainer = document.getElementById(dotsId);

    if (!slider || !dotsContainer) return;

    const dots = dotsContainer.querySelectorAll(".slider-dot");

    if (!dots.length) return;

    slider.addEventListener("scroll", function () {

        const maxScroll =
            slider.scrollWidth - slider.clientWidth;

        if (maxScroll <= 0) return;

        const percentage = slider.scrollLeft / maxScroll;

        const activeIndex = Math.min(
            dots.length - 1,
            Math.floor(percentage * dots.length)
        );

        dots.forEach(function (dot, index) {

            dot.classList.toggle("active", index === activeIndex);

        });

    });

    dots.forEach(function (dot, index) {

        dot.addEventListener("click", function () {

            const maxScroll =
                slider.scrollWidth - slider.clientWidth;

            const targetPosition =
                dots.length === 1
                    ? 0
                    : maxScroll * (index / (dots.length - 1));

            slider.scrollTo({
                left: targetPosition,
                behavior: "smooth"
            });

        });

    });

}


/* =========================================================
   HIPSTER LIVE SEARCH
========================================================= */

function initializeSearch() {

    const searchInput =
        document.getElementById("searchInput");

    const searchButton =
        document.getElementById("searchButton");

    const searchContainer =
        document.querySelector(".search-container");

    if (!searchInput || !searchButton || !searchContainer) {
        console.error("Search elements not found!");
        return;
    }

    let searchResults =
        document.getElementById("searchResults");

    if (!searchResults) {

        searchResults = document.createElement("div");

        searchResults.id = "searchResults";
        searchResults.className = "search-results";

        searchContainer.appendChild(searchResults);

    }

    // Live search while typing
    searchInput.addEventListener("input", function () {

        performLiveSearch(searchInput.value);

    });

    // Search button
    searchButton.addEventListener("click", function () {

        performLiveSearch(searchInput.value);

    });

    // Enter key
    searchInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {

            event.preventDefault();

            performLiveSearch(searchInput.value);

        }

        if (event.key === "Escape") {

            searchResults.style.display = "none";

        }

    });

    // Close dropdown outside search area
    document.addEventListener("click", function (event) {

        if (!event.target.closest(".search-container")) {

            searchResults.style.display = "none";

        }

    });

    console.log("HIPSTER SEARCH READY");

}


/* =========================================================
   PERFORM LIVE SEARCH
========================================================= */

function performLiveSearch(query) {

    const searchResults =
        document.getElementById("searchResults");

    if (!searchResults) return;

    const searchTerm = query.trim().toLowerCase();

    searchResults.innerHTML = "";

    if (!searchTerm) {

        searchResults.style.display = "none";

        return;

    }

    const products = Array.from(
        document.querySelectorAll(".product-card")
    );

    const matches = products.filter(function (product) {

        const productName =
            product.querySelector("h3")?.textContent.trim().toLowerCase() || "";

        const productBrand =
            product.dataset.brand?.trim().toLowerCase() || "";

        return (
            productName.includes(searchTerm) ||
            productBrand.includes(searchTerm)
        );

    });

    searchResults.style.display = "block";

    // No results
    if (matches.length === 0) {

        const message = document.createElement("p");

        message.className = "no-search-results";
        message.textContent = "No products found.";

        searchResults.appendChild(message);

        return;

    }

    // Show maximum 8 results
    matches.slice(0, 8).forEach(function (product) {

        const resultItem = document.createElement("div");

        resultItem.className = "search-result-item";

        // Product image
        const originalImage = product.querySelector("img");

        const image = document.createElement("img");

        if (originalImage) {

            image.src = originalImage.src;
            image.alt = originalImage.alt || "Product";

        }

        // Product information
        const info = document.createElement("div");

        info.className = "search-result-info";

        const name = document.createElement("h3");

        name.textContent =
            product.querySelector("h3")?.textContent.trim() || "Product";

        const brand = document.createElement("p");

        brand.textContent =
            product.dataset.brand || "";

        info.appendChild(name);
        info.appendChild(brand);

        resultItem.appendChild(image);
        resultItem.appendChild(info);

        // Click result
        resultItem.addEventListener("click", function () {

            searchResults.style.display = "none";

            searchInput.blur();

            product.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        });

        searchResults.appendChild(resultItem);

    });

}


/* =========================================================
   HEADER BUTTONS
========================================================= */

function initializeHeaderButtons() {

    const accountButton =
        document.getElementById("accountButton");

    const wishlistButton =
        document.getElementById("wishlistButton");

    const cartButton =
        document.getElementById("bagButton");


    // ACCOUNT
    if (accountButton) {

        updateAccountButton(accountButton);

        accountButton.addEventListener("click", async function () {

            try {

                const customer = await getCurrentCustomer();

                if (customer) {

                    window.location.href = "account.html";

                } else {

                    window.location.href = "login.html";

                }

            } catch (error) {

                console.error("Account check failed:", error);

                window.location.href = "login.html";

            }

        });

    }


    // WISHLIST
    if (wishlistButton) {

        wishlistButton.addEventListener("click", function () {

            alert("Wishlist feature coming soon.");

        });

    }


    // CART
    if (cartButton) {

        cartButton.addEventListener("click", function () {

            alert("Shopping cart feature coming soon.");

        });

    }

}


/* =========================================================
   UPDATE ACCOUNT BUTTON
========================================================= */

async function updateAccountButton(accountButton) {

    try {

        const customer = await getCurrentCustomer();

        if (customer) {

            const customerName =
                customer.name || customer.email || "Account";

            accountButton.setAttribute(
                "title",
                `Signed in as ${customerName}`
            );

            accountButton.setAttribute(
                "aria-label",
                `Account: ${customerName}`
            );

        } else {

            accountButton.setAttribute("title", "Sign in");
            accountButton.setAttribute("aria-label", "Sign in");

        }

    } catch (error) {

        console.error("Unable to update account button:", error);

    }

}


/* =========================================================
   NEWSLETTER
========================================================= */

function initializeNewsletter() {

    const newsletterForm =
        document.getElementById("newsletterForm");

    const emailInput =
        document.getElementById("emailInput");

    if (!newsletterForm || !emailInput) return;

    newsletterForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const email = emailInput.value.trim();

        if (email === "") {

            alert("Please enter your email address.");
            return;

        }

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {

            alert("Please enter a valid email address.");
            return;

        }

        alert("Thanks for subscribing to HIPSTER!");

        emailInput.value = "";

    });

}


/* =========================================================
   NAVIGATION
========================================================= */

function initializeNavigation() {

    // Gender navigation
    document.addEventListener("click", function (event) {

        const link = event.target.closest(
            ".category-menu a, .gender-link"
        );

        if (!link) return;

        if (link.classList.contains("gender-link")) {

            document.querySelectorAll(".gender-link")
                .forEach(function (item) {

                    item.classList.remove("active");

                });

            link.classList.add("active");

        }

    });


    // Smooth scrolling for internal links
    document.addEventListener("click", function (event) {

        const link = event.target.closest('a[href^="#"]');

        if (!link) return;

        const targetId = link.getAttribute("href");

        if (!targetId || targetId === "#") return;

        let target;

        try {

            target = document.querySelector(targetId);

        } catch (error) {

            return;

        }

        if (target) {

            event.preventDefault();

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    });

}


/* =========================================================
   ADD TO CART SYSTEM
========================================================= */

let cartCount = 0;


function addToCart() {

    cartCount++;

    updateCartCount();

}


function updateCartCount() {

    const cartCounter =
        document.getElementById("cartCount");

    if (cartCounter) {

        cartCounter.textContent = cartCount;

    }

}


/* =========================================================
   RESET PRODUCT FILTER
========================================================= */

function resetProductFilter() {

    document.querySelectorAll(".product-card")
        .forEach(function (product) {

            product.style.display = "";

        });

}


/* =========================================================
   WINDOW RESIZE
========================================================= */

window.addEventListener("resize", function () {

    // Responsive layout is handled by CSS.

});


/* =========================================================
   MEGA MENU
   Handled separately by mega-menu.js
========================================================= */

console.log("HIPSTER SCRIPT LOADED");
