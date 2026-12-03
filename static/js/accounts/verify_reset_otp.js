
document.addEventListener("DOMContentLoaded", function () {

    const verifyForm = document.getElementById("verifyResetOTPForm");
    const otpInput = document.getElementById("otp");
    const message = document.getElementById("message");
    const verifyBtn = document.getElementById("verifyBtn");

    // Get email from URL
    const urlParams = new URLSearchParams(window.location.search);
    const email = urlParams.get("email");


    // Display success or error messages
    function showMessage(text, type) {

        message.textContent = text;
        message.className = "message " + type;

    }


    // Check whether email exists
    if (!email) {

        showMessage(
            "Email address is missing. Please restart the password reset process.",
            "error"
        );

        verifyBtn.disabled = true;
        otpInput.disabled = true;

        return;
    }


    // Handle OTP form submission
    verifyForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const otp = otpInput.value.trim();

        // Validate OTP
        if (!/^\d{6}$/.test(otp)) {

            showMessage(
                "Please enter a valid six-digit OTP.",
                "error"
            );

            return;
        }


        verifyBtn.disabled = true;
        verifyBtn.textContent = "Verifying...";

        message.textContent = "";
        message.className = "message";


        try {

            // Send email and OTP to Django
            const response = await fetch("/api/accounts/verify-reset-otp/", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email,
                    otp: otp
                })

            });


            const data = await response.json();


            // Handle successful verification
            if (response.ok && data.reset_token) {

                showMessage(
                    data.message || "OTP verified successfully.",
                    "success"
                );

                // Store reset token temporarily
                sessionStorage.setItem(
                    "password_reset_token",
                    data.reset_token
                );

                // Redirect to reset password page
                setTimeout(() => {

                    window.location.href = "/accounts/reset-password/";

                }, 1200);

            } else {

                const errorMessage =
                    data.otp?.[0] ||
                    data.email?.[0] ||
                    data.message ||
                    "OTP verification failed.";

                showMessage(errorMessage, "error");

            }

        } catch (error) {

            console.error("OTP verification error:", error);

            showMessage(
                "Something went wrong. Please try again.",
                "error"
            );

        } finally {

            verifyBtn.disabled = false;
            verifyBtn.textContent = "Verify OTP";

        }

    });

});
