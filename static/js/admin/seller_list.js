
document.addEventListener("DOMContentLoaded", function () {

    // =========================================
    // API CONFIGURATION
    // =========================================

    const API_URL = "/api/admin/sellers/";

    const PAGE_SIZE = 2; // Match AdminCategoryPagination.page_size


    // =========================================
    // DOM ELEMENTS
    // =========================================

    const totalSellers = document.getElementById("totalSellers");
    const activeSellers = document.getElementById("activeSellers");
    const inactiveSellers = document.getElementById("inactiveSellers");

    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");
    const searchButton = document.getElementById("searchButton");
    const clearButton = document.getElementById("clearButton");

    const sellerTableBody = document.getElementById("sellerTableBody");

    const paginationInfo = document.getElementById("paginationInfo");
    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");

    const pageMessage = document.getElementById("pageMessage");

    // Seller details modal
    const sellerDetailsModal = document.getElementById("sellerDetailsModal");
    const sellerDetails = document.getElementById("sellerDetails");

    const closeDetailsModal = document.getElementById("closeDetailsModal");
    const closeDetailsButton = document.getElementById("closeDetailsButton");


    // =========================================
    // APPLICATION STATE
    // =========================================

    let currentPage = 1;

    let nextPageUrl = null;
    let previousPageUrl = null;

    let currentSellers = [];

    let currentSearch = "";
    let currentAccountStatus = "";


    // =========================================
    // HELPER: ESCAPE HTML
    // =========================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, function (character) {

            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];

        });

    }


    // =========================================
    // HELPER: FORMAT DATE
    // =========================================

    function formatDate(dateValue) {

        if (!dateValue) {
            return "N/A";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "N/A";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    }


    // =========================================
    // HELPER: GET INITIALS
    // =========================================

    function getInitials(firstName, lastName, storeName) {

        const first = firstName?.trim();
        const last = lastName?.trim();

        if (first || last) {

            return (
                (first?.charAt(0) || "") +
                (last?.charAt(0) || "")
            ).toUpperCase();

        }

        return storeName?.trim().charAt(0).toUpperCase() || "S";

    }


    // =========================================
    // HELPER: DISPLAY MESSAGE
    // =========================================

    function showMessage(message, type = "info") {

        pageMessage.textContent = message;

        pageMessage.className = "page-message " + type;

        pageMessage.hidden = false;

    }


    function hideMessage() {

        pageMessage.hidden = true;

        pageMessage.textContent = "";

    }


    // =========================================
    // LOAD APPROVED SELLERS
    // =========================================

    async function loadSellers(url = null) {

        hideMessage();

        sellerTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    Loading approved sellers...
                </td>
            </tr>
        `;

        try {

            let requestUrl = url;

            // Build API URL when loading a new search/filter
            if (!requestUrl) {

                const params = new URLSearchParams();

                // Always retrieve approved sellers only
                params.append("verification_status", "APPROVED");

                if (currentSearch) {
                    params.append("search", currentSearch);
                }

                if (currentAccountStatus) {
                    params.append("is_active", currentAccountStatus);
                }

                params.append("page", currentPage);

                requestUrl = API_URL + "?" + params.toString();

            }


            // Call shared API helper
            const response = await apiRequest(requestUrl);

            const data = await parseApiResponse(response);


            // Store current seller records
            currentSellers = data.results || [];


            // Save pagination URLs
            nextPageUrl = data.next;
            previousPageUrl = data.previous;


            // Update summary cards
            updateSummaryCards(data);


            // Display seller records
            renderSellers(currentSellers);


            // Update pagination
            updatePagination(data);

        }

        catch (error) {

            console.error("Error loading sellers:", error);

            sellerTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        Unable to load approved sellers.
                    </td>
                </tr>
            `;

            showMessage(
                error.message || "Something went wrong while loading sellers.",
                "error"
            );

            nextPageUrl = null;
            previousPageUrl = null;

            previousButton.disabled = true;
            nextButton.disabled = true;

            paginationInfo.textContent = "Unable to load sellers";

        }

    }


    // =========================================
    // UPDATE SUMMARY CARDS
    // =========================================

    function updateSummaryCards(data) {

        totalSellers.textContent = data.approved_count ?? 0;

        activeSellers.textContent = data.approved_active_count ?? 0;

        inactiveSellers.textContent = data.approved_inactive_count ?? 0;

    }


    // =========================================
    // RENDER SELLER TABLE
    // =========================================

    function renderSellers(sellers) {

        if (!sellers.length) {

            sellerTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        No approved sellers found.
                    </td>
                </tr>
            `;

            return;

        }


        sellerTableBody.innerHTML = sellers.map(function (seller) {

            const initials = getInitials(
                seller.first_name,
                seller.last_name,
                seller.store_name
            );

            const sellerName = [
                seller.first_name,
                seller.last_name
            ].filter(Boolean).join(" ") || "Name not provided";


            const accountStatus = seller.is_active
                ? "Active"
                : "Inactive";

            const accountClass = seller.is_active
                ? "account-active"
                : "account-inactive";


            return `

                <tr>

                    <!-- SELLER / STORE -->

                    <td>

                        <div class="seller-info">

                            <div class="seller-avatar">
                                ${escapeHTML(initials)}
                            </div>

                            <div>

                                <h4>
                                    ${escapeHTML(seller.store_name)}
                                </h4>

                                <p>
                                    ${escapeHTML(sellerName)}
                                </p>

                            </div>

                        </div>

                    </td>


                    <!-- CONTACT INFORMATION -->

                    <td>

                        <div class="contact-info">

                            <p>
                                ${escapeHTML(seller.email)}
                            </p>

                            <p>
                                ${escapeHTML(seller.business_phone)}
                            </p>

                        </div>

                    </td>


                    <!-- BUSINESS ADDRESS -->

                    <td>
                        ${escapeHTML(seller.business_address)}
                    </td>


                    <!-- ACCOUNT STATUS -->

                    <td>

                        <span class="account-status-badge ${accountClass}">
                            ${accountStatus}
                        </span>

                    </td>


                    <!-- REGISTRATION DATE -->

                    <td>
                        ${formatDate(seller.created_at)}
                    </td>


                    <!-- ACTIONS -->

                    <td>

                        <div class="table-actions">

                            <button
                                type="button"
                                class="btn-view"
                                data-action="view"
                                data-id="${seller.id}"
                                title="View seller details"
                            >
                                &#128065;
                            </button>

                        </div>

                    </td>

                </tr>

            `;

        }).join("");

    }


    // =========================================
    // UPDATE PAGINATION
    // =========================================

    function updatePagination(data) {

        const total = data.count || 0;

        let start = 0;
        let end = 0;

        if (total > 0) {

            start = ((currentPage - 1) * PAGE_SIZE) + 1;

            end = Math.min(
                currentPage * PAGE_SIZE,
                total
            );

        }

        paginationInfo.textContent =
            `Showing ${start}–${end} of ${total} sellers`;

        previousButton.disabled = !previousPageUrl;

        nextButton.disabled = !nextPageUrl;

    }


    // =========================================
    // SEARCH SELLERS
    // =========================================

    function searchSellers() {

        currentSearch = searchInput.value.trim();

        currentAccountStatus = statusFilter.value;

        currentPage = 1;

        loadSellers();

    }


    searchButton.addEventListener("click", searchSellers);


    // Search when Enter is pressed
    searchInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {

            searchSellers();

        }

    });


    // =========================================
    // CLEAR SEARCH AND FILTERS
    // =========================================

    clearButton.addEventListener("click", function () {

        searchInput.value = "";

        statusFilter.value = "";

        currentSearch = "";

        currentAccountStatus = "";

        currentPage = 1;

        loadSellers();

    });


    // =========================================
    // FILTER ACCOUNT STATUS
    // =========================================

    statusFilter.addEventListener("change", function () {

        currentAccountStatus = statusFilter.value;

        currentPage = 1;

        loadSellers();

    });


    // =========================================
    // NEXT PAGE
    // =========================================

    nextButton.addEventListener("click", function () {

        if (nextPageUrl) {

            currentPage++;

            loadSellers(nextPageUrl);

        }

    });


    // =========================================
    // PREVIOUS PAGE
    // =========================================

    previousButton.addEventListener("click", function () {

        if (previousPageUrl) {

            currentPage--;

            loadSellers(previousPageUrl);

        }

    });


    // =========================================
    // OPEN SELLER DETAILS
    // =========================================

    function openSellerDetails(sellerId) {

        const seller = currentSellers.find(function (item) {

            return item.id === sellerId;

        });

        if (!seller) {

            showMessage("Seller information not found.", "error");

            return;

        }

        renderSellerDetails(seller);

        sellerDetailsModal.hidden = false;

    }


    // =========================================
    // RENDER SELLER DETAILS
    // =========================================

    function renderSellerDetails(seller) {

        const sellerName = [
            seller.first_name,
            seller.last_name
        ].filter(Boolean).join(" ") || "Name not provided";


        const initials = getInitials(
            seller.first_name,
            seller.last_name,
            seller.store_name
        );


        const accountStatus = seller.is_active
            ? "Active"
            : "Inactive";

        const accountClass = seller.is_active
            ? "account-active"
            : "account-inactive";


        sellerDetails.innerHTML = `

            <div class="seller-details-body">


                <!-- SELLER PROFILE -->

                <div class="seller-details-profile">

                    <div class="seller-details-avatar">
                        ${escapeHTML(initials)}
                    </div>

                    <div>

                        <h3>
                            ${escapeHTML(seller.store_name)}
                        </h3>

                        <p>
                            ${escapeHTML(sellerName)}
                        </p>

                    </div>

                </div>


                <!-- SELLER INFORMATION -->

                <div class="details-section">

                    <h3>Seller Information</h3>

                    <div class="details-grid">

                        <div class="detail-item">
                            <label>Seller Name</label>
                            <p>${escapeHTML(sellerName)}</p>
                        </div>

                        <div class="detail-item">
                            <label>Email Address</label>
                            <p>${escapeHTML(seller.email)}</p>
                        </div>

                        <div class="detail-item">
                            <label>Contact Person</label>
                            <p>${escapeHTML(seller.contact_person)}</p>
                        </div>

                        <div class="detail-item">
                            <label>Phone Number</label>
                            <p>${escapeHTML(seller.business_phone)}</p>
                        </div>

                        <div class="detail-item">
                            <label>User Account ID</label>
                            <p>${escapeHTML(seller.user_id)}</p>
                        </div>

                        <div class="detail-item">
                            <label>Seller Profile ID</label>
                            <p>${escapeHTML(seller.id)}</p>
                        </div>

                    </div>

                </div>


                <!-- BUSINESS INFORMATION -->

                <div class="details-section">

                    <h3>Business / Store Information</h3>

                    <div class="details-grid">

                        <div class="detail-item">
                            <label>Store Name</label>
                            <p>${escapeHTML(seller.store_name)}</p>
                        </div>

                        <div class="detail-item">
                            <label>Business Email</label>
                            <p>${escapeHTML(seller.business_email || "Not provided")}</p>
                        </div>

                        <div class="detail-item full-width">
                            <label>Store Description</label>
                            <p>${escapeHTML(seller.store_description || "No description provided")}</p>
                        </div>

                        <div class="detail-item full-width">
                            <label>Business Address</label>
                            <p>${escapeHTML(seller.business_address)}</p>
                        </div>

                    </div>

                </div>


                <!-- ACCOUNT INFORMATION -->

                <div class="details-section">

                    <h3>Account Information</h3>

                    <div class="details-grid">

                        <div class="detail-item">
                            <label>Verification Status</label>
                            <p>APPROVED</p>
                        </div>

                        <div class="detail-item">
                            <label>Account Status</label>

                            <p>
                                <span class="account-status-badge ${accountClass}">
                                    ${accountStatus}
                                </span>
                            </p>

                        </div>

                        <div class="detail-item">
                            <label>Registered On</label>
                            <p>${formatDate(seller.created_at)}</p>
                        </div>

                        <div class="detail-item">
                            <label>Last Updated</label>
                            <p>${formatDate(seller.updated_at)}</p>
                        </div>

                    </div>

                </div>

            </div>

        `;

    }


    // =========================================
    // TABLE VIEW BUTTON
    // =========================================

    sellerTableBody.addEventListener("click", function (event) {

        const viewButton = event.target.closest('[data-action="view"]');

        if (!viewButton) {
            return;
        }

        const sellerId = Number(viewButton.dataset.id);

        openSellerDetails(sellerId);

    });


    // =========================================
    // CLOSE SELLER DETAILS MODAL
    // =========================================

    function closeSellerDetails() {

        sellerDetailsModal.hidden = true;

    }


    closeDetailsModal.addEventListener("click", closeSellerDetails);

    closeDetailsButton.addEventListener("click", closeSellerDetails);


    // =========================================
    // INITIAL PAGE LOAD
    // =========================================

    loadSellers();

});
