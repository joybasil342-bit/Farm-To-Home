
document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("login-form");
    const loginButton = document.getElementById("login-button");
    const message = document.getElementById("login-message");

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        message.textContent = "";
        message.className = "form-message";

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!email || !password) {

            message.textContent = "Please enter your email and password.";
            message.classList.add("error");

            return;
        }

        try {

            loginButton.disabled = true;
            loginButton.textContent = "Logging in...";

            const response = await fetch("/api/accounts/login/", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email,
                    password: password
                })

            });

            const data = await response.json();

            if (!response.ok) {

                const errors = data.non_field_errors ||
                    data.detail ||
                    data.message;

                const errorMessage = Array.isArray(errors)
                    ? errors.join(" ")
                    : typeof errors === "string"
                        ? errors
                        : "Login failed. Please check your credentials.";

                throw new Error(errorMessage);
            }

            const user = data.user;
            const accessToken = data.tokens.access;
            const refreshToken = data.tokens.refresh;

            if (!user || !accessToken || !refreshToken) {
                throw new Error("Invalid login response from server.");
            }

            // Store the authentication data for this browser tab session.
            sessionStorage.setItem("access_token", accessToken);
            sessionStorage.setItem("refresh_token", refreshToken);

            sessionStorage.setItem("user_id", user.id);
            sessionStorage.setItem("user_email", user.email);
            sessionStorage.setItem("user_role", user.role);

            message.textContent =
                data.message || "Login successful.";

            message.classList.add("success");

            // Redirect according to the authenticated user's role.

            if (user.role === "CUSTOMER") {

                window.location.href = "/";

            } else if (user.role === "SELLER") {

                window.location.href = "/seller/dashboard/";

            } else if (user.role === "ADMIN") {

                console.log("ADMIN ROLE DETECTED");
                console.log("Redirect URL: /admin-dashboard/");

                window.location.href = "/admin-dashboard/";

            } else {

                sessionStorage.clear();

                throw new Error("Unrecognized account role.");

            }

        } catch (error) {

            message.textContent = error.message;
            message.className = "form-message error";

        } finally {

            loginButton.disabled = false;
            loginButton.textContent = "Login";

        }

    });

});
