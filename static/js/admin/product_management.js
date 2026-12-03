
/* =========================================
   FARM TO HOME
   PRODUCT MANAGEMENT
========================================= */


/* =========================================
   1. API CONFIGURATION
========================================= */

const PRODUCT_API_URL = "/api/admin/products/";
const CATEGORY_API_URL = "/api/catalog/categories/";

const PAGE_SIZE = 2;


/* =========================================
   2. PAGE STATE
========================================= */

let currentProductId = null;
let productToDeactivate = null;

let currentPage = 1;
let totalProductsCount = 0;

let nextPageUrl = null;
let previousPageUrl = null;

let currentSearch = "";
let currentCategory = "";
let currentStatus = "";

let originalCategoryId = null;


/* =========================================
   3. DOM ELEMENTS
========================================= */

const totalProductsElement =
    document.getElementById("totalProducts");

const activeProductsElement =
    document.getElementById("activeProducts");

const inactiveProductsElement =
    document.getElementById("inactiveProducts");

const productTableBody =
    document.getElementById("productTableBody");

const searchInput =
    document.getElementById("searchInput");

const categoryFilter =
    document.getElementById("categoryFilter");

const statusFilter =
    document.getElementById("statusFilter");

const searchButton =
    document.getElementById("searchButton");

const clearButton =
    document.getElementById("clearButton");

const pageMessage =
    document.getElementById("pageMessage");

const paginationInfo =
    document.getElementById("paginationInfo");

const previousButton =
    document.getElementById("previousButton");

const nextButton =
    document.getElementById("nextButton");


/* Product form elements */

const productModal =
    document.getElementById("productModal");

const productForm =
    document.getElementById("productForm");

const productModalTitle =
    document.getElementById("productModalTitle");

const productName =
    document.getElementById("productName");

const productCategory =
    document.getElementById("productCategory");

const productDescription =
    document.getElementById("productDescription");

const productBaseUnit =
    document.getElementById("productBaseUnit");

const productStatus =
    document.getElementById("productStatus");

const formMessage =
    document.getElementById("formMessage");

const saveProductButton =
    document.getElementById("saveProductButton");


/* Product details elements */

const productDetailsModal =
    document.getElementById("productDetailsModal");

const productDetails =
    document.getElementById("productDetails");


/* Deactivation modal elements */

const deactivateModal =
    document.getElementById("deactivateModal");

const confirmDeactivateButton =
    document.getElementById("confirmDeactivateButton");


/* =========================================
   4. INITIALIZE PAGE
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    initializeProductManagement();

});


async function initializeProductManagement() {

    // Load categories into dropdowns.

    await loadCategories();

    // Load products into the table.

    await loadProducts();

    // Register all button and form events.

    initializeEventListeners();

}


/* =========================================
   5. COMMON HELPER FUNCTIONS
========================================= */


// Prevent HTML injection when displaying API data.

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


// Format date for display.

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


// Display page-level messages.

function showPageMessage(message, type = "info") {

    pageMessage.textContent = message;

    pageMessage.className = `page-message ${type}`;

    pageMessage.hidden = false;

}


function hidePageMessage() {

    pageMessage.hidden = true;

    pageMessage.textContent = "";

}


// Display form messages.

function showFormMessage(message, type = "error") {

    formMessage.textContent = message;

    formMessage.className = `form-message ${type}`;

    formMessage.hidden = false;

}


function hideFormMessage() {

    formMessage.hidden = true;

    formMessage.textContent = "";

}


// Open and close modals.

function openModal(modal) {

    modal.hidden = false;

}


function closeModal(modal) {

    modal.hidden = true;

}


// Convert API errors into readable messages.

function getErrorMessage(error) {

    return error.message || "Something went wrong.";

}


/* =========================================
   6. LOAD CATEGORIES
========================================= */

async function loadCategories() {

    try {

        const response = await apiRequest(
            CATEGORY_API_URL
        );

        const data = await parseApiResponse(response);

        // Public category API returns an array.

        if (!Array.isArray(data)) {

            throw new Error(
                "Invalid category response from server."
            );

        }

        populateCategoryDropdowns(data);

    } catch (error) {

        console.error(
            "Category loading error:",
            error
        );

        showPageMessage(
            "Unable to load categories. " + getErrorMessage(error),
            "error"
        );

    }

}


