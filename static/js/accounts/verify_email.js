
document.addEventListener("DOMContentLoaded", function () {

    const verifyForm = document.getElementById("verify-form");
    const verifyButton = document.getElementById("verify-button");
    const resendButton = document.getElementById("resend-button");

    const otpInput = document.getElementById("otp");
    const message = document.getElementById("verify-message");

    const emailDisplay = document.getElementById("verification-email");

    const params = new URLSearchParams(window.location.search);
    const email = params.get("email");


    // CHECK EMAIL ADDRESS

    if (!email) {

        message.textContent =
            "Email address is missing. Please register again.";

        message.classList.add("error");

        verifyForm.hidden = true;
        resendButton.disabled = true;

        return;
    }

    emailDisplay.textContent = email;


    // ==========================================
    // 1. VERIFY EMAIL OTP
    // ==========================================

    verifyForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        message.textContent = "";
        message.className = "form-message";

        const otp = otpInput.value.trim();

        if (!/^\d{6}$/.test(otp)) {

            message.textContent =
                "Please enter a valid 6-digit OTP.";

            message.classList.add("error");

            return;
        }

        try {

            verifyButton.disabled = true;
            verifyButton.textContent = "Verifying...";

            const response = await fetch("/api/accounts/verify-otp/", {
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

            if (!response.ok) {

                throw new Error(
                    data.message ||
                    data.detail ||
                    "OTP verification failed."
                );
            }


            // SUCCESSFUL EMAIL VERIFICATION

            message.textContent =
                data.message || "Email verified successfully!";

            message.className = "form-message success";

            // Keep OTP input visible but disable editing
            otpInput.disabled = true;

            // Hide Verify button
            verifyButton.hidden = true;

            // Hide Resend OTP button
            resendButton.hidden = true;


        } catch (error) {

            message.textContent = error.message;

            message.className = "form-message error";

        } finally {

            if (!verifyButton.hidden) {

                verifyButton.disabled = false;

                verifyButton.textContent = "Verify Email";
            }

        }

    });


    // ==========================================
    // 2. RESEND OTP
    // ==========================================

    resendButton.addEventListener("click", async function () {

        message.textContent = "";
        message.className = "form-message";

        try {

            resendButton.disabled = true;
            resendButton.textContent = "Sending...";

            const response = await fetch("/api/accounts/resend-otp/", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email
                })
            });

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message ||
                    data.detail ||
                    "Unable to resend OTP."
                );
            }


            // SUCCESSFUL OTP RESEND

            message.textContent =
                data.message || "A new OTP has been sent to your email.";

            message.className = "form-message success";

            // Clear previous OTP
            otpInput.value = "";


        } catch (error) {

            message.textContent = error.message;

            message.className = "form-message error";

        } finally {

            resendButton.disabled = false;

            resendButton.textContent = "Resend OTP";

        }

    });

});
