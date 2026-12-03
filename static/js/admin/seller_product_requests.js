
/* =========================================
   FARM TO HOME
   SELLER PRODUCT REQUEST MANAGEMENT
========================================= */


/* =========================================
   1. API CONFIGURATION
========================================= */

const SELLER_LISTING_API_URL = "/api/admin/seller-listings/";

const LISTING_VERIFICATION_API_URL =
    "/api/admin/seller-listings/";

// Match the current backend pagination setting.
// Change to 10 when you restore page_size = 10.
const PAGE_SIZE = 2;


/* =========================================
   2. PAGE STATE
========================================= */

let currentPage = 1;

let nextPageUrl = null;
let previousPageUrl = null;

let currentSearch = "";
let currentStatus = "";

let currentListing = null;

let listingToReview = null;
let reviewDecision = null;


/* =========================================
   3. DOM ELEMENTS
========================================= */

// Summary cards

const totalRequestsElement =
    document.getElementById("totalRequests");

const pendingRequestsElement =
    document.getElementById("pendingRequests");

const approvedRequestsElement =
    document.getElementById("approvedRequests");

const rejectedRequestsElement =
    document.getElementById("rejectedRequests");


// Search and filters

const searchInput =
    document.getElementById("searchInput");

const statusFilter =
    document.getElementById("statusFilter");

const searchButton =
    document.getElementById("searchButton");

const clearButton =
    document.getElementById("clearButton");


// Table

const requestTableBody =
    document.getElementById("requestTableBody");

const pageMessage =
    document.getElementById("pageMessage");

const paginationInfo =
    document.getElementById("paginationInfo");

const previousButton =
    document.getElementById("previousButton");

const nextButton =
    document.getElementById("nextButton");


// Details modal

const listingDetailsModal =
    document.getElementById("listingDetailsModal");

const listingDetails =
    document.getElementById("listingDetails");

const detailsActions =
    document.getElementById("detailsActions");

const detailsApproveButton =
    document.getElementById("detailsApproveButton");

const detailsRejectButton =
    document.getElementById("detailsRejectButton");


// Confirmation modal

const reviewConfirmModal =
    document.getElementById("reviewConfirmModal");

const confirmationTitle =
    document.getElementById("confirmationTitle");

const confirmationMessage =
    document.getElementById("confirmationMessage");

const confirmationIcon =
    document.getElementById("confirmationIcon");

const confirmationContent =
    reviewConfirmModal.querySelector(".confirmation-modal");

const confirmReviewButton =
    document.getElementById("confirmReviewButton");


/* =========================================
   4. INITIALIZE PAGE
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        initializeSellerProductRequests();

    }
);


async function initializeSellerProductRequests() {

    initializeEventListeners();

    await loadSellerRequests();

}


/* =========================================
   5. HELPER FUNCTIONS
========================================= */


// Escape API data before inserting it into HTML.

function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        function (character) {

            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];

        }
    );

}


// Format dates.

