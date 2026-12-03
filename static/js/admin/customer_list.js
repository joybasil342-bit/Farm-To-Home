
document.addEventListener("DOMContentLoaded", function () {

    // API endpoint
    const API_URL = "/api/admin/customers/";

    // Keep this equal to the backend pagination page size.
    const PAGE_SIZE = 2;

    // Current page number
    let currentPage = 1;

    // Store the currently displayed customers
    let customers = [];

    // Get HTML elements
    const totalCustomers = document.getElementById("totalCustomers");
    const activeCustomers = document.getElementById("activeCustomers");
    const inactiveCustomers = document.getElementById("inactiveCustomers");

    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");

    const searchButton = document.getElementById("searchButton");
    const clearButton = document.getElementById("clearButton");

    const customerTableBody = document.getElementById("customerTableBody");
    const pageMessage = document.getElementById("pageMessage");

    const paginationInfo = document.getElementById("paginationInfo");
    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");

    const customerDetailsModal = document.getElementById("customerDetailsModal");
    const customerDetails = document.getElementById("customerDetails");
    const closeCustomerModal = document.getElementById("closeCustomerModal");


    // Escape HTML before inserting API data into the page.
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }


    // Format dates for display.
    function formatDate(value) {
        if (!value) {
            return "Not provided";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }


    // Show a message on the page.
    function showMessage(message, type = "error") {
        pageMessage.textContent = message;
        pageMessage.className = `page-message ${type}`;
    }


    // Clear the page message.
    function clearMessage() {
        pageMessage.textContent = "";
        pageMessage.className = "page-message";
    }


    // Load customers from the backend.
    async function loadCustomers(page = 1) {

        currentPage = page;

        clearMessage();

        customerTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="table-loading">
                    Loading customers...
                </td>
            </tr>
        `;

        previousButton.disabled = true;
        nextButton.disabled = true;

        try {

            // Create query parameters.
            const params = new URLSearchParams();

            params.append("page", currentPage);
            params.append("page_size", PAGE_SIZE);

            const searchValue = searchInput.value.trim();
            const statusValue = statusFilter.value;

            if (searchValue) {
                params.append("search", searchValue);
            }

            if (statusValue) {
                params.append("is_active", statusValue);
            }

            const url = `${API_URL}?${params.toString()}`;

            // Send GET request using the shared API helper.
            const response = await apiRequest(url);

            // Convert the response into JSON.
            const data = await parseApiResponse(response);

            customers = data.results || [];

            // Update summary cards.
            updateSummary(data);

            // Display customer records.
            displayCustomers(customers);

            // Update pagination.
            updatePagination(data);

        } catch (error) {

            console.error("Customer loading error:", error);

            customerTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-loading">
                        Unable to load customers.
                    </td>
                </tr>
            `;

            paginationInfo.textContent = "Unable to load customer data.";

            showMessage(
                error.message || "Something went wrong while loading customers."
            );
        }
    }


    // Update the three summary cards.
    function updateSummary(data) {

        totalCustomers.textContent = data.total_count ?? 0;
        activeCustomers.textContent = data.active_count ?? 0;
        inactiveCustomers.textContent = data.inactive_count ?? 0;
    }


    // Display customers inside the table.
    function displayCustomers(customerList) {

        if (customerList.length === 0) {

            customerTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-loading">
                        No customers found.
                    </td>
                </tr>
            `;

            return;
        }

        customerTableBody.innerHTML = customerList.map(function (customer) {

            const fullName =
                `${customer.first_name || ""} ${customer.last_name || ""}`.trim()
                || "Unnamed Customer";

            const accountStatus = customer.is_active
                ? "Active"
                : "Inactive";

            const verificationStatus = customer.email_verified
                ? "Verified"
                : "Not Verified";

            const statusClass = customer.is_active
                ? "account-active"
                : "account-inactive";

            const verificationClass = customer.email_verified
                ? "verification-verified"
                : "verification-unverified";

            return `
                <tr>
                    <td>
                        <div class="customer-info">
                            <div class="customer-avatar">
                                ${escapeHTML(fullName.charAt(0).toUpperCase())}
                            </div>

                            <span>${escapeHTML(fullName)}</span>
                        </div>
                    </td>

                    <td>${escapeHTML(customer.email || "Not provided")}</td>

                    <td>${escapeHTML(customer.phone_number || "Not provided")}</td>

                    <td>
                        <span class="verification-badge ${verificationClass}">
                            ${verificationStatus}
                        </span>
                    </td>

                    <td>
                        <span class="account-status-badge ${statusClass}">
                            ${accountStatus}
                        </span>
                    </td>

                    <td>${formatDate(customer.created_at)}</td>

                    <td>
                        <button
                            type="button"
                            class="btn-view"
                            data-customer-id="${Number(customer.id)}"
                        >
                            View
                        </button>
                    </td>
                </tr>
            `;

        }).join("");
    }


    // Update pagination information and buttons.
    function updatePagination(data) {

        const total = data.count || 0;
        const start = total === 0
            ? 0
            : (currentPage - 1) * PAGE_SIZE + 1;

        const end = Math.min(currentPage * PAGE_SIZE, total);

        paginationInfo.textContent =
            `Showing ${start}-${end} of ${total} customers`;

        previousButton.disabled = !data.previous;
        nextButton.disabled = !data.next;
    }


    // Open the customer details modal.
    function openCustomerDetails(customerId) {

        const customer = customers.find(function (item) {
            return item.id === customerId;
        });

        if (!customer) {
            showMessage("Customer details could not be found.");
            return;
        }

        const fullName =
            `${customer.first_name || ""} ${customer.last_name || ""}`.trim()
            || "Unnamed Customer";

        const accountStatus = customer.is_active
            ? "Active"
            : "Inactive";

        const verificationStatus = customer.email_verified
            ? "Verified"
            : "Not Verified";

        const profileImage = customer.profile_image
            ? `<img src="${escapeHTML(customer.profile_image)}"
                    alt="Customer profile"
                    class="customer-details-avatar">`
            : `<div class="customer-details-avatar">
                    ${escapeHTML(fullName.charAt(0).toUpperCase())}
               </div>`;

        customerDetails.innerHTML = `

            <div class="customer-details-profile">
                ${profileImage}

                <div>
                    <h3>${escapeHTML(fullName)}</h3>
                    <p>${escapeHTML(customer.email || "Not provided")}</p>
                </div>
            </div>

            <div class="details-section">
                <h3>Personal Information</h3>

                <div class="details-grid">

                    <div class="detail-item">
                        <span>Customer ID</span>
                        <strong>${escapeHTML(customer.id)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>User ID</span>
                        <strong>${escapeHTML(customer.user_id)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Phone Number</span>
                        <strong>${escapeHTML(customer.phone_number || "Not provided")}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Date of Birth</span>
                        <strong>${formatDate(customer.date_of_birth)}</strong>
                    </div>

                </div>
            </div>

            <div class="details-section">
                <h3>Account Information</h3>

                <div class="details-grid">

                    <div class="detail-item">
                        <span>Email Verification</span>
                        <strong>${verificationStatus}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Account Status</span>
                        <strong>${accountStatus}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Registered On</span>
                        <strong>${formatDate(customer.created_at)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Last Updated</span>
                        <strong>${formatDate(customer.updated_at)}</strong>
                    </div>

                </div>
            </div>
        `;

        customerDetailsModal.classList.add("active");
    }


    // Search button.
    searchButton.addEventListener("click", function () {
        loadCustomers(1);
    });


    // Pressing Enter in the search input also performs a search.
    searchInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {
            loadCustomers(1);
        }
    });


    // Apply status filter.
    statusFilter.addEventListener("change", function () {
        loadCustomers(1);
    });


    // Clear search and filters.
    clearButton.addEventListener("click", function () {

        searchInput.value = "";
        statusFilter.value = "";

        loadCustomers(1);
    });


    // Previous page.
    previousButton.addEventListener("click", function () {

        if (currentPage > 1) {
            loadCustomers(currentPage - 1);
        }
    });


    // Next page.
    nextButton.addEventListener("click", function () {
        loadCustomers(currentPage + 1);
    });


    // Handle View button clicks using event delegation.
    customerTableBody.addEventListener("click", function (event) {

        const viewButton = event.target.closest("[data-customer-id]");

        if (!viewButton) {
            return;
        }

        const customerId = Number(viewButton.dataset.customerId);

        openCustomerDetails(customerId);
    });


    // Close the details modal.
    closeCustomerModal.addEventListener("click", function () {
        customerDetailsModal.classList.remove("active");
    });


    // Close modal when clicking outside its content.
    customerDetailsModal.addEventListener("click", function (event) {

        if (event.target === customerDetailsModal) {
            customerDetailsModal.classList.remove("active");
        }
    });


    // Initial API call when the page loads.
    loadCustomers(1);

});
