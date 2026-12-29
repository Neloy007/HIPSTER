

/* =========================================================
   API BASE URL
========================================================= */

const HIPSTER_API_BASE_URL =
    "https://hipster-iota.vercel.app/api";


/* =========================================================
   API ENDPOINTS
========================================================= */

const HIPSTER_API = {

    categories:
        `${HIPSTER_API_BASE_URL}/categories`,

    products:
        `${HIPSTER_API_BASE_URL}/products`,

    login:
        `${HIPSTER_API_BASE_URL}/auth/login`,

    register:
        `${HIPSTER_API_BASE_URL}/auth/register`,

    me:
        `${HIPSTER_API_BASE_URL}/auth/me`,

    reservations:
        `${HIPSTER_API_BASE_URL}/products/reservations/sync`

};


/* =========================================================
   CUSTOMER TOKEN
========================================================= */

function getCustomerToken() {

    return localStorage.getItem(
        "hipsterCustomerToken"
    );

}


/* =========================================================
   SAVE CUSTOMER TOKEN
========================================================= */

function saveCustomerToken(token) {

    if (!token) {
        return;
    }

    localStorage.setItem(
        "hipsterCustomerToken",
        token
    );

}


/* =========================================================
   REMOVE CUSTOMER TOKEN
========================================================= */

function removeCustomerToken() {

    localStorage.removeItem(
        "hipsterCustomerToken"
    );

}


/* =========================================================
   CUSTOMER AUTH HEADERS
========================================================= */

function getCustomerAuthHeaders() {

    const token =
        getCustomerToken();


    if (!token) {

        return {
            "Content-Type":
                "application/json"
        };

    }


    return {

        "Content-Type":
            "application/json",

        "Authorization":
            `Bearer ${token}`

    };

}


/* =========================================================
   API REQUEST HELPER
========================================================= */

async function apiRequest(
    url,
    options = {}
) {

    const response =
        await fetch(
            url,
            options
        );


    let result;


    try {

        result =
            await response.json();

    } catch (error) {

        throw new Error(
            "The server returned an invalid response."
        );

    }


    if (!response.ok) {
        const requestError = new Error(
            result.message ||
            "Something went wrong with the request."
        );
        requestError.status = response.status;
        throw requestError;
    }


    if (
        result.success === false
    ) {

        throw new Error(
            result.message ||
            "Request failed."
        );

    }


    return result;

}


/* =========================================================
   LOAD CATEGORIES
========================================================= */

async function getCategories() {

    const result =
        await apiRequest(
            HIPSTER_API.categories,
            {
        method: "GET"
    }
        );


    return (
        result.data?.categories ||
        []
    );

}


/* =========================================================
   LOAD PRODUCTS
========================================================= */

async function getProducts() {

    const result =
        await apiRequest(
            HIPSTER_API.products,
            {
                method: "GET",
                cache: "no-store"
            }
        );

    return (
        result.data?.products ||
        []
    );

}



/* =========================================================
   USER LOGIN
========================================================= */

async function loginCustomer(
    email,
    password
) {

    const result =
        await apiRequest(
            HIPSTER_API.login,
            {

        method: "POST",

        headers: {
            "Content-Type":
                        "application/json"
        },

                body:
                    JSON.stringify({

                        email,
                        password

                    })

            }
        );


    const token =
        result.data?.token;

    const user =
        result.data?.user;


    if (!token || !user) {

        throw new Error(
            "Login succeeded but authentication details were not returned."
        );

    }


    return result;

}



/* =========================================================
   CUSTOMER REGISTRATION
========================================================= */

async function registerCustomer(
    name,
    email,
    password
) {

    const result =
        await apiRequest(
            HIPSTER_API.register,
            {

        method: "POST",

        headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify({

                        name,
                        email,
                        password

                    })

            }
        );


    return result;

}


/* =========================================================
   GET CURRENT CUSTOMER
========================================================= */

async function getCurrentCustomer() {

    const token =
        getCustomerToken();


    if (!token) {

        return null;

    }


    try {

        const result =
            await apiRequest(
                HIPSTER_API.me,
                {

            method: "GET",

                    headers:
                        getCustomerAuthHeaders()

                }
            );


        return (
            result.data?.user ||
            result.data ||
            null
        );

    } catch (error) {

        // Remove token only for authentication failures.
        if (error.status === 401 || error.status === 403) {
            removeCustomerToken();
            return null;
        }

        // Preserve token during network/server errors.
        throw error;

    }

}


/* =========================================================
   UPDATE CUSTOMER ACCOUNT
========================================================= */

async function updateCustomerAccount(name, email) {

    const token = getCustomerToken();

    if (!token) {
        throw new Error("Please log in to update your account.");
    }

    const result = await apiRequest(
        HIPSTER_API.me,
        {
            method: "PATCH",
            headers: getCustomerAuthHeaders(),
            body: JSON.stringify({
                name,
                email
            })
        }
    );

    return (
        result.data?.user ||
        result.data ||
        null
    );

}

/* =========================================================
   CUSTOMER LOGOUT
========================================================= */

function logoutCustomer() {

    removeCustomerToken();

}

/* =========================================================
   STOCK RESERVATION HELPERS
========================================================= */

function getReservationCartId() {
    const storageKey = "hipsterCartId";
    let cartId = localStorage.getItem(storageKey);

    if (!cartId) {
        if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
            cartId = crypto.randomUUID();
        } else {
            cartId = "cart_" +
                Date.now().toString(36) + "_" +
                Math.random().toString(36).slice(2) +
                Math.random().toString(36).slice(2);
        }

        localStorage.setItem(storageKey, cartId);
    }

    return cartId;
}

async function syncStockReservations(cart) {
    if (!Array.isArray(cart)) {
        throw new Error("Invalid cart data.");
    }

    const quantities = new Map();

    for (const item of cart) {
        const productId = String(item.productId || "");
        const quantity = Number(item.quantity);

        if (!/^[a-f\d]{24}$/i.test(productId)) {
            throw new Error("A cart item has an invalid product ID. Please refresh the page and try again.");
        }

        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
            throw new Error("Cart quantity must be between 1 and 99.");
        }

        quantities.set(
            productId,
            (quantities.get(productId) || 0) + quantity
        );
    }

    const items = Array.from(quantities, ([productId, quantity]) => ({
        productId,
        quantity
    }));

    if (items.some(item => item.quantity > 99)) {
        throw new Error("Maximum quantity per product is 99.");
    }

    const cartId = getReservationCartId();

    const result = await apiRequest(
        HIPSTER_API.reservations,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                cartId,
                items
            })
        }
    );

    const responseData = result.data || {};
    const expiresAt = responseData.expiresAt;

    if (
        items.length > 0 &&
        expiresAt &&
        !Number.isNaN(Date.parse(expiresAt))
    ) {
        localStorage.setItem("hipsterReservationExpiresAt", expiresAt);
    } else {
        localStorage.removeItem("hipsterReservationExpiresAt");
    }

    return {
        cartId,
        ...responseData
    };
}


