
document.addEventListener("DOMContentLoaded", function () {

    const resetForm = document.getElementById("resetPasswordForm");
    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");
    const message = document.getElementById("message");
    const resetBtn = document.getElementById("resetBtn");

    // Retrieve the temporary reset token
    const resetToken = sessionStorage.getItem("password_reset_token");


    // Display success or error messages
    function showMessage(text, type) {

        message.textContent = text;
        message.className = "message " + type;

    }


    // Check whether reset token exists
    if (!resetToken) {

        showMessage(
            "Your password reset session is missing or expired. Please start again.",
            "error"
        );

        resetForm.style.display = "none";

        return;
    }


    // Handle password reset form submission
    resetForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;


        // Check whether passwords match
        if (newPassword !== confirmPassword) {

            showMessage(
                "Passwords do not match.",
                "error"
            );

            return;
        }


        // Prevent empty password submission
        if (!newPassword.trim()) {

            showMessage(
                "Please enter a new password.",
                "error"
            );

            return;
        }


        // Disable button while processing
        resetBtn.disabled = true;
        resetBtn.textContent = "Resetting Password...";

        message.textContent = "";
        message.className = "message";


        try {

            // Send new password and reset token to Django
            const response = await fetch("/api/accounts/reset-password/", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    reset_token: resetToken,
                    new_password: newPassword
                })

            });


            const data = await response.json();


            // Handle successful password reset
            if (response.ok) {

                showMessage(
                    data.message || "Password reset successful.",
                    "success"
                );

                // Remove temporary reset token
                sessionStorage.removeItem("password_reset_token");

                // Clear password fields
                resetForm.reset();

                // Redirect to login page
                setTimeout(() => {

                    window.location.href = "/customer/login/";

                }, 1500);

            } else {

                const errorMessage =
                    data.new_password?.[0] ||
                    data.reset_token?.[0] ||
                    data.message ||
                    "Unable to reset password.";

                showMessage(errorMessage, "error");

            }

        } catch (error) {

            console.error("Password reset error:", error);

            showMessage(
                "Something went wrong. Please try again.",
                "error"
            );

        } finally {

            resetBtn.disabled = false;
            resetBtn.textContent = "Reset Password";

        }

    });

});
