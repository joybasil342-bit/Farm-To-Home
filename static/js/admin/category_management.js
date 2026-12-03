
document.addEventListener("DOMContentLoaded", function () {

    // =============================================
    // 1. GET HTML ELEMENTS
    // =============================================

    const categoryTableBody = document.getElementById("categoryTableBody");

    const totalCategories = document.getElementById("totalCategories");
    const activeCategories = document.getElementById("activeCategories");
    const inactiveCategories = document.getElementById("inactiveCategories");

    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");
    const searchButton = document.getElementById("searchButton");
    const clearButton = document.getElementById("clearButton");

    const pageMessage = document.getElementById("pageMessage");

    const addCategoryButton = document.getElementById("addCategoryButton");

    const categoryModal = document.getElementById("categoryModal");
    const categoryModalTitle = document.getElementById("categoryModalTitle");
    const categoryForm = document.getElementById("categoryForm");

    const categoryName = document.getElementById("categoryName");
    const categoryDescription = document.getElementById("categoryDescription");
    const categoryImage = document.getElementById("categoryImage");
    const categoryStatus = document.getElementById("categoryStatus");
    const imagePreview = document.getElementById("imagePreview");

    const formMessage = document.getElementById("formMessage");
    const saveCategoryButton = document.getElementById("saveCategoryButton");

    const closeCategoryModal = document.getElementById("closeCategoryModal");
    const cancelCategoryButton = document.getElementById("cancelCategoryButton");

    const categoryDetailsModal = document.getElementById("categoryDetailsModal");
    const categoryDetails = document.getElementById("categoryDetails");
    const closeDetailsModal = document.getElementById("closeDetailsModal");

    const deactivateModal = document.getElementById("deactivateModal");
    const closeDeactivateModal = document.getElementById("closeDeactivateModal");
    const cancelDeactivateButton = document.getElementById("cancelDeactivateButton");
    const confirmDeactivateButton = document.getElementById("confirmDeactivateButton");

    // Pagination elements

    const paginationInfo = document.getElementById("paginationInfo");
    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");


    // =============================================
    // 2. API CONFIGURATION AND PAGE STATE
    // =============================================

    const API_URL = "/api/admin/categories/";

    const PAGE_SIZE = 10;

    let allCategories = [];

    let currentCategoryId = null;
    let categoryToDeactivate = null;

    let currentSearch = "";
    let currentStatus = "";

    let currentPage = 1;
    let totalCategoriesCount = 0;

    let nextPageUrl = null;
    let previousPageUrl = null;


    // =============================================
    // 3. CHECK SHARED API FUNCTIONS
    // =============================================

    if (
        typeof apiRequest !== "function" ||
        typeof getAccessToken !== "function" ||
        typeof logout !== "function" ||
        typeof parseApiResponse !== "function"
    ) {

        showMessage(
            "Authentication functions are unavailable. Check api.js.",
            true
        );

        return;
    }


    if (!getAccessToken()) {
        logout();
        return;
    }


    // =============================================
    // 4. MESSAGE FUNCTIONS
    // =============================================

    function showMessage(message, isError = false) {

        pageMessage.textContent = message;

        pageMessage.classList.toggle("error", isError);

    }


    function showFormMessage(message, isError = false) {

        formMessage.textContent = message;

        formMessage.classList.toggle("error", isError);

    }


    // =============================================
    // 5. HELPER FUNCTIONS
    // =============================================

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


    function formatDate(dateValue) {

        if (!dateValue) {
            return "—";
        }

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    }


    function getCategoryStatus(category) {

        if (category.is_active) {

            return `
                <span class="category-status active">
                    Active
                </span>
            `;

        }

        return `
            <span class="category-status inactive">
                Inactive
            </span>
        `;

    }


    function getCategoryImage(imageUrl) {

        if (imageUrl) {

            return `
                <img
                    src="${escapeHTML(imageUrl)}"
                    class="category-image"
                    alt="Category image"
                >
            `;

        }

        return `
            <div class="category-image-placeholder">
                No image
            </div>
        `;

    }


    // =============================================
    // 6. BUILD API URL WITH FILTERS
    // =============================================

    function buildCategoryUrl(pageNumber = 1) {

        const params = new URLSearchParams();

        if (currentSearch) {

            params.append(
                "search",
                currentSearch
            );

        }

        if (currentStatus) {

            params.append(
                "is_active",
                currentStatus
            );

        }

        params.append(
            "page",
            pageNumber
        );

        return `${API_URL}?${params.toString()}`;

    }


    function getCurrentPageUrl() {

        return buildCategoryUrl(currentPage);

    }


    // =============================================
    // 7. UPDATE SUMMARY CARDS
    // =============================================

    function updateSummary(data) {

        totalCategories.textContent =
            data.count ?? 0;

        activeCategories.textContent =
            data.active_count ?? 0;

        inactiveCategories.textContent =
            data.inactive_count ?? 0;

    }


    // =============================================
    // 8. DISPLAY CATEGORY TABLE
    // =============================================

    function displayCategories(categories) {

        categoryTableBody.innerHTML = "";

        if (!categories || categories.length === 0) {

            categoryTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-message">
                        No categories found.
                    </td>
                </tr>
            `;

            return;
        }


        categories.forEach(function (category) {

            const row = document.createElement("tr");

            row.innerHTML = `

                <td>
                    ${getCategoryImage(category.image)}
                </td>

                <td>
                    <span class="category-name">
                        ${escapeHTML(category.name)}
                    </span>
                </td>

                <td>
                    ${escapeHTML(category.slug)}
                </td>

                <td>
                    <div class="category-description">
                        ${escapeHTML(category.description || "—")}
                    </div>
                </td>

                <td>
                    ${getCategoryStatus(category)}
                </td>

                <td>
                    ${formatDate(category.created_at)}
                </td>

                <td>

                    <div class="category-actions">

                        <button
                            type="button"
                            class="category-view-button"
                            data-action="view"
                            data-id="${escapeHTML(category.id)}"
                        >
                            View
                        </button>

                        <button
                            type="button"
                            class="category-edit-button"
                            data-action="edit"
                            data-id="${escapeHTML(category.id)}"
                        >
                            Edit
                        </button>

                        <button
                            type="button"
                            class="category-toggle-button"
                            data-action="toggle"
                            data-id="${escapeHTML(category.id)}"
                        >
                            ${category.is_active ? "Deactivate" : "Activate"}
                        </button>

                    </div>

                </td>

            `;

            categoryTableBody.appendChild(row);

        });

    }


    // =============================================
    // 9. UPDATE PAGINATION INFORMATION
    // =============================================

    function updatePaginationInfo() {

        const start = totalCategoriesCount === 0
            ? 0
            : ((currentPage - 1) * PAGE_SIZE) + 1;

        const end = Math.min(
            currentPage * PAGE_SIZE,
            totalCategoriesCount
        );

        paginationInfo.textContent =
            `Showing ${start}–${end} of ${totalCategoriesCount} categories`;

        previousButton.disabled = !previousPageUrl;

        nextButton.disabled = !nextPageUrl;

    }


    // =============================================
    // 10. LOAD CATEGORIES FROM BACKEND
    // =============================================

    async function loadCategories(
        url = API_URL,
        pageNumber = 1
    ) {

        showMessage("Loading categories...");

        categoryTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="table-message">
                    Loading categories...
                </td>
            </tr>
        `;

        paginationInfo.textContent = "";

        previousButton.disabled = true;
        nextButton.disabled = true;

        try {

            const response = await apiRequest(url);

            const data = await parseApiResponse(response);


            // Check the response structure.

            if (!data || !Array.isArray(data.results)) {

                throw new Error(
                    "Invalid category API response."
                );

            }


            // Save current page data.

            allCategories = data.results;

            currentPage = pageNumber;

            totalCategoriesCount = data.count;


            // Save pagination URLs.

            nextPageUrl = data.next;

            previousPageUrl = data.previous;


            // Update summary cards.

            updateSummary(data);


            // Display categories returned by backend.

            displayCategories(allCategories);


            // Update pagination.

            updatePaginationInfo();


            showMessage("Categories loaded successfully.");

        } catch (error) {

            console.error(
                "Category loading error:",
                error
            );

            showMessage(
                error.message || "Unable to load categories.",
                true
            );

            categoryTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="table-message">
                        Unable to load categories.
                    </td>
                </tr>
            `;

            paginationInfo.textContent =
                "Unable to load categories.";

            nextPageUrl = null;
            previousPageUrl = null;

        }

    }


    // =============================================
    // 11. SERVER-SIDE SEARCH
    // =============================================

    function searchCategories() {

        currentSearch = searchInput.value.trim();

        currentStatus = statusFilter.value;

        // New filters always start at page 1.

        loadCategories(
            buildCategoryUrl(1),
            1
        );

    }


    // =============================================
    // 12. OPEN AND CLOSE MODALS
    // =============================================

    function openModal(modal) {

        modal.classList.add("open");

        modal.setAttribute("aria-hidden", "false");

    }


    function closeModal(modal) {

        modal.classList.remove("open");

        modal.setAttribute("aria-hidden", "true");

    }


    // =============================================
    // 13. RESET CATEGORY FORM
    // =============================================

    function resetCategoryForm() {

        categoryForm.reset();

        currentCategoryId = null;

        imagePreview.innerHTML = "";

        showFormMessage("");

        categoryModalTitle.textContent = "Add Category";

        saveCategoryButton.textContent = "Save Category";

    }


    // =============================================
    // 14. CREATE CATEGORY FORM
    // =============================================

    function openCreateForm() {

        resetCategoryForm();

        openModal(categoryModal);

    }


    // =============================================
    // 15. IMAGE PREVIEW
    // =============================================

    categoryImage.addEventListener("change", function () {

        const file = categoryImage.files[0];

        imagePreview.innerHTML = "";

        if (!file) {
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            showFormMessage(
                "Only JPEG, PNG and WebP images are allowed.",
                true
            );

            categoryImage.value = "";

            return;
        }

        const image = document.createElement("img");

        const imageUrl = URL.createObjectURL(file);

        image.src = imageUrl;

        image.alt = "Category image preview";

        imagePreview.appendChild(image);

        image.onload = function () {
            URL.revokeObjectURL(imageUrl);
        };

        showFormMessage("");

    });


    // =============================================
    // 16. CREATE OR UPDATE CATEGORY
    // =============================================

    categoryForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const formData = new FormData();

        formData.append(
            "name",
            categoryName.value.trim()
        );

        formData.append(
            "description",
            categoryDescription.value.trim()
        );

        formData.append(
            "is_active",
            categoryStatus.value
        );

        if (categoryImage.files[0]) {

            formData.append(
                "image",
                categoryImage.files[0]
            );

        }


        let url = API_URL;

        let method = "POST";


        if (currentCategoryId !== null) {

            url = API_URL + currentCategoryId + "/";

            method = "PATCH";

        }


        saveCategoryButton.disabled = true;

        showFormMessage("Saving category...");


        try {

            const response = await apiRequest(url, {

                method: method,

                body: formData

            });

            const data = await parseApiResponse(response);


            closeModal(categoryModal);

            resetCategoryForm();


            showMessage(
                data.message || "Category saved successfully."
            );


            // Reload page 1 after creating.
            // Preserve filters when editing.

            if (method === "POST") {

                await loadCategories(
                    buildCategoryUrl(1),
                    1
                );

            } else {

                await loadCategories(
                    getCurrentPageUrl(),
                    currentPage
                );

            }

        } catch (error) {

            console.error(
                "Category save error:",
                error
            );

            showFormMessage(
                error.message || "Unable to save category.",
                true
            );

        } finally {

            saveCategoryButton.disabled = false;

        }

    });


    // =============================================
    // 17. EDIT CATEGORY
    // =============================================

    async function editCategory(categoryId) {

        try {

            const response = await apiRequest(
                API_URL + categoryId + "/"
            );

            const category = await parseApiResponse(response);


            currentCategoryId = category.id;

            categoryModalTitle.textContent = "Edit Category";

            saveCategoryButton.textContent = "Update Category";

            categoryName.value = category.name;

            categoryDescription.value =
                category.description || "";

            categoryStatus.value =
                String(category.is_active);

            categoryImage.value = "";

            imagePreview.innerHTML = "";


            if (category.image) {

                const image = document.createElement("img");

                image.src = category.image;

                image.alt = "Current category image";

                imagePreview.appendChild(image);

            }


            showFormMessage("");

            openModal(categoryModal);

        } catch (error) {

            console.error(
                "Category edit error:",
                error
            );

            showMessage(
                error.message || "Unable to load category.",
                true
            );

        }

    }


    // =============================================
    // 18. VIEW CATEGORY DETAILS
    // =============================================

    async function viewCategory(categoryId) {

        categoryDetails.innerHTML =
            "Loading category details...";

        openModal(categoryDetailsModal);


        try {

            const response = await apiRequest(
                API_URL + categoryId + "/"
            );

            const category = await parseApiResponse(response);


            categoryDetails.innerHTML = `

                <div class="detail-item">
                    <span>Category ID</span>
                    <strong>${escapeHTML(category.id)}</strong>
                </div>

                <div class="detail-item">
                    <span>Category Name</span>
                    <strong>${escapeHTML(category.name)}</strong>
                </div>

                <div class="detail-item">
                    <span>Slug</span>
                    <strong>${escapeHTML(category.slug)}</strong>
                </div>

                <div class="detail-item">
                    <span>Status</span>
                    ${getCategoryStatus(category)}
                </div>

                <div class="detail-item full-width">
                    <span>Description</span>
                    <strong>
                        ${escapeHTML(category.description || "No description")}
                    </strong>
                </div>

                <div class="detail-item full-width">
                    <span>Category Image</span>

                    ${
                        category.image
                            ? `
                                <img
                                    src="${escapeHTML(category.image)}"
                                    class="category-detail-image"
                                    alt="Category image"
                                >
                            `
                            : "No image uploaded"
                    }
                </div>

                <div class="detail-item">
                    <span>Created Date</span>
                    <strong>${formatDate(category.created_at)}</strong>
                </div>

                <div class="detail-item">
                    <span>Last Updated</span>
                    <strong>${formatDate(category.updated_at)}</strong>
                </div>

            `;

        } catch (error) {

            console.error(
                "Category details error:",
                error
            );

            categoryDetails.textContent =
                error.message || "Unable to load category details.";

        }

    }


    // =============================================
    // 19. ACTIVATE / DEACTIVATE CONFIRMATION
    // =============================================

    function openDeactivateConfirmation(categoryId) {

        categoryToDeactivate = categoryId;

        const category = allCategories.find(function (item) {

            return String(item.id) === String(categoryId);

        });

        if (!category) {
            return;
        }


        const heading =
            deactivateModal.querySelector(".modal-header h2");

        const message =
            deactivateModal.querySelector(".modal-content > p");


        if (category.is_active) {

            heading.textContent = "Deactivate Category";

            message.textContent =
                "Are you sure you want to deactivate this category?";

            confirmDeactivateButton.textContent = "Deactivate";

            confirmDeactivateButton.className = "danger-button";

        } else {

            heading.textContent = "Activate Category";

            message.textContent =
                "Are you sure you want to activate this category?";

            confirmDeactivateButton.textContent = "Activate";

            confirmDeactivateButton.className = "";

        }

        openModal(deactivateModal);

    }


    // =============================================
    // 20. ACTIVATE / DEACTIVATE CATEGORY
    // =============================================

    async function changeCategoryStatus() {

        if (categoryToDeactivate === null) {
            return;
        }


        const category = allCategories.find(function (item) {

            return String(item.id) === String(categoryToDeactivate);

        });

        if (!category) {
            return;
        }


        const categoryId = category.id;

        const wasActive = category.is_active;

        confirmDeactivateButton.disabled = true;


        try {

            let response;

            if (wasActive) {

                // DELETE performs soft deactivation.

                response = await apiRequest(
                    API_URL + categoryId + "/",
                    {
                        method: "DELETE"
                    }
                );

            } else {

                // PATCH activates the category.

                response = await apiRequest(
                    API_URL + categoryId + "/",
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

            }


            // A DELETE endpoint may return HTTP 204
            // with no response body.

            let data = {};

            if (response.status !== 204) {
                data = await parseApiResponse(response);
            }


            closeModal(deactivateModal);

            categoryToDeactivate = null;


            showMessage(
                data.message || "Category status updated successfully."
            );


            // Reload current filtered page.

            await loadCategories(
                getCurrentPageUrl(),
                currentPage
            );


            // If the last category on this page was removed
            // from the filtered results, go to the previous page.

            if (
                allCategories.length === 0 &&
                currentPage > 1
            ) {

                await loadCategories(
                    buildCategoryUrl(currentPage - 1),
                    currentPage - 1
                );

            }

        } catch (error) {

            console.error(
                "Category status error:",
                error
            );

            showMessage(
                error.message || "Unable to update category status.",
                true
            );

        } finally {

            confirmDeactivateButton.disabled = false;

        }

    }


    // =============================================
    // 21. CATEGORY TABLE BUTTON EVENTS
    // =============================================

    categoryTableBody.addEventListener("click", function (event) {

        const button = event.target.closest(
            "button[data-action]"
        );

        if (!button) {
            return;
        }


        const categoryId = button.dataset.id;

        const action = button.dataset.action;


        if (action === "view") {

            viewCategory(categoryId);

        } else if (action === "edit") {

            editCategory(categoryId);

        } else if (action === "toggle") {

            openDeactivateConfirmation(categoryId);

        }

    });


    // =============================================
    // 22. SEARCH AND FILTER EVENTS
    // =============================================

    searchButton.addEventListener("click", function () {

        searchCategories();

    });


    searchInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {

            searchCategories();

        }

    });


    statusFilter.addEventListener("change", function () {

        searchCategories();

    });


    clearButton.addEventListener("click", function () {

        searchInput.value = "";

        statusFilter.value = "";

        searchCategories();

    });


    // =============================================
    // 23. PAGINATION EVENTS
    // =============================================

    previousButton.addEventListener("click", function () {

        if (!previousPageUrl) {
            return;
        }

        loadCategories(
            previousPageUrl,
            currentPage - 1
        );

    });


    nextButton.addEventListener("click", function () {

        if (!nextPageUrl) {
            return;
        }

        loadCategories(
            nextPageUrl,
            currentPage + 1
        );

    });


    // =============================================
    // 24. MODAL BUTTON EVENTS
    // =============================================

    addCategoryButton.addEventListener(
        "click",
        openCreateForm
    );


    closeCategoryModal.addEventListener("click", function () {

        closeModal(categoryModal);

        resetCategoryForm();

    });


    cancelCategoryButton.addEventListener("click", function () {

        closeModal(categoryModal);

        resetCategoryForm();

    });


    closeDetailsModal.addEventListener("click", function () {

        closeModal(categoryDetailsModal);

    });


    closeDeactivateModal.addEventListener("click", function () {

        closeModal(deactivateModal);

        categoryToDeactivate = null;

    });


    cancelDeactivateButton.addEventListener("click", function () {

        closeModal(deactivateModal);

        categoryToDeactivate = null;

    });


    confirmDeactivateButton.addEventListener(
        "click",
        changeCategoryStatus
    );


    // =============================================
    // 25. INITIAL PAGE LOAD
    // =============================================

    loadCategories(
        buildCategoryUrl(1),
        1
    );

});