// Add active categories to both dropdowns.

function populateCategoryDropdowns(categories) {

    const activeCategories = categories.filter(
        category => category.is_active
    );

    const filterOptions = activeCategories.map(
        category => {

            return `
                <option value="${escapeHTML(category.id)}">
                    ${escapeHTML(category.name)}
                </option>
            `;

        }
    ).join("");


    const formOptions = activeCategories.map(
        category => {

            return `
                <option value="${escapeHTML(category.id)}">
                    ${escapeHTML(category.name)}
                </option>
            `;

        }
    ).join("");


    categoryFilter.innerHTML =
        '<option value="">All Categories</option>' +
        filterOptions;


    productCategory.innerHTML =
        '<option value="">Select Category</option>' +
        formOptions;

}


/* =========================================
   7. BUILD PRODUCT API URL
========================================= */

function buildProductUrl(page = 1) {

    const params = new URLSearchParams();

    params.set("page", page);

    params.set("page_size", PAGE_SIZE);


    if (currentSearch) {

        params.set("search", currentSearch);

    }


    if (currentCategory) {

        params.set("category", currentCategory);

    }


    if (currentStatus !== "") {

        params.set("is_active", currentStatus);

    }


    return `${PRODUCT_API_URL}?${params.toString()}`;

}


/* =========================================
   8. LOAD PRODUCTS
========================================= */

async function loadProducts(url = null) {

    productTableBody.innerHTML = `
        <tr>
            <td colspan="7" class="empty-state">
                Loading products...
            </td>
        </tr>
    `;

    try {

        const requestUrl = url || buildProductUrl(1);

        const response = await apiRequest(requestUrl);

        const data = await parseApiResponse(response);


        // Save pagination information.

        totalProductsCount = data.count;

        nextPageUrl = data.next;

        previousPageUrl = data.previous;


        // Extract current page number.

        const parsedUrl = new URL(
            requestUrl,
            window.location.origin
        );

        currentPage = Number(
            parsedUrl.searchParams.get("page") || 1
        );


        // Update summary cards.

        updateSummaryCards(data);


        // Display products.

        displayProducts(data.results || []);


        // Update pagination.

        updatePagination(data);


        hidePageMessage();


    } catch (error) {

        console.error(
            "Product loading error:",
            error
        );

        productTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    Unable to load products.
                </td>
            </tr>
        `;

        showPageMessage(
            getErrorMessage(error),
            "error"
        );

    }

}


/* =========================================
   9. UPDATE SUMMARY CARDS
========================================= */

function updateSummaryCards(data) {

    totalProductsElement.textContent =
        data.total_count ?? 0;

    activeProductsElement.textContent =
        data.active_count ?? 0;

    inactiveProductsElement.textContent =
        data.inactive_count ?? 0;

}


/* =========================================
   10. DISPLAY PRODUCTS
========================================= */

function displayProducts(products) {

    if (products.length === 0) {

        productTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">

                    <div class="empty-state-title">
                        No products found
                    </div>

                    <div class="empty-state-description">
                        Try changing your search or filters.
                    </div>

                </td>
            </tr>
        `;

        return;

    }


    productTableBody.innerHTML = products.map(
        product => {

            const statusClass = product.is_active
                ? "active"
                : "inactive";

            const statusText = product.is_active
                ? "Active"
                : "Inactive";

            const actionButton = product.is_active

                ? `
                    <button
                        type="button"
                        class="action-btn deactivate"
                        data-action="deactivate"
                        data-id="${escapeHTML(product.id)}"
                    >
                        Deactivate
                    </button>
                `

                : `
                    <button
                        type="button"
                        class="action-btn activate"
                        data-action="activate"
                        data-id="${escapeHTML(product.id)}"
                    >
                        Activate
                    </button>
                `;


            return `

                <tr>

                    <td>

                        <span class="product-name">
                            ${escapeHTML(product.name)}
                        </span>

                        <span class="product-id">
                            ID: ${escapeHTML(product.id)}
                        </span>

                    </td>


                    <td class="product-category">
                        ${escapeHTML(product.category_name || "—")}
                    </td>


                    <td>

                        <span class="product-unit">
                            ${escapeHTML(product.base_unit)}
                        </span>

                    </td>


                    <td>

                        <span class="seller-count">
                            ${escapeHTML(product.seller_listing_count ?? 0)}
                        </span>

                    </td>


                    <td>

                        <span class="product-status ${statusClass}">
                            ${statusText}
                        </span>

                    </td>


                    <td>
                        ${escapeHTML(formatDate(product.created_at))}
                    </td>


                    <td>

                        <div class="action-buttons">

                            <button
                                type="button"
                                class="action-btn"
                                data-action="view"
                                data-id="${escapeHTML(product.id)}"
                            >
                                View
                            </button>


                            <button
                                type="button"
                                class="action-btn"
                                data-action="edit"
                                data-id="${escapeHTML(product.id)}"
                            >
                                Edit
                            </button>


                            ${actionButton}

                        </div>

                    </td>

                </tr>

            `;

        }

    ).join("");

}