function formatDate(dateValue) {

    if (!dateValue) {
        return "—";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


// Format money.

function formatPrice(price) {

    const amount = Number(price);

    if (!Number.isFinite(amount)) {
        return "—";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);

}


// Display messages.

function showPageMessage(message, type = "info") {

    pageMessage.textContent = message;

    pageMessage.className = `page-message ${type}`;

    pageMessage.hidden = false;

}


function hidePageMessage() {

    pageMessage.hidden = true;

    pageMessage.textContent = "";

}


// Modal helpers.

function openModal(modal) {

    modal.hidden = false;

}


function closeModal(modal) {

    modal.hidden = true;

}


// Get seller display name using available serializer fields.

function getSellerName(seller) {

    if (!seller || typeof seller !== "object") {
        return "Unknown seller";
    }

    return (
        seller.store_name ||
        seller.business_name ||
        seller.name ||
        "Seller"
    );

}


// Get seller email if the serializer provides it.

function getSellerEmail(seller) {

    if (!seller || typeof seller !== "object") {
        return "";
    }

    return seller.email || seller.user_email || "";

}


// Get seller phone if the serializer provides it.

function getSellerPhone(seller) {

    if (!seller || typeof seller !== "object") {
        return "";
    }

    return seller.phone_number || seller.phone || "";

}


// Get readable listing status.

function getStatusLabel(status) {

    const labels = {
        PENDING: "Pending",
        APPROVED: "Approved",
        REJECTED: "Rejected"
    };

    return labels[status] || status || "Unknown";

}


// Get status CSS class.

function getStatusClass(status) {

    const classes = {
        PENDING: "pending",
        APPROVED: "approved",
        REJECTED: "rejected"
    };

    return classes[status] || "";

}


/* =========================================
   6. BUILD API URL
========================================= */

function buildListingUrl(page = 1) {

    const params = new URLSearchParams();

    params.set("page", page);

    params.set("page_size", PAGE_SIZE);


    if (currentSearch) {

        params.set("search", currentSearch);

    }


    if (currentStatus) {

        params.set("listing_status", currentStatus);

    }


    return `${SELLER_LISTING_API_URL}?${params.toString()}`;

}


/* =========================================
   7. LOAD SELLER LISTINGS
========================================= */

async function loadSellerRequests(url = null) {

    requestTableBody.innerHTML = `
        <tr>
            <td colspan="7" class="empty-state">
                Loading seller requests...
            </td>
        </tr>
    `;

    try {

        const requestUrl = url || buildListingUrl(1);

        const response = await apiRequest(requestUrl);

        const data = await parseApiResponse(response);


        // Save pagination URLs.

        nextPageUrl = data.next;

        previousPageUrl = data.previous;


        // Find current page number from the URL.

        const parsedUrl = new URL(
            requestUrl,
            window.location.origin
        );

        currentPage = Number(
            parsedUrl.searchParams.get("page") || 1
        );


        // Update summary cards.

        updateSummaryCards(data);


        // Display listing records.

        displaySellerRequests(data.results || []);


        // Update pagination controls.

        updatePagination(data);


        hidePageMessage();


    } catch (error) {

        console.error(
            "Seller request loading error:",
            error
        );

        requestTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    Unable to load seller requests.
                </td>
            </tr>
        `;

        showPageMessage(
            error.message || "Unable to load seller requests.",
            "error"
        );

    }

}


/* =========================================
   8. UPDATE SUMMARY CARDS
========================================= */

function updateSummaryCards(data) {

    totalRequestsElement.textContent =
        data.total_count ?? data.count ?? 0;

    pendingRequestsElement.textContent =
        data.pending_count ?? 0;

    approvedRequestsElement.textContent =
        data.approved_count ?? 0;

    rejectedRequestsElement.textContent =
        data.rejected_count ?? 0;

}


/* =========================================
   9. DISPLAY SELLER REQUESTS
========================================= */

function displaySellerRequests(listings) {

    if (listings.length === 0) {

        requestTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">

                    <div class="empty-state-title">
                        No seller requests found
                    </div>

                    <div class="empty-state-description">
                        Try changing your search or status filter.
                    </div>

                </td>
            </tr>
        `;

        return;

    }


    requestTableBody.innerHTML = listings.map(
        listing => {

            const sellerName = getSellerName(
                listing.seller
            );

            const statusClass = getStatusClass(
                listing.listing_status
            );

            const statusLabel = getStatusLabel(
                listing.listing_status
            );


            // Only pending listings can be reviewed.

            let actionButtons = `
                <button
                    type="button"
                    class="action-btn"
                    data-action="view"
                    data-id="${escapeHTML(listing.id)}"
                >
                    View
                </button>
            `;


            if (listing.listing_status === "PENDING") {

                actionButtons += `

                    <button
                        type="button"
                        class="action-btn approve"
                        data-action="approve"
                        data-id="${escapeHTML(listing.id)}"
                    >
                        Approve
                    </button>

                    <button
                        type="button"
                        class="action-btn reject"
                        data-action="reject"
                        data-id="${escapeHTML(listing.id)}"
                    >
                        Reject
                    </button>

                `;

            }


            return `

                <tr>

                    <td>

                        <span class="request-product-name">
                            ${escapeHTML(listing.product_name)}
                        </span>

                        <span class="request-product-id">
                            Listing ID: ${escapeHTML(listing.id)}
                        </span>

                    </td>


                    <td>

                        <span class="request-seller-name">
                            ${escapeHTML(sellerName)}
                        </span>

                    </td>


                    <td>

                        <span class="request-price">
                            ${escapeHTML(formatPrice(listing.selling_price))}
                        </span>

                    </td>


                    <td>

                        <span class="request-stock">
                            ${escapeHTML(listing.available_quantity)}
                            ${escapeHTML(listing.base_unit || "")}
                        </span>

                    </td>


                    <td>

                        <span class="listing-status ${statusClass}">
                            ${escapeHTML(statusLabel)}
                        </span>

                    </td>


                    <td>
                        ${escapeHTML(formatDate(listing.created_at))}
                    </td>


                    <td>

                        <div class="request-actions">
                            ${actionButtons}
                        </div>

                    </td>

                </tr>

            `;

        }

    ).join("");

}


/* =========================================
   10. PAGINATION
========================================= */

function updatePagination(data) {

    const count = data.count || 0;

    const start = count === 0
        ? 0
        : ((currentPage - 1) * PAGE_SIZE) + 1;

    const end = Math.min(
        currentPage * PAGE_SIZE,
        count
    );


    paginationInfo.textContent =
        `Showing ${start}-${end} of ${count} requests`;


    previousButton.disabled = !previousPageUrl;

    nextButton.disabled = !nextPageUrl;

}


/* =========================================
   11. SEARCH AND FILTER
========================================= */

function searchSellerRequests() {

    currentSearch = searchInput.value.trim();

    currentStatus = statusFilter.value;

    currentPage = 1;

    loadSellerRequests(
        buildListingUrl(1)
    );

}


/* =========================================
   12. VIEW LISTING DETAILS
========================================= */

async function viewListingDetails(listingId) {

    listingDetails.innerHTML =
        "Loading listing details...";

    detailsActions.hidden = true;

    currentListing = null;

    openModal(listingDetailsModal);


    try {

        const response = await apiRequest(
            `${SELLER_LISTING_API_URL}${listingId}/`
        );

        const listing = await parseApiResponse(response);

        currentListing = listing;


        displayListingDetails(listing);


        // Only show review buttons for pending listings.

        const canReview =
            listing.listing_status === "PENDING";

        detailsActions.hidden = !canReview;


    } catch (error) {

        console.error(
            "Listing details error:",
            error
        );

        listingDetails.textContent =
            error.message || "Unable to load listing details.";

    }

}


/* =========================================
   13. DISPLAY LISTING DETAILS
========================================= */

function displayListingDetails(listing) {

    const seller = listing.seller || {};

    const sellerName = getSellerName(seller);

    const sellerEmail = getSellerEmail(seller);

    const sellerPhone = getSellerPhone(seller);


    const statusClass = getStatusClass(
        listing.listing_status
    );


    // Build product image HTML.

    let imagesHTML = "";

    if (listing.images && listing.images.length > 0) {

        imagesHTML = listing.images.map(
            image => {

                const imageUrl = image.image;

                if (!imageUrl) {
                    return "";
                }

                return `

                    <div class="listing-image-wrapper">

                        <img
                            src="${escapeHTML(imageUrl)}"
                            alt="Seller product image"
                            loading="lazy"
                        >

                        ${
                            image.is_primary
                                ? '<span class="primary-image-label">Primary</span>'
                                : ''
                        }

                    </div>

                `;

            }

        ).join("");

    }


    if (!imagesHTML) {

        imagesHTML = `
            <div class="no-listing-images">
                No product images uploaded.
            </div>
        `;

    }


    listingDetails.innerHTML = `

        <!-- SELLER INFORMATION -->

        <h3 class="listing-section-title">
            Seller Information
        </h3>

        <div class="listing-seller-card">

            <div class="listing-details-grid">

                <div class="listing-detail-item">

                    <label>Seller Name</label>

                    <p>${escapeHTML(sellerName)}</p>

                </div>


                <div class="listing-detail-item">

                    <label>Seller ID</label>

                    <p>${escapeHTML(seller.id ?? "—")}</p>

                </div>


                ${
                    sellerEmail
                        ? `
                            <div class="listing-detail-item">
                                <label>Email</label>
                                <p>${escapeHTML(sellerEmail)}</p>
                            </div>
                        `
                        : ""
                }


                ${
                    sellerPhone
                        ? `
                            <div class="listing-detail-item">
                                <label>Phone</label>
                                <p>${escapeHTML(sellerPhone)}</p>
                            </div>
                        `
                        : ""
                }

            </div>

        </div>


        <!-- PRODUCT INFORMATION -->

        <h3 class="listing-section-title">
            Product Information
        </h3>

        <div class="listing-details-grid">

            <div class="listing-detail-item">

                <label>Product Name</label>

                <p>${escapeHTML(listing.product_name)}</p>

            </div>


            <div class="listing-detail-item">

                <label>Category</label>

                <p>${escapeHTML(listing.category_name)}</p>

            </div>


            <div class="listing-detail-item">

                <label>Base Unit</label>

                <p>${escapeHTML(listing.base_unit)}</p>

            </div>


            <div class="listing-detail-item">

                <label>Listing Status</label>

                <p>
                    <span class="listing-status ${statusClass}">
                        ${escapeHTML(getStatusLabel(listing.listing_status))}
                    </span>
                </p>

            </div>


            <div class="listing-detail-item full-width">

                <label>Description</label>

                <p>
                    ${escapeHTML(listing.product_description || "No description provided.")}
                </p>

            </div>

        </div>


        <!-- SELLING INFORMATION -->

        <h3 class="listing-section-title">
            Selling Information
        </h3>

        <div class="listing-details-grid">

            <div class="listing-detail-item">

                <label>Selling Price</label>

                <p>${escapeHTML(formatPrice(listing.selling_price))}</p>

            </div>


            <div class="listing-detail-item">

                <label>Available Quantity</label>

                <p>
                    ${escapeHTML(listing.available_quantity)}
                    ${escapeHTML(listing.base_unit || "")}
                </p>

            </div>


            <div class="listing-detail-item">

                <label>Minimum Order Quantity</label>

                <p>
                    ${escapeHTML(listing.minimum_order_quantity)}
                    ${escapeHTML(listing.base_unit || "")}
                </p>

            </div>


            <div class="listing-detail-item">

                <label>Currently Available</label>

                <p>${listing.is_available ? "Yes" : "No"}</p>

            </div>


            <div class="listing-detail-item">

                <label>Submitted Date</label>

                <p>${escapeHTML(formatDate(listing.created_at))}</p>

            </div>


            <div class="listing-detail-item">

                <label>Last Updated</label>

                <p>${escapeHTML(formatDate(listing.updated_at))}</p>

            </div>

        </div>


        <!-- PRODUCT IMAGES -->

        <h3 class="listing-section-title">
            Product Images
        </h3>

        <div class="listing-images">
            ${imagesHTML}
        </div>

    `;

}


/* =========================================
   14. OPEN REVIEW CONFIRMATION
========================================= */

function openReviewConfirmation(listing, decision) {

    if (listing.listing_status !== "PENDING") {

        showPageMessage(
            "Only pending listings can be reviewed.",
            "error"
        );

        return;

    }


    listingToReview = listing.id;

    reviewDecision = decision;


    if (decision === "APPROVED") {

        confirmationTitle.textContent =
            "Approve Seller Listing?";

        confirmationMessage.textContent =
            "Are you sure you want to approve this seller product listing?";

        confirmationIcon.textContent = "✓";

        confirmationContent.classList.remove("reject");

        confirmReviewButton.textContent = "Approve Listing";

        confirmReviewButton.className = "btn-primary";

    } else {

        confirmationTitle.textContent =
            "Reject Seller Listing?";

        confirmationMessage.textContent =
            "Are you sure you want to reject this seller product listing?";

        confirmationIcon.textContent = "!";

        confirmationContent.classList.add("reject");

        confirmReviewButton.textContent = "Reject Listing";

        confirmReviewButton.className = "btn-danger";

    }


    openModal(reviewConfirmModal);

}


/* =========================================
   15. SUBMIT APPROVAL OR REJECTION
========================================= */

async function submitListingReview() {

    if (!listingToReview || !reviewDecision) {
        return;
    }


    confirmReviewButton.disabled = true;

    confirmReviewButton.textContent = "Processing...";


    try {

        const response = await apiRequest(
            `${LISTING_VERIFICATION_API_URL}${listingToReview}/verify/`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    listing_status: reviewDecision

                })

            }
        );


        const data = await parseApiResponse(response);


        closeModal(reviewConfirmModal);

        closeModal(listingDetailsModal);


        const successMessage =
            reviewDecision === "APPROVED"
                ? "Seller product listing approved successfully."
                : "Seller product listing rejected successfully.";


        showPageMessage(
            data?.message || successMessage,
            "success"
        );


        // Clear review state.

        listingToReview = null;

        reviewDecision = null;

        currentListing = null;


        // Reload the current table page.

        await reloadAfterReview();


    } catch (error) {

        console.error(
            "Listing review error:",
            error
        );

        showPageMessage(
            error.message || "Unable to review seller listing.",
            "error"
        );

    } finally {

        confirmReviewButton.disabled = false;

    }

}


