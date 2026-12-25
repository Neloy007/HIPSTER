
/* =========================================================
   HIPSTER
   Unified Customer & Admin Login
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    const loginForm =
        document.getElementById("loginForm");

    const loginButton =
        document.getElementById("loginButton");


    if (!loginForm) {
        return;
    }


    /* =====================================================
       LOGIN FORM
    ===================================================== */

    loginForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            /* -------------------------------------------------
               GET FORM VALUES
            ------------------------------------------------- */

            const email =
                document
                    .getElementById("loginEmail")
                    .value
                    .trim();

            const password =
                document
                    .getElementById("loginPassword")
                    .value;


            /* -------------------------------------------------
               BASIC VALIDATION
            ------------------------------------------------- */

            if (!email || !password) {

                showLoginMessage(
                    "Please enter your email and password.",
                    "error"
                );

                return;
            }


            /* -------------------------------------------------
               DISABLE BUTTON
            ------------------------------------------------- */

            loginButton.disabled = true;

            loginButton.textContent =
                "SIGNING IN...";

            hideLoginMessage();


            try {

                /* ---------------------------------------------
                   SEND LOGIN REQUEST
                --------------------------------------------- */

                const result =
                    await loginCustomer(
                        email,
                        password
                    );


                const token =
                    result.data?.token;

                const user =
                    result.data?.user;


                if (!token || !user) {

                    throw new Error(
                        "Authentication details were not returned."
                    );

                }


                /* ---------------------------------------------
                   ADMIN LOGIN
                --------------------------------------------- */

                if (user.role === "ADMIN") {

                    // Remove any previous customer session.
                    removeCustomerToken();

                    // Save admin session.
                    localStorage.setItem(
                        "hipsterAdminToken",
                        token
                    );

                    localStorage.setItem(
                        "hipsterAdminUser",
                        JSON.stringify(user)
                    );


                    showLoginMessage(
                        "Admin login successful. Opening dashboard...",
                        "success"
                    );


                    setTimeout(() => {

                        window.location.href =
                            "/admin/index.html";

                    }, 700);

                    return;
                }


                /* ---------------------------------------------
                   CUSTOMER LOGIN
                --------------------------------------------- */

                if (user.role === "CUSTOMER") {

                    // Remove any previous admin session.
                    localStorage.removeItem(
                        "hipsterAdminToken"
                    );

                    localStorage.removeItem(
                        "hipsterAdminUser"
                    );

                    // Save customer session.
                    saveCustomerToken(token);


                    showLoginMessage(
                        "Login successful. Redirecting...",
                        "success"
                    );


                    setTimeout(() => {

                        const requestedPage =
                            new URLSearchParams(window.location.search)
                                .get("redirect");

                        const allowedPages = [
                            "checkout.html",
                            "account.html",
                            "tracking.html"
                        ];

                        const destination =
                            allowedPages.includes(requestedPage)
                                ? requestedPage
                                : "/index.html";

                        window.location.href = destination;

                    }, 700);

                    return;
                }


                /* ---------------------------------------------
                   UNKNOWN ROLE
                --------------------------------------------- */

                throw new Error(
                    "Your account does not have an authorized role."
                );

            } catch (error) {

                console.error(
                    "Login failed:",
                    error
                );


                showLoginMessage(
                    error.message ||
                    "Unable to sign in. Please check your email and password.",
                    "error"
                );


                loginButton.disabled = false;

                loginButton.textContent =
                    "SIGN IN";

            }

        }
    );

});


/* =========================================================
   SHOW LOGIN MESSAGE
========================================================= */

function showLoginMessage(
    message,
    type
) {

    const loginMessage =
        document.getElementById(
            "loginMessage"
        );


    if (!loginMessage) {
        return;
    }


    loginMessage.textContent =
        message;


    loginMessage.className =
        `auth-message show ${type}`;

}


/* =========================================================
   HIDE LOGIN MESSAGE
========================================================= */

function hideLoginMessage() {

    const loginMessage =
        document.getElementById(
            "loginMessage"
        );


    if (!loginMessage) {
        return;
    }


    loginMessage.textContent =
        "";


    loginMessage.className =
        "auth-message";

}

/* =========================================================
   TOGGLE PASSWORD VISIBILITY
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    const passwordInput =
        document.getElementById("loginPassword");

    const togglePassword =
        document.getElementById("togglePassword");

    const eyeIcon =
        document.getElementById("eyeIcon");


    if (!passwordInput || !togglePassword) {
        return;
    }


    togglePassword.addEventListener("click", () => {

        const isPassword =
            passwordInput.type === "password";


        passwordInput.type =
            isPassword ? "text" : "password";


        togglePassword.setAttribute(
            "aria-label",
            isPassword ? "Hide password" : "Show password"
        );

        togglePassword.setAttribute(
            "title",
            isPassword ? "Hide password" : "Show password"
        );


        eyeIcon.innerHTML = isPassword
            ? `
                <path d="M3 3l18 18"/>
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
                <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a14.5 14.5 0 0 1-3 3.8"/>
                <path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.5 10.5 0 0 0 4-.8"/>
              `
            : `
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/>
                <circle cx="12" cy="12" r="3"/>
              `;

    });

});