/* =========================================
   11. UPDATE PAGINATION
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
        `Showing ${start}-${end} of ${count} products`;


    previousButton.disabled = !previousPageUrl;

    nextButton.disabled = !nextPageUrl;

}


/* =========================================
   12. SEARCH AND FILTER PRODUCTS
========================================= */

function searchProducts() {

    currentSearch = searchInput.value.trim();

    currentCategory = categoryFilter.value;

    currentStatus = statusFilter.value;

    currentPage = 1;

    loadProducts(buildProductUrl(1));

}


/* =========================================
   13. OPEN ADD PRODUCT MODAL
========================================= */

function openAddProductModal() {

    currentProductId = null;

    originalCategoryId = null;

    productForm.reset();

    productModalTitle.textContent = "Add Product";

    saveProductButton.textContent = "Save Product";

    hideFormMessage();

    openModal(productModal);

}


/* =========================================
   14. OPEN EDIT PRODUCT MODAL
========================================= */

async function openEditProductModal(productId) {

    try {

        const response = await apiRequest(
            `${PRODUCT_API_URL}${productId}/`
        );

        const product = await parseApiResponse(response);


        currentProductId = product.id;

        originalCategoryId = String(product.category);


        productForm.reset();

        hideFormMessage();


        // Set product details in form.

        productName.value = product.name;

        productDescription.value =
            product.description || "";

        productBaseUnit.value = product.base_unit;

        productStatus.value = String(product.is_active);


        // Handle an inactive category assigned to an
        // existing product. Keep it selectable only
        // as its existing value.

        let categoryOption = Array.from(
            productCategory.options
        ).find(
            option => option.value === String(product.category)
        );


        if (!categoryOption) {

            categoryOption = document.createElement("option");

            categoryOption.value = String(product.category);

            categoryOption.textContent =
                `${product.category_name || "Current category"} (Inactive)`;

            productCategory.appendChild(categoryOption);

        }


        productCategory.value = String(product.category);


        productModalTitle.textContent = "Edit Product";

        saveProductButton.textContent = "Update Product";


        openModal(productModal);


    } catch (error) {

        console.error(
            "Product details error:",
            error
        );

        showPageMessage(
            getErrorMessage(error),
            "error"
        );

    }

}


/* =========================================
   15. SAVE PRODUCT
========================================= */