/* =========================================
   16. RELOAD AFTER REVIEW
========================================= */

async function reloadAfterReview() {

    await loadSellerRequests(
        buildListingUrl(currentPage)
    );


    // If the current page has become empty,
    // move back one page.

    if (
        requestTableBody.querySelector(".empty-state") &&
        currentPage > 1
    ) {

        await loadSellerRequests(
            buildListingUrl(currentPage - 1)
        );

    }

}


/* =========================================
   17. TABLE ACTIONS
========================================= */

async function handleRequestTableClick(event) {

    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) {
        return;
    }


    const action = button.dataset.action;

    const listingId = button.dataset.id;


    if (action === "view") {

        await viewListingDetails(listingId);

        return;

    }


    // Fetch listing detail before starting a review.
    // The backend also validates that it is still pending.

    if (
        action === "approve" ||
        action === "reject"
    ) {

        try {

            const response = await apiRequest(
                `${SELLER_LISTING_API_URL}${listingId}/`
            );

            const listing = await parseApiResponse(response);


            openReviewConfirmation(
                listing,
                action === "approve"
                    ? "APPROVED"
                    : "REJECTED"
            );


        } catch (error) {

            showPageMessage(
                error.message || "Unable to retrieve listing.",
                "error"
            );

        }

    }

}


