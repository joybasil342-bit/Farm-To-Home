
/*
=================================================
SHARED AUTHENTICATION AND API CONFIGURATION
Farm To Home
=================================================
*/


// Prevent duplicate token refresh operations.

let refreshPromise = null;


// =============================================
// 1. TOKEN FUNCTIONS
// =============================================

function getAccessToken() {

    return sessionStorage.getItem("access_token");

}


function getRefreshToken() {

    return sessionStorage.getItem("refresh_token");

}


// =============================================
// 2. REFRESH ACCESS TOKEN
// =============================================

async function refreshAccessToken() {

    // Reuse an existing refresh operation.

    if (refreshPromise) {
        return refreshPromise;
    }

    const refreshOperation = (async function () {

        const refreshToken = getRefreshToken();

        if (!refreshToken) {
            return false;
        }

        try {

            const response = await fetch(
                "/api/accounts/token/refresh/",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        refresh: refreshToken
                    })
                }
            );


            // Invalid or expired refresh token.

            if (
                response.status === 400 ||
                response.status === 401
            ) {

                console.error(
                    "Refresh token is invalid or expired."
                );

                return false;
            }


            // Server-side error.

            if (!response.ok) {

                console.error(
                    "Token refresh failed:",
                    response.status
                );

                return null;
            }


            const data = await response.json();


            if (!data.access) {

                console.error(
                    "Refresh response does not contain an access token."
                );

                return null;
            }


            // Check whether the user logged out or
            // logged in again during the refresh.

            if (getRefreshToken() !== refreshToken) {

                return Boolean(getAccessToken());

            }


            // Save the new access token.

            sessionStorage.setItem(
                "access_token",
                data.access
            );


            // Save rotated refresh token if provided.

            if (data.refresh) {

                sessionStorage.setItem(
                    "refresh_token",
                    data.refresh
                );

            }


            console.log(
                "Access token refreshed successfully."
            );

            return true;


        } catch (error) {

            console.error(
                "Token refresh network error:",
                error
            );

            return null;

        }

    })();


    refreshPromise = refreshOperation;


    try {

        return await refreshOperation;

    } finally {

        if (refreshPromise === refreshOperation) {

            refreshPromise = null;

        }

    }

}


// =============================================
// 3. LOGOUT
// =============================================

function logout() {

    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("refresh_token");

    sessionStorage.removeItem("user_id");
    sessionStorage.removeItem("user_email");
    sessionStorage.removeItem("user_role");


    // Redirect to customer login.

    if (
        !window.location.pathname.includes(
            "/customer/login/"
        )
    ) {

        window.location.replace("/customer/login/");

    }

}


// =============================================
// 4. SEND API REQUEST
// =============================================

async function sendRequest(
    url,
    options = {},
    token = null
) {

    const headers = new Headers(
        options.headers || {}
    );


    // Attach JWT access token.

    if (token) {

        headers.set(
            "Authorization",
            `Bearer ${token}`
        );

    }


    // Detect FormData.

    const isFormData =
        typeof FormData !== "undefined" &&
        options.body instanceof FormData;


    // Set JSON Content-Type only when necessary.
    // Never manually set Content-Type for FormData.

    if (
        !isFormData &&
        options.body !== undefined &&
        options.body !== null &&
        !headers.has("Content-Type")
    ) {

        headers.set(
            "Content-Type",
            "application/json"
        );

    }


    return fetch(url, {

        ...options,

        headers: headers

    });

}


// =============================================
// 5. MAIN API REQUEST FUNCTION
// =============================================

async function apiRequest(
    url,
    options = {}
) {

    // Get current access token.

    const accessToken = getAccessToken();


    // Send original API request.

    let response = await sendRequest(
        url,
        options,
        accessToken
    );


    // Return if authentication is successful.

    if (response.status !== 401) {

        return response;

    }


    // Check whether another request refreshed
    // the access token already.

    const latestAccessToken = getAccessToken();


    if (
        latestAccessToken &&
        latestAccessToken !== accessToken
    ) {

        response = await sendRequest(
            url,
            options,
            latestAccessToken
        );


        if (response.status !== 401) {

            return response;

        }


        logout();

        return response;

    }


    // Refresh access token.

    const refreshed = await refreshAccessToken();


    // Refresh token is invalid.

    if (refreshed === false) {

        logout();

        return response;

    }


    // Temporary network or server error.

    if (refreshed === null) {

        return response;

    }


    // Get newly refreshed access token.

    const newAccessToken = getAccessToken();


    if (!newAccessToken) {

        logout();

        return response;

    }


    // Retry original API request.

    response = await sendRequest(
        url,
        options,
        newAccessToken
    );


    // If retry is also unauthorized, log out.

    if (response.status === 401) {

        logout();

    }


    return response;

}


// =============================================
// 6. PARSE API RESPONSE
// =============================================

async function parseApiResponse(response) {

    // HTTP 204 means successful response
    // with no response body.

    if (response.status === 204) {

        return null;

    }


    let data;


    try {

        data = await response.json();

    } catch (error) {

        throw new Error(
            "The server returned an invalid response."
        );

    }


    // Check whether API request was successful.

    if (!response.ok) {

        let errorMessage = "Something went wrong.";


        if (
            data &&
            typeof data === "object"
        ) {

            // DRF detail error.

            if (data.detail) {

                errorMessage = data.detail;

            } else {

                // Field validation errors.

                errorMessage = Object.entries(data)

                    .map(([field, messages]) => {

                        const message = Array.isArray(messages)
                            ? messages.join(", ")
                            : String(messages);

                        return `${field}: ${message}`;

                    })

                    .join(" | ");

            }

        } else if (typeof data === "string") {

            errorMessage = data;

        }


        throw new Error(errorMessage);

    }


    // Return successful response data.

    return data;

}


// =============================================
// END OF SHARED API CONFIGURATION
// =============================================