async function saveProduct(event) {

    event.preventDefault();


    hideFormMessage();


    // Basic form validation.

    if (!productForm.checkValidity()) {

        productForm.reportValidity();

        return;

    }


    const categoryId = productCategory.value;


    // Prepare product data.

    const productData = {

        name: productName.value.trim(),

        description: productDescription.value.trim(),

        base_unit: productBaseUnit.value,

        is_active: productStatus.value === "true"

    };


    // During editing, only send category if it changed.
    // This allows editing other fields when the product's
    // existing category has since become inactive.

    if (
        !currentProductId ||
        categoryId !== originalCategoryId
    ) {

        productData.category = Number(categoryId);

    }


    const isEditing = Boolean(currentProductId);

    const requestUrl = isEditing
        ? `${PRODUCT_API_URL}${currentProductId}/`
        : PRODUCT_API_URL;


    const requestMethod = isEditing
        ? "PATCH"
        : "POST";


    saveProductButton.disabled = true;

    saveProductButton.textContent = isEditing
        ? "Updating..."
        : "Saving...";


    try {

        const response = await apiRequest(
            requestUrl,
            {
                method: requestMethod,

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(productData)
            }
        );


        const data = await parseApiResponse(response);


        closeModal(productModal);


        showPageMessage(
            data.message || "Product saved successfully.",
            "success"
        );


        // Reload the current page.

        await loadProducts(
            buildProductUrl(currentPage)
        );


    } catch (error) {

        console.error(
            "Product save error:",
            error
        );

        showFormMessage(
            getErrorMessage(error),
            "error"
        );

    } finally {

        saveProductButton.disabled = false;

        saveProductButton.textContent = currentProductId
            ? "Update Product"
            : "Save Product";

    }

}


/* =========================================
   16. VIEW PRODUCT DETAILS
========================================= */

async function viewProductDetails(productId) {

    productDetails.innerHTML = "Loading product details...";

    openModal(productDetailsModal);


    try {

        const response = await apiRequest(
            `${PRODUCT_API_URL}${productId}/`
        );

        const product = await parseApiResponse(response);


        const statusClass = product.is_active
            ? "active"
            : "inactive";

        const statusText = product.is_active
            ? "Active"
            : "Inactive";


        productDetails.innerHTML = `

            <div class="detail-item">

                <label>Product ID</label>

                <p>${escapeHTML(product.id)}</p>

            </div>


            <div class="detail-item">

                <label>Product Name</label>

                <p>${escapeHTML(product.name)}</p>

            </div>


            <div class="detail-item">

                <label>Category</label>

                <p>${escapeHTML(product.category_name || "—")}</p>

            </div>


            <div class="detail-item">

                <label>Base Unit</label>

                <p>${escapeHTML(product.base_unit)}</p>

            </div>


            <div class="detail-item">

                <label>Status</label>

                <p>
                    <span class="product-status ${statusClass}">
                        ${statusText}
                    </span>
                </p>

            </div>


            <div class="detail-item">

                <label>Created Date</label>

                <p>${escapeHTML(formatDate(product.created_at))}</p>

            </div>


            <div class="detail-item">

                <label>Updated Date</label>

                <p>${escapeHTML(formatDate(product.updated_at))}</p>

            </div>


            <div class="detail-item full-width">

                <label>Description</label>

                <p>
                    ${escapeHTML(product.description || "No description provided.")}
                </p>

            </div>

        `;


    } catch (error) {

        console.error(
            "Product details error:",
            error
        );

        productDetails.textContent =
            getErrorMessage(error);

    }

}


/* =========================================
   17. OPEN DEACTIVATE MODAL
========================================= */

function openDeactivateModal(productId) {

    productToDeactivate = productId;

    openModal(deactivateModal);

}


/* =========================================
   18. DEACTIVATE PRODUCT
========================================= */

async function deactivateProduct() {

    if (!productToDeactivate) {
        return;
    }


    confirmDeactivateButton.disabled = true;

    confirmDeactivateButton.textContent = "Deactivating...";


    try {

        const response = await apiRequest(
            `${PRODUCT_API_URL}${productToDeactivate}/`,
            {
                method: "DELETE"
            }
        );


        const data = await parseApiResponse(response);


        closeModal(deactivateModal);

        productToDeactivate = null;


        showPageMessage(
            data?.message || "Product deactivated successfully.",
            "success"
        );


        await reloadAfterChange();


    } catch (error) {

        console.error(
            "Product deactivation error:",
            error
        );

        showPageMessage(
            getErrorMessage(error),
            "error"
        );

    } finally {

        confirmDeactivateButton.disabled = false;

        confirmDeactivateButton.textContent = "Deactivate";

    }

}


