/* =========================================================
   HIPSTER ADMIN
   CUSTOMERS PAGE
========================================================= */


/* =========================================================
   1. API CONFIGURATION
========================================================= */

const CUSTOMERS_API_URL =
    "https://hipster-iota.vercel.app/api/users/customers";


/* =========================================================
   2. STATE
========================================================= */

let customers = [];

let filteredCustomers = [];

let toastTimer = null;


/* =========================================================
   3. DOM ELEMENTS
========================================================= */


/* SUMMARY */

const totalCustomers =
    document.getElementById("totalCustomers");

const activeCustomers =
    document.getElementById("activeCustomers");

const inactiveCustomers =
    document.getElementById("inactiveCustomers");


/* TABLE */

const customersTableBody =
    document.getElementById("customersTableBody");

const loadingState =
    document.getElementById("loadingState");

const errorState =
    document.getElementById("errorState");

const emptyState =
    document.getElementById("emptyState");

const tableWrapper =
    document.getElementById("tableWrapper");


/* CONTROLS */

const refreshButton =
    document.getElementById("refreshButton");

const logoutButton =
    document.getElementById("logoutButton");

const customerSearch =
    document.getElementById("customerSearch");

const customerCountText =
    document.getElementById("customerCountText");


/* =========================================================
   4. INITIALIZATION
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    initializeCustomersPage
);


async function initializeCustomersPage() {

    setupEventListeners();

    await loadCustomers();

}


/* =========================================================
   5. EVENT LISTENERS
========================================================= */

function setupEventListeners() {


    /* REFRESH */

    if (refreshButton) {

        refreshButton.addEventListener(
            "click",
            loadCustomers
        );

    }


    /* LOGOUT */

    if (logoutButton) {

        logoutButton.addEventListener(
            "click",
            logout
        );

    }


    /* CUSTOMER SEARCH */

    if (customerSearch) {

        customerSearch.addEventListener(
            "input",
            handleCustomerSearch
        );

    }

}


/* =========================================================
   6. AUTHENTICATION
========================================================= */

function getAdminToken() {

    return localStorage.getItem(
        "hipsterAdminToken"
    );

}


function getAuthHeaders() {

    const token = getAdminToken();

    if (!token) {

        throw new Error(
            "Admin session not found. Please log in again."
        );

    }

    return {
        Authorization: `Bearer ${token}`,
    };

}


/* =========================================================
   7. LOAD CUSTOMERS
========================================================= */

async function loadCustomers() {

    showLoading();

    if (refreshButton) {

        refreshButton.disabled = true;

        refreshButton.textContent = "Loading...";

    }


    try {

        if (!getAdminToken()) {

            handleUnauthorized();

            return;

        }


        const response = await fetch(
            CUSTOMERS_API_URL,
            {
                method: "GET",

                headers: getAuthHeaders(),
            }
        );


        const result =
            await parseJsonResponse(response);


        /* SESSION EXPIRED */

        if (response.status === 401) {

            handleUnauthorized();

            return;

        }


        /* PERMISSION DENIED */

        if (response.status === 403) {

            throw new Error(
                result.message ||
                "You do not have permission to view customers."
            );

        }


        /* OTHER API ERRORS */

        if (!response.ok) {

            throw new Error(
                result.message ||
                "Failed to load customers."
            );

        }


        /* EXTRACT CUSTOMER DATA */

        customers = extractCustomers(result);


        /* INITIALIZE FILTERED DATA */

        filteredCustomers = [...customers];


        /* UPDATE PAGE */

        updateSummary();

        renderCustomers();


    } catch (error) {

        console.error(
            "Load customers error:",
            error
        );


        showError(
            error.message ||
            "Unable to load customers."
        );


    } finally {

        if (refreshButton) {

            refreshButton.disabled = false;

            refreshButton.textContent = "Refresh";

        }

    }

}


/* =========================================================
   8. EXTRACT CUSTOMERS
========================================================= */

function extractCustomers(result) {

    if (
        result &&
        result.data &&
        Array.isArray(result.data.customers)
    ) {

        return result.data.customers;

    }

    return [];

}


