
document.addEventListener("DOMContentLoaded", function () {

    const forgotPasswordForm = document.getElementById("forgotPasswordForm");
    const emailInput = document.getElementById("email");
    const message = document.getElementById("message");
    const submitBtn = document.getElementById("submitBtn");


    // Display success or error messages
    function showMessage(text, type) {

        message.textContent = text;

        message.className = "message " + type;
    }


    // Handle forgot password form submission
    forgotPasswordForm.addEventListener("submit", async function (event) {

        // Prevent normal form submission
        event.preventDefault();

        const email = emailInput.value.trim();

        // Basic email validation
        if (!email) {
            showMessage("Please enter your email address.", "error");
            return;
        }

        // Disable button while request is processing
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";

        // Clear previous message
        message.textContent = "";
        message.className = "message";


        try {

            // Send email to Django backend
            const response = await fetch("/api/accounts/forgot-password/", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email
                })

            });


            const data = await response.json();


            // Handle backend response
            if (response.ok) {

                showMessage(data.message, "success");

                // Store email temporarily for the next page
                sessionStorage.setItem("reset_email", email);

                // Redirect to OTP verification page
                setTimeout(() => {
                    window.location.href =
                        "/accounts/verify-reset-otp/?email=" +
                        encodeURIComponent(email);
                }, 1500);

            } else {

                const errorMessage =
                    data.email?.[0] ||
                    data.message ||
                    "Unable to process your request.";

                showMessage(errorMessage, "error");

            }

        } catch (error) {

            console.error("Forgot password error:", error);

            showMessage(
                "Something went wrong. Please try again.",
                "error"
            );

        } finally {

            // Re-enable button
            submitBtn.disabled = false;
            submitBtn.textContent = "Send Reset OTP";

        }

    });

});