/* =========================================
   19. ACTIVATE PRODUCT
========================================= */

async function activateProduct(productId) {

    try {

        const response = await apiRequest(
            `${PRODUCT_API_URL}${productId}/`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    is_active: true
                })
            }
        );


        const data = await parseApiResponse(response);


        showPageMessage(
            data.message || "Product activated successfully.",
            "success"
        );


        await reloadAfterChange();


    } catch (error) {

        console.error(
            "Product activation error:",
            error
        );

        showPageMessage(
            getErrorMessage(error),
            "error"
        );

    }

}


/* =========================================
   20. RELOAD AFTER PRODUCT CHANGE
========================================= */

async function reloadAfterChange() {

    const url = buildProductUrl(currentPage);

    await loadProducts(url);


    // If the current page becomes empty after
    // deleting/deactivating its last matching product,
    // return to the previous page.

    if (
        productTableBody.querySelector(".empty-state") &&
        currentPage > 1
    ) {

        await loadProducts(
            buildProductUrl(currentPage - 1)
        );

    }

}


/* =========================================
   21. TABLE ACTION EVENT HANDLING
========================================= */

function handleProductTableClick(event) {

    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) {
        return;
    }


    const action = button.dataset.action;

    const productId = button.dataset.id;


    if (action === "view") {

        viewProductDetails(productId);

    }

    else if (action === "edit") {

        openEditProductModal(productId);

    }

    else if (action === "deactivate") {

        openDeactivateModal(productId);

    }

    else if (action === "activate") {

        activateProduct(productId);

    }

}


/* =========================================
   22. EVENT LISTENERS
========================================= */

function initializeEventListeners() {


    // Open Add Product modal.

    document.getElementById(
        "addProductButton"
    ).addEventListener(
        "click",
        openAddProductModal
    );


    // Search button.

    searchButton.addEventListener(
        "click",
        searchProducts
    );


    // Search using Enter key.

    searchInput.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Enter") {

                searchProducts();

            }

        }
    );


    // Apply filters when changed.

    categoryFilter.addEventListener(
        "change",
        searchProducts
    );

    statusFilter.addEventListener(
        "change",
        searchProducts
    );


    // Clear filters.

    clearButton.addEventListener(
        "click",
        function () {

            searchInput.value = "";

            categoryFilter.value = "";

            statusFilter.value = "";

            currentSearch = "";

            currentCategory = "";

            currentStatus = "";

            currentPage = 1;

            loadProducts(buildProductUrl(1));

        }
    );


    // Product form submission.

    productForm.addEventListener(
        "submit",
        saveProduct
    );


    // Table actions.

    productTableBody.addEventListener(
        "click",
        handleProductTableClick
    );


    // Pagination buttons.

    previousButton.addEventListener(
        "click",
        function () {

            if (previousPageUrl) {

                loadProducts(previousPageUrl);

            }

        }
    );


    nextButton.addEventListener(
        "click",
        function () {

            if (nextPageUrl) {

                loadProducts(nextPageUrl);

            }

        }
    );


    // Close product modal.

    document.getElementById(
        "closeProductModal"
    ).addEventListener(
        "click",
        function () {

            closeModal(productModal);

        }
    );


    document.getElementById(
        "cancelProductButton"
    ).addEventListener(
        "click",
        function () {

            closeModal(productModal);

        }
    );


    // Close product details modal.

    document.getElementById(
        "closeDetailsModal"
    ).addEventListener(
        "click",
        function () {

            closeModal(productDetailsModal);

        }
    );


    // Close deactivation modal.

    document.getElementById(
        "cancelDeactivateButton"
    ).addEventListener(
        "click",
        function () {

            closeModal(deactivateModal);

            productToDeactivate = null;

        }
    );


    // Confirm deactivation.

    confirmDeactivateButton.addEventListener(
        "click",
        deactivateProduct
    );


    // Close modals by clicking outside.

    [productModal, productDetailsModal, deactivateModal].forEach(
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


    // Close modal using Escape key.

    document.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Escape") {

                closeModal(productModal);

                closeModal(productDetailsModal);

                closeModal(deactivateModal);

            }

        }
    );

}