/* =========================================================
   9. UPDATE SUMMARY
========================================================= */

function updateSummary() {

    const total = customers.length;


    const active = customers.filter(
        (customer) =>
            customer.isActive !== false
    ).length;


    const inactive = customers.filter(
        (customer) =>
            customer.isActive === false
    ).length;


    if (totalCustomers) {

        totalCustomers.textContent =
            String(total);

    }


    if (activeCustomers) {

        activeCustomers.textContent =
            String(active);

    }


    if (inactiveCustomers) {

        inactiveCustomers.textContent =
            String(inactive);

    }

}


/* =========================================================
   10. CUSTOMER SEARCH
========================================================= */

function handleCustomerSearch() {

    const searchValue =
        customerSearch.value
            .trim()
            .toLowerCase();


    if (!searchValue) {

        filteredCustomers = [...customers];

    } else {

        filteredCustomers = customers.filter(
            (customer) => {

                const name =
                    getCustomerName(customer).toLowerCase();

                const email =
                    String(customer.email || "").toLowerCase();

                const id =
                    String(
                        customer._id ||
                        customer.id ||
                        ""
                    ).toLowerCase();

                return (
                    name.includes(searchValue) ||
                    email.includes(searchValue) ||
                    id.includes(searchValue)
                );

            }
        );

    }


    renderCustomers();

}


/* =========================================================
   11. RENDER CUSTOMERS
========================================================= */

function renderCustomers() {

    hideLoading();

    hideError();


    if (!filteredCustomers.length) {

        showEmpty();

        updateCustomerCount();

        return;

    }


    hideEmpty();


    if (!tableWrapper || !customersTableBody) {

        return;

    }


    tableWrapper.style.display = "block";


    customersTableBody.innerHTML =
        filteredCustomers
            .map((customer) =>
                createCustomerRow(customer)
            )
            .join("");


    updateCustomerCount();

}


/* =========================================================
   12. CREATE CUSTOMER ROW
========================================================= */

function createCustomerRow(customer) {

    const customerName =
        getCustomerName(customer);


    const customerInitial =
        getCustomerInitial(customer);


    const email =
        customer.email || "—";


    const role =
        customer.role || "CUSTOMER";


    const isActive =
        customer.isActive !== false;


    const statusClass =
        isActive ? "active" : "inactive";


    const statusText =
        isActive ? "Active" : "Inactive";


    const joinedDate =
        formatDate(
            customer.createdAt ||
            customer.created_at
        );


    return `
        <tr>

            <td>

                <div class="customer-name">

                    <div class="customer-avatar">
                        ${escapeHtml(customerInitial)}
                    </div>

                    <div>
                        <strong>
                            ${escapeHtml(customerName)}
                        </strong>
                    </div>

                </div>

            </td>


            <td>

                <span class="customer-email">
                    ${escapeHtml(email)}
                </span>

            </td>


            <td>

                <span class="customer-role">
                    ${escapeHtml(role)}
                </span>

            </td>


            <td>

                <span class="status-badge ${statusClass}">
                    ${statusText}
                </span>

            </td>


            <td>

                <span class="customer-joined">
                    ${escapeHtml(joinedDate)}
                </span>

            </td>


            <td>

                <div class="customer-actions">

                    <span class="customer-role">
                        Unavailable
                    </span>

                </div>

            </td>

        </tr>
    `;

}


/* =========================================================
   13. UPDATE CUSTOMER COUNT
========================================================= */

function updateCustomerCount() {

    if (!customerCountText) {

        return;

    }


    const displayed =
        filteredCustomers.length;

    const total =
        customers.length;


    customerCountText.textContent =
        `Showing ${displayed} of ${total} customers`;

}


/* =========================================================
   14. LOADING STATE
========================================================= */

function showLoading() {

    if (loadingState) {

        loadingState.style.display = "flex";

    }


    if (errorState) {

        errorState.style.display = "none";

    }


    if (emptyState) {

        emptyState.style.display = "none";

    }


    if (tableWrapper) {

        tableWrapper.style.display = "none";

    }

}