/* =========================================
   18. EVENT LISTENERS
========================================= */

function initializeEventListeners() {


    // Search button.

    searchButton.addEventListener(
        "click",
        searchSellerRequests
    );


    // Search using Enter.

    searchInput.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Enter") {

                searchSellerRequests();

            }

        }
    );


    // Apply status filter.

    statusFilter.addEventListener(
        "change",
        searchSellerRequests
    );


    // Clear search and filters.

    clearButton.addEventListener(
        "click",
        function () {

            searchInput.value = "";

            statusFilter.value = "";

            currentSearch = "";

            currentStatus = "";

            currentPage = 1;

            loadSellerRequests(
                buildListingUrl(1)
            );

        }
    );


    // Table action buttons.

    requestTableBody.addEventListener(
        "click",
        handleRequestTableClick
    );


    // Previous page.

    previousButton.addEventListener(
        "click",
        function () {

            if (previousPageUrl) {

                loadSellerRequests(previousPageUrl);

            }

        }
    );


    // Next page.

    nextButton.addEventListener(
        "click",
        function () {

            if (nextPageUrl) {

                loadSellerRequests(nextPageUrl);

            }

        }
    );


    // Close details modal.

    document.getElementById(
        "closeDetailsModal"
    ).addEventListener(
        "click",
        function () {

            closeModal(listingDetailsModal);

        }
    );


    document.getElementById(
        "closeDetailsButton"
    ).addEventListener(
        "click",
        function () {

            closeModal(listingDetailsModal);

        }
    );


    // Approve from details modal.

    detailsApproveButton.addEventListener(
        "click",
        function () {

            if (currentListing) {

                openReviewConfirmation(
                    currentListing,
                    "APPROVED"
                );

            }

        }
    );


    // Reject from details modal.

    detailsRejectButton.addEventListener(
        "click",
        function () {

            if (currentListing) {

                openReviewConfirmation(
                    currentListing,
                    "REJECTED"
                );

            }

        }
    );


    // Cancel confirmation.

    document.getElementById(
        "cancelReviewButton"
    ).addEventListener(
        "click",
        function () {

            closeModal(reviewConfirmModal);

            listingToReview = null;

            reviewDecision = null;

        }
    );


    // Confirm approval or rejection.

    confirmReviewButton.addEventListener(
        "click",
        submitListingReview
    );


    // Close modals by clicking outside.

    [
        listingDetailsModal,
        reviewConfirmModal
    ].forEach(
        modal => {

            modal.addEventListener(
                "click",
                function (event) {

                    if (event.target === modal) {

                        closeModal(modal);

                    }

                }
            );

        }
    );


    // Close modals using Escape.

    document.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Escape") {

                closeModal(listingDetailsModal);

                closeModal(reviewConfirmModal);

            }

        }
    );

}
