
document.addEventListener("DOMContentLoaded", function () {

    // =========================================
    // API CONFIGURATION
    // =========================================

    const API_URL = "/api/admin/sellers/";


    // =========================================
    // DOM ELEMENTS
    // =========================================

    const totalApplications = document.getElementById("totalApplications");
    const pendingApplications = document.getElementById("pendingApplications");
    const approvedApplications = document.getElementById("approvedApplications");
    const rejectedApplications = document.getElementById("rejectedApplications");

    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");
    const searchButton = document.getElementById("searchButton");
    const clearButton = document.getElementById("clearButton");

    const applicationTableBody = document.getElementById("applicationTableBody");
    const paginationInfo = document.getElementById("paginationInfo");
    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");

    const pageMessage = document.getElementById("pageMessage");

    // Details modal
    const applicationDetailsModal = document.getElementById("applicationDetailsModal");
    const applicationDetails = document.getElementById("applicationDetails");

    const closeDetailsModal = document.getElementById("closeDetailsModal");
    const closeDetailsButton = document.getElementById("closeDetailsButton");

    const detailsActions = document.getElementById("detailsActions");
    const detailsApproveButton = document.getElementById("detailsApproveButton");
    const detailsRejectButton = document.getElementById("detailsRejectButton");

    // Confirmation modal
    const reviewConfirmModal = document.getElementById("reviewConfirmModal");

    const confirmationIcon = document.getElementById("confirmationIcon");
    const confirmationTitle = document.getElementById("confirmationTitle");
    const confirmationMessage = document.getElementById("confirmationMessage");

    const cancelReviewButton = document.getElementById("cancelReviewButton");
    const confirmReviewButton = document.getElementById("confirmReviewButton");


    // =========================================
    // APPLICATION STATE
    // =========================================

    let currentPage = 1;

    let nextPageUrl = null;
    let previousPageUrl = null;

    let currentApplications = [];

    let selectedApplication = null;
    let selectedAction = null;

    let currentSearch = "";
    let currentStatus = "";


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
    // LOAD SELLER APPLICATIONS
    // =========================================

    async function loadApplications(url = null) {

        hideMessage();

        applicationTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    Loading seller applications...
                </td>
            </tr>
        `;

        try {

            let requestUrl = url;

            // Build URL for search and filtering
            if (!requestUrl) {

                const params = new URLSearchParams();

                if (currentSearch) {
                    params.append("search", currentSearch);
                }

                if (currentStatus) {
                    params.append("verification_status", currentStatus);
                }

                params.append("page", currentPage);

                requestUrl = API_URL + "?" + params.toString();

            }

            // Call shared API helper
            const response = await apiRequest(requestUrl);

            const data = await parseApiResponse(response);

            // Save current results
            currentApplications = data.results || [];

            // Save pagination URLs
            nextPageUrl = data.next;
            previousPageUrl = data.previous;

            // Update summary cards
            updateSummaryCards(data);

            // Display applications
            renderApplications(currentApplications);

            // Update pagination
            updatePagination(data);

        }

        catch (error) {

            console.error("Error loading seller applications:", error);

            applicationTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        Unable to load seller applications.
                    </td>
                </tr>
            `;

            showMessage(
                error.message || "Something went wrong while loading applications.",
                "error"
            );

            nextPageUrl = null;
            previousPageUrl = null;

            previousButton.disabled = true;
            nextButton.disabled = true;

            paginationInfo.textContent = "Unable to load applications";

        }

    }


    // =========================================
    // UPDATE SUMMARY CARDS
    // =========================================

    function updateSummaryCards(data) {

        totalApplications.textContent = data.total_count ?? 0;

        pendingApplications.textContent = data.pending_count ?? 0;

        approvedApplications.textContent = data.approved_count ?? 0;

        rejectedApplications.textContent = data.rejected_count ?? 0;

    }


    // =========================================
    // RENDER APPLICATION TABLE
    // =========================================

    function renderApplications(applications) {

        if (!applications.length) {

            applicationTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        No seller applications found.
                    </td>
                </tr>
            `;

            return;

        }

        applicationTableBody.innerHTML = applications.map(function (seller) {

            const initials = getInitials(
                seller.first_name,
                seller.last_name,
                seller.store_name
            );

            const applicantName = [
                seller.first_name,
                seller.last_name
            ].filter(Boolean).join(" ") || "Name not provided";

            const verificationStatus = seller.verification_status;

            let statusClass = "status-pending";

            if (verificationStatus === "APPROVED") {
                statusClass = "status-approved";
            }

            else if (verificationStatus === "REJECTED") {
                statusClass = "status-rejected";
            }

            const accountStatus = seller.is_active
                ? "Active"
                : "Inactive";

            const accountClass = seller.is_active
                ? "account-active"
                : "account-inactive";

            return `
                <tr>

                    <!-- APPLICANT / STORE -->

                    <td>

                        <div class="applicant-info">

                            <div class="applicant-avatar">
                                ${escapeHTML(initials)}
                            </div>

                            <div>
                                <h4>
                                    ${escapeHTML(seller.store_name)}
                                </h4>

                                <p>
                                    ${escapeHTML(applicantName)}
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


                    <!-- VERIFICATION STATUS -->

                    <td>

                        <span class="status-badge ${statusClass}">
                            ${escapeHTML(verificationStatus)}
                        </span>

                    </td>


                    <!-- ACCOUNT STATUS -->

                    <td>

                        <span class="account-status-badge ${accountClass}">
                            ${accountStatus}
                        </span>

                    </td>


                    <!-- APPLICATION DATE -->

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
                                title="View application"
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

        const pageSize = currentApplications.length;

        let start = 0;
        let end = 0;

        if (total > 0) {

            start = ((currentPage - 1) * pageSize) + 1;

            end = Math.min(start + pageSize - 1, total);

        }

        paginationInfo.textContent =
            `Showing ${start}–${end} of ${total} applications`;

        previousButton.disabled = !previousPageUrl;

        nextButton.disabled = !nextPageUrl;

    }


    // =========================================
    // SEARCH APPLICATIONS
    // =========================================

    function searchApplications() {

        currentSearch = searchInput.value.trim();

        currentStatus = statusFilter.value;

        currentPage = 1;

        loadApplications();

    }


    searchButton.addEventListener("click", searchApplications);


    // Search when Enter is pressed
    searchInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {

            searchApplications();

        }

    });


    // =========================================
    // CLEAR SEARCH AND FILTERS
    // =========================================

    clearButton.addEventListener("click", function () {

        searchInput.value = "";

        statusFilter.value = "";

        currentSearch = "";

        currentStatus = "";

        currentPage = 1;

        loadApplications();

    });


    // =========================================
    // FILTER BY STATUS
    // =========================================

    statusFilter.addEventListener("change", function () {

        currentStatus = statusFilter.value;

        currentPage = 1;

        loadApplications();

    });


    // =========================================
    // NEXT PAGE
    // =========================================

    nextButton.addEventListener("click", function () {

        if (nextPageUrl) {

            currentPage++;

            loadApplications(nextPageUrl);

        }

    });


    // =========================================
    // PREVIOUS PAGE
    // =========================================

    previousButton.addEventListener("click", function () {

        if (previousPageUrl) {

            currentPage--;

            loadApplications(previousPageUrl);

        }

    });


    // =========================================
    // OPEN APPLICATION DETAILS
    // =========================================

    function openApplicationDetails(sellerId) {

        // Find seller from the currently loaded results
        selectedApplication = currentApplications.find(function (seller) {

            return seller.id === sellerId;

        });

        if (!selectedApplication) {

            showMessage("Seller application not found.", "error");

            return;

        }

        renderApplicationDetails(selectedApplication);

        applicationDetailsModal.hidden = false;

    }


    // =========================================
    // RENDER APPLICATION DETAILS
    // =========================================

    function renderApplicationDetails(seller) {

        const applicantName = [
            seller.first_name,
            seller.last_name
        ].filter(Boolean).join(" ") || "Name not provided";

        const initials = getInitials(
            seller.first_name,
            seller.last_name,
            seller.store_name
        );

        const statusClass = {
            PENDING: "status-pending",
            APPROVED: "status-approved",
            REJECTED: "status-rejected"
        }[seller.verification_status] || "status-pending";

        const accountStatus = seller.is_active
            ? "Active"
            : "Inactive";

        const accountClass = seller.is_active
            ? "account-active"
            : "account-inactive";

        applicationDetails.innerHTML = `

            <div class="application-details-body">

                <!-- APPLICANT PROFILE -->

                <div class="application-details-profile">

                    <div class="application-details-avatar">
                        ${escapeHTML(initials)}
                    </div>

                    <div>

                        <h3>
                            ${escapeHTML(seller.store_name)}
                        </h3>

                        <p>
                            ${escapeHTML(seller.verification_status)}
                        </p>

                    </div>

                </div>


                <!-- APPLICANT INFORMATION -->

                <div class="details-section">

                    <h3>Applicant Information</h3>

                    <div class="details-grid">

                        <div class="detail-item">
                            <label>Applicant Name</label>
                            <p>${escapeHTML(applicantName)}</p>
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


                <!-- APPLICATION STATUS -->

                <div class="details-section">

                    <h3>Application Status</h3>

                    <div class="details-grid">

                        <div class="detail-item">
                            <label>Verification Status</label>

                            <p>
                                <span class="status-badge ${statusClass}">
                                    ${escapeHTML(seller.verification_status)}
                                </span>
                            </p>
                        </div>

                        <div class="detail-item">
                            <label>Seller Account Status</label>

                            <p>
                                <span class="account-status-badge ${accountClass}">
                                    ${accountStatus}
                                </span>
                            </p>
                        </div>

                        <div class="detail-item">
                            <label>Application Submitted</label>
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


        // Only pending applications can be reviewed
        const isPending = seller.verification_status === "PENDING";

        detailsActions.hidden = !isPending;

    }


    // =========================================
    // TABLE VIEW BUTTON
    // =========================================

    applicationTableBody.addEventListener("click", function (event) {

        const viewButton = event.target.closest('[data-action="view"]');

        if (!viewButton) {
            return;
        }

        const sellerId = Number(viewButton.dataset.id);

        openApplicationDetails(sellerId);

    });


    // =========================================
    // CLOSE DETAILS MODAL
    // =========================================

    function closeApplicationDetails() {

        applicationDetailsModal.hidden = true;

        selectedApplication = null;

    }


    closeDetailsModal.addEventListener("click", closeApplicationDetails);

    closeDetailsButton.addEventListener("click", closeApplicationDetails);


    // =========================================
    // OPEN REVIEW CONFIRMATION
    // =========================================

    function openReviewConfirmation(action) {

        if (!selectedApplication) {
            return;
        }

        if (selectedApplication.verification_status !== "PENDING") {

            showMessage(
                "Only pending applications can be reviewed.",
                "error"
            );

            return;

        }

        selectedAction = action;

        if (action === "APPROVED") {

            confirmationIcon.textContent = "✓";

            confirmationIcon.className = "confirmation-icon approve";

            confirmationTitle.textContent = "Approve Seller Application?";

            confirmationMessage.textContent =
                `Are you sure you want to approve ${selectedApplication.store_name}?`;

            confirmReviewButton.className = "btn-primary";

            confirmReviewButton.textContent = "Approve";

        }

        else {

            confirmationIcon.textContent = "✕";

            confirmationIcon.className = "confirmation-icon reject";

            confirmationTitle.textContent = "Reject Seller Application?";

            confirmationMessage.textContent =
                `Are you sure you want to reject ${selectedApplication.store_name}?`;

            confirmReviewButton.className = "btn-danger";

            confirmReviewButton.textContent = "Reject";

        }

        reviewConfirmModal.hidden = false;

    }


    // =========================================
    // APPROVE BUTTON
    // =========================================

    detailsApproveButton.addEventListener("click", function () {

        openReviewConfirmation("APPROVED");

    });


    // =========================================
    // REJECT BUTTON
    // =========================================

    detailsRejectButton.addEventListener("click", function () {

        openReviewConfirmation("REJECTED");

    });


    // =========================================
    // CANCEL REVIEW
    // =========================================

    cancelReviewButton.addEventListener("click", function () {

        reviewConfirmModal.hidden = true;

        selectedAction = null;

    });


    // =========================================
    // CONFIRM APPROVAL / REJECTION
    // =========================================

    async function confirmSellerReview() {

        if (!selectedApplication || !selectedAction) {
            return;
        }

        const sellerId = selectedApplication.id;

        const newStatus = selectedAction;

        confirmReviewButton.disabled = true;

        confirmReviewButton.textContent = "Processing...";

        try {

            const response = await apiRequest(
                `${API_URL}${sellerId}/verification/`,
                {
                    method: "PATCH",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        verification_status: newStatus
                    })
                }
            );

            const data = await parseApiResponse(response);

            // Close both modals
            reviewConfirmModal.hidden = true;

            applicationDetailsModal.hidden = true;

            selectedApplication = null;

            selectedAction = null;

            // Display success message
            showMessage(
                data.message || "Seller application updated successfully.",
                "success"
            );

            // Reload table and global counts
            await loadApplications();

        }

        catch (error) {

            console.error("Seller review error:", error);

            reviewConfirmModal.hidden = true;

            showMessage(
                error.message || "Unable to update seller application.",
                "error"
            );

        }

        finally {

            confirmReviewButton.disabled = false;

            confirmReviewButton.textContent = "Confirm";

        }

    }


    confirmReviewButton.addEventListener("click", confirmSellerReview);


    // =========================================
    // INITIAL PAGE LOAD
    // =========================================

    loadApplications();

});