function hideLoading() {

    if (loadingState) {

        loadingState.style.display = "none";

    }

}


/* =========================================================
   15. ERROR STATE
========================================================= */

function showError(message) {

    hideLoading();

    hideEmpty();


    if (tableWrapper) {

        tableWrapper.style.display = "none";

    }


    if (errorState) {

        const messageElement =
            errorState.querySelector("p");

        if (messageElement) {

            messageElement.textContent = message;

        } else {

            errorState.textContent = message;

        }

        errorState.style.display = "flex";

    }

}


function hideError() {

    if (errorState) {

        errorState.style.display = "none";

    }

}


/* =========================================================
   16. EMPTY STATE
========================================================= */

function showEmpty() {

    hideLoading();

    hideError();


    if (emptyState) {

        emptyState.style.display = "flex";

        const heading =
            emptyState.querySelector("h3");

        const description =
            emptyState.querySelector("p");


        if (heading && customerSearch?.value.trim()) {

            heading.textContent =
                "No Matching Customers";

        } else if (heading) {

            heading.textContent =
                "No Customers Found";

        }


        if (description && customerSearch?.value.trim()) {

            description.textContent =
                "Try searching with a different name or email.";

        } else if (description) {

            description.textContent =
                "Customer accounts will appear here when they register.";

        }

    }


    if (tableWrapper) {

        tableWrapper.style.display = "none";

    }

}


function hideEmpty() {

    if (emptyState) {

        emptyState.style.display = "none";

    }

}


/* =========================================================
   17. GET CUSTOMER NAME
========================================================= */

function getCustomerName(customer) {

    if (
        customer.name &&
        String(customer.name).trim()
    ) {

        return String(customer.name).trim();

    }


    if (
        customer.firstName ||
        customer.lastName
    ) {

        return [
            customer.firstName,
            customer.lastName,
        ]
            .filter(Boolean)
            .join(" ");

    }


    if (customer.email) {

        return String(customer.email)
            .split("@")[0];

    }


    return "Customer";

}


/* =========================================================
   18. GET CUSTOMER INITIAL
========================================================= */

function getCustomerInitial(customer) {

    const name =
        getCustomerName(customer);


    return name
        .charAt(0)
        .toUpperCase();

}


/* =========================================================
   19. FORMAT DATE
========================================================= */

function formatDate(value) {

    if (!value) {

        return "—";

    }


    const date = new Date(value);


    if (Number.isNaN(date.getTime())) {

        return "—";

    }


    return date.toLocaleDateString(
        "en-GB",
        {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }
    );

}


/* =========================================================
   20. PARSE JSON RESPONSE
========================================================= */

async function parseJsonResponse(response) {

    const responseText =
        await response.text();


    if (!responseText) {

        return {};

    }


    try {

        return JSON.parse(responseText);

    } catch (error) {

        console.error(
            "Invalid JSON response:",
            error
        );


        return {
            success: false,

            message:
                "Server returned an invalid response.",
        };

    }

}


/* =========================================================
   21. UNAUTHORIZED
========================================================= */

function handleUnauthorized() {

    localStorage.removeItem(
        "hipsterAdminToken"
    );


    localStorage.removeItem(
        "hipsterAdminUser"
    );


    window.location.href =
        "login.html";

}


/* =========================================================
   22. LOGOUT
========================================================= */

function logout() {

    localStorage.removeItem(
        "hipsterAdminToken"
    );


    localStorage.removeItem(
        "hipsterAdminUser"
    );


    window.location.href =
        "login.html";

}


/* =========================================================
   23. TOAST
========================================================= */

function showToast(message) {

    const toast =
        document.getElementById("toast");


    if (!toast) {

        console.log(message);

        return;

    }


    const messageElement =
        toast.querySelector(".toast-message");


    if (messageElement) {

        messageElement.textContent = message;

    }


    toast.classList.add("show");


    clearTimeout(toastTimer);


    toastTimer = setTimeout(
        () => {

            toast.classList.remove("show");

        },
        3500
    );

}


/* =========================================================
   24. HTML ESCAPE
========================================================= */

function escapeHtml(value) {

    return String(value ?? "")

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}