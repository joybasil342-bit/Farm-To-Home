
document.addEventListener("DOMContentLoaded", function () {

    const registerForm = document.getElementById("register-form");
    const registerButton = document.getElementById("register-button");
    const message = document.getElementById("register-message");

    const role = window.REGISTER_CONFIG.role;

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        message.textContent = "";
        message.className = "form-message";

        const firstName = document.getElementById("first-name").value.trim();
        const lastName = document.getElementById("last-name").value.trim();
        const email = document.getElementById("email").value.trim();
        const phoneNumber = document.getElementById("phone-number").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirm-password").value;

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            message.classList.add("error");
            return;
        }

        const registrationData = {
            first_name: firstName,
            last_name: lastName,
            email: email,
            phone_number: phoneNumber,
            password: password,
            role: role
        };

        try {

            registerButton.disabled = true;
            registerButton.textContent = "Creating account...";

            const response = await fetch("/api/accounts/register/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(registrationData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.detail ||
                    "Registration failed. Please check your information."
                );
            }

            message.textContent =
                data.message || "Registration successful. Check your email.";

            message.classList.add("success");

            const verificationUrl = new URL(
                "/accounts/verify-email/",
                window.location.origin
            );

            verificationUrl.searchParams.set("email", data.user.email);

            window.location.href = verificationUrl.toString();

        } catch (error) {

            message.textContent = error.message;
            message.classList.add("error");

        } finally {

            registerButton.disabled = false;
            registerButton.textContent = "Create Account";

        }

    });

});
