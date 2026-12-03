
// =============================================
// SELLER PRODUCT LISTINGS
// =============================================

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // 1. GET HTML ELEMENTS
    // =====================================

    const tableBody = document.getElementById("listingTableBody");
    const pageMessage = document.getElementById("pageMessage");

    const searchInput = document.getElementById("searchInput");
    const searchButton = document.getElementById("searchButton");
    const clearButton = document.getElementById("clearButton");

    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");
    const paginationInfo = document.getElementById("paginationInfo");

    const listingModal = document.getElementById("listingModal");
    const listingDetails = document.getElementById("listingDetails");
    const closeModal = document.getElementById("closeModal");


    // =====================================
    // 2. API URL AND VARIABLES
    // =====================================

    const API_URL = "/api/admin/seller-listings/";

    let allListings = [];

    let nextPageUrl = null;
    let previousPageUrl = null;

    let currentSearch = "";


    // =====================================
    // 3. CHECK AUTHENTICATION
    // =====================================

    // These functions come from the shared api.js file.

    if (
        typeof getAccessToken !== "function" ||
        typeof apiRequest !== "function" ||
        typeof logout !== "function"
    ) {
        console.error("Authentication functions are missing.");

        showMessage(
            "Authentication system could not be loaded. Please reload the page.",
            "error"
        );

        return;
    }

    // Check whether an access token exists.

    if (!getAccessToken()) {
        logout();
        return;
    }


    // =====================================
    // 4. DISPLAY SUCCESS OR ERROR MESSAGE
    // =====================================

    function showMessage(message, type = "success") {

        pageMessage.textContent = message;
        pageMessage.className = "page-message";

        if (type === "error") {
            pageMessage.classList.add("error");
        }
    }


    // =====================================
    // 5. HANDLE API RESPONSE
    // =====================================

    async function parseApiResponse(response) {

        // Convert the response into JavaScript data.

        const data = await response.json().catch(() => ({}));

        // Check whether the API request was successful.

        if (!response.ok) {

            const message =
                data.detail ||
                data.message ||
                data.error ||
                "Something went wrong. Please try again.";

            throw new Error(message);
        }

        return data;
    }


    // =====================================
    // 6. PREVENT UNSAFE HTML
    // =====================================

    function escapeHTML(value) {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            return characters[character];
        });
    }


    // =====================================
    // 7. FORMAT DATE
    // =====================================

    function formatDate(value) {

        if (!value) {
            return "—";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }


    // =====================================
    // 8. FORMAT PRICE
    // =====================================

    function formatPrice(value) {

        if (value === null || value === undefined) {
            return "—";
        }

        const price = Number(value);

        if (!Number.isFinite(price)) {
            return escapeHTML(value);
        }

        return "₹" + price.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }


    // =====================================
    // 9. GET SELLER INFORMATION
    // =====================================

    function getSellerName(seller) {

        if (!seller) {
            return "Unknown Seller";
        }

        const firstName = seller.first_name || "";
        const lastName = seller.last_name || "";

        const fullName = (firstName + " " + lastName).trim();

        if (fullName) {
            return fullName;
        }

        return seller.contact_person || "Unknown Seller";
    }


    function getSellerEmail(seller) {

        if (!seller) {
            return "No email available";
        }

        return seller.email ||
            seller.business_email ||
            "No email available";
    }


    function getStoreName(seller) {

        if (!seller) {
            return "No store name";
        }

        return seller.store_name || "No store name";
    }


    // =====================================
    // 10. DISPLAY LISTING STATUS
    // =====================================

    function getStatusBadge(status) {

        const normalizedStatus = String(status || "").toUpperCase();

        return `
            <span class="status-badge status-approved">
                ${escapeHTML(normalizedStatus)}
            </span>
        `;
    }


    // =====================================
    // 11. UPDATE SUMMARY CARDS
    // =====================================

    function updateSummary(totalCount) {

        document.getElementById("totalListings").textContent = totalCount;

        document.getElementById("approvedListings").textContent = totalCount;

        // This page only loads approved listings.
        // It does not fetch pending or rejected counts.

        document.getElementById("pendingListings").textContent = "—";
        document.getElementById("rejectedListings").textContent = "—";
    }


    // =====================================
    // 12. DISPLAY LISTINGS IN TABLE
    // =====================================

    function displayListings(listings) {

        // Check whether listings exist.

        if (listings.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="table-message">
                        No approved seller listings found.
                    </td>
                </tr>
            `;

            return;
        }

        // Create table rows.

        let rows = "";

        for (const listing of listings) {

            rows += `
                <tr>

                    <td>#${escapeHTML(listing.id)}</td>

                    <td>
                        ${escapeHTML(listing.product_name)}
                    </td>

                    <td>
                        ${escapeHTML(listing.category_name)}
                    </td>

                    <td>
                        ${formatPrice(listing.selling_price)}
                    </td>

                    <td>
                        ${escapeHTML(listing.available_quantity)}
                    </td>

                    <td>
                        ${getStatusBadge(listing.listing_status)}
                    </td>

                    <td>
                        ${formatDate(listing.created_at)}
                    </td>

                    <td>
                        <button
                            type="button"
                            class="view-button"
                            data-listing-id="${escapeHTML(listing.id)}"
                        >
                            View
                        </button>
                    </td>

                </tr>
            `;
        }

        tableBody.innerHTML = rows;
    }


    // =====================================
    // 13. SEARCH LISTINGS
    // =====================================

    function searchListings() {

        let matchingListings = [];

        const searchText = currentSearch.toLowerCase();

        // Check every listing on the current page.

        for (const listing of allListings) {

            const seller = listing.seller || {};

            const productName = String(
                listing.product_name || ""
            ).toLowerCase();

            const categoryName = String(
                listing.category_name || ""
            ).toLowerCase();

            const listingId = String(listing.id || "");

            const sellerName = getSellerName(seller).toLowerCase();

            const sellerEmail = getSellerEmail(seller).toLowerCase();

            const storeName = getStoreName(seller).toLowerCase();

            const sellerId = String(seller.user_id || "");

            // Check whether any field contains the search text.

            if (
                productName.includes(searchText) ||
                categoryName.includes(searchText) ||
                listingId.includes(searchText) ||
                sellerName.includes(searchText) ||
                sellerEmail.includes(searchText) ||
                storeName.includes(searchText) ||
                sellerId.includes(searchText)
            ) {
                matchingListings.push(listing);
            }
        }

        displayListings(matchingListings);
    }


    // =====================================
    // 14. LOAD SELLER LISTINGS FROM API
    // =====================================

    async function loadListings(url = API_URL) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="table-message">
                    Loading approved seller listings...
                </td>
            </tr>
        `;

        showMessage("");

        try {

            // Send GET request through shared api.js.

            const response = await apiRequest(url);

            // Convert API response into JavaScript data.

            const data = await parseApiResponse(response);

            // Get listings from the response.

            let listings;

            if (Array.isArray(data)) {
                listings = data;
            } else {
                listings = data.results;
            }

            if (!Array.isArray(listings)) {
                throw new Error("Unexpected API response.");
            }

            // Keep only approved listings.

            allListings = [];

            for (const listing of listings) {

                if (
                    String(listing.listing_status).toUpperCase() === "APPROVED"
                ) {
                    allListings.push(listing);
                }
            }

            // Get pagination URLs.

            if (Array.isArray(data)) {

                nextPageUrl = null;
                previousPageUrl = null;

            } else {

                nextPageUrl = data.next;
                previousPageUrl = data.previous;
            }

            // Get total count from the backend.

            let totalCount;

            if (Array.isArray(data)) {
                totalCount = allListings.length;
            } else {
                totalCount = data.count;
            }

            // Update summary cards.

            updateSummary(totalCount);

            // Display listings, applying the current search if present.

            searchListings();

            // Enable or disable pagination buttons.

            previousButton.disabled = !previousPageUrl;
            nextButton.disabled = !nextPageUrl;

            paginationInfo.textContent =
                "Total approved listings: " + totalCount;

        } catch (error) {

            console.error("Loading listings failed:", error);

            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="table-message">
                        ${escapeHTML(error.message)}
                    </td>
                </tr>
            `;

            showMessage(error.message, "error");
        }
    }


    // =====================================
    // 15. VIEW LISTING DETAILS
    // =====================================

    async function viewListing(listingId) {

        // Open the details modal.

        listingModal.classList.add("open");
        listingModal.setAttribute("aria-hidden", "false");

        listingDetails.textContent = "Loading listing details...";

        try {

            // Request details of the selected listing.

            const response = await apiRequest(
                API_URL + listingId + "/"
            );

            const listing = await parseApiResponse(response);

            // Make sure the listing is approved.

            if (
                String(listing.listing_status).toUpperCase() !== "APPROVED"
            ) {
                throw new Error("This listing is not approved.");
            }

            const seller = listing.seller || {};

            // Get seller information.

            const sellerName = getSellerName(seller);
            const sellerEmail = getSellerEmail(seller);
            const storeName = getStoreName(seller);

            const sellerId = seller.user_id || "Not available";

            // Display listing details.

            listingDetails.innerHTML = `

                <div class="detail-item">
                    <span>Listing ID</span>
                    <strong>#${escapeHTML(listing.id)}</strong>
                </div>

                <div class="detail-item">
                    <span>Seller Name</span>
                    <strong>${escapeHTML(sellerName)}</strong>
                </div>

                <div class="detail-item">
                    <span>Seller Account ID</span>
                    <strong>${escapeHTML(sellerId)}</strong>
                </div>

                <div class="detail-item">
                    <span>Seller Email</span>
                    <strong>${escapeHTML(sellerEmail)}</strong>
                </div>

                <div class="detail-item">
                    <span>Store Name</span>
                    <strong>${escapeHTML(storeName)}</strong>
                </div>

                <div class="detail-item">
                    <span>Contact Person</span>
                    <strong>${escapeHTML(seller.contact_person || "Not available")}</strong>
                </div>

                <div class="detail-item">
                    <span>Business Phone</span>
                    <strong>${escapeHTML(seller.business_phone || "Not available")}</strong>
                </div>

                <div class="detail-item">
                    <span>Business Email</span>
                    <strong>${escapeHTML(seller.business_email || "Not available")}</strong>
                </div>

                <div class="detail-item">
                    <span>Business Address</span>
                    <strong>${escapeHTML(seller.business_address || "Not available")}</strong>
                </div>

                <div class="detail-item">
                    <span>Product Name</span>
                    <strong>${escapeHTML(listing.product_name)}</strong>
                </div>

                <div class="detail-item">
                    <span>Category</span>
                    <strong>${escapeHTML(listing.category_name)}</strong>
                </div>

                <div class="detail-item">
                    <span>Base Unit</span>
                    <strong>${escapeHTML(listing.base_unit)}</strong>
                </div>

                <div class="detail-item">
                    <span>Selling Price</span>
                    <strong>${formatPrice(listing.selling_price)}</strong>
                </div>

                <div class="detail-item">
                    <span>Available Quantity</span>
                    <strong>${escapeHTML(listing.available_quantity)}</strong>
                </div>

                <div class="detail-item">
                    <span>Minimum Order Quantity</span>
                    <strong>${escapeHTML(listing.minimum_order_quantity)}</strong>
                </div>

                <div class="detail-item">
                    <span>Available for Sale</span>
                    <strong>${listing.is_available ? "Yes" : "No"}</strong>
                </div>

                <div class="detail-item">
                    <span>Listing Status</span>
                    ${getStatusBadge(listing.listing_status)}
                </div>

                <div class="detail-item">
                    <span>Created Date</span>
                    <strong>${formatDate(listing.created_at)}</strong>
                </div>

                <div class="detail-item">
                    <span>Last Updated</span>
                    <strong>${formatDate(listing.updated_at)}</strong>
                </div>

            `;

        } catch (error) {

            console.error("Loading listing details failed:", error);

            listingDetails.textContent = error.message;
        }
    }


    // =====================================
    // 16. CLOSE DETAILS MODAL
    // =====================================

    function closeListingModal() {

        listingModal.classList.remove("open");
        listingModal.setAttribute("aria-hidden", "true");
    }


    closeModal.addEventListener("click", closeListingModal);


    // Close modal when clicking outside its content.

    listingModal.addEventListener("click", function (event) {

        if (event.target === listingModal) {
            closeListingModal();
        }
    });


    // =====================================
    // 17. HANDLE VIEW BUTTON CLICKS
    // =====================================

    tableBody.addEventListener("click", function (event) {

        // Find the View button that was clicked.

        const button = event.target.closest("[data-listing-id]");

        if (!button) {
            return;
        }

        // Get the listing ID stored in the button.

        const listingId = button.dataset.listingId;

        // Open that listing's details.

        viewListing(listingId);
    });


    // =====================================
    // 18. SEARCH BUTTON
    // =====================================

    function runSearch() {

        currentSearch = searchInput.value.trim();

        searchListings();
    }


    searchButton.addEventListener("click", runSearch);


    // Search when the admin presses Enter.

    searchInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {
            runSearch();
        }
    });


    // =====================================
    // 19. CLEAR SEARCH
    // =====================================

    clearButton.addEventListener("click", function () {

        searchInput.value = "";

        currentSearch = "";

        searchListings();
    });


    // =====================================
    // 20. PREVIOUS PAGE
    // =====================================

    previousButton.addEventListener("click", function () {

        if (previousPageUrl) {
            loadListings(previousPageUrl);
        }
    });


    // =====================================
    // 21. NEXT PAGE
    // =====================================

    nextButton.addEventListener("click", function () {

        if (nextPageUrl) {
            loadListings(nextPageUrl);
        }
    });


    // =====================================
    // 22. LOAD LISTINGS WHEN PAGE OPENS
    // =====================================

    loadListings();

});
