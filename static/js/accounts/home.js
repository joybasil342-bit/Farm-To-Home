
"use strict";


// ============================================
// 1. INITIALIZE HOMEPAGE
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    initializeCategories();

    initializeProducts();

    initializeSellers();

    initializeSearch();

});


// ============================================
// 2. STORE PRODUCTS FETCHED FROM API
// ============================================

let products = [];


// ============================================
// 3. FETCH CATEGORIES FROM DJANGO API
// ============================================

async function initializeCategories() {

    const categoryList = document.getElementById("category-list");

    try {

        const response = await fetch("/api/catalog/categories/");

        if (!response.ok) {
            throw new Error("Unable to load categories.");
        }

        const categories = await response.json();

        categoryList.replaceChildren();

        if (!Array.isArray(categories) || categories.length === 0) {

            categoryList.textContent = "No categories available.";

            return;
        }

        categories.forEach(function (category) {

            const card = document.createElement("a");

            card.href = "#popular-vegetables";

            card.className = "category-card";

            card.dataset.categoryId = category.id;


            const image = document.createElement("img");

            image.src = category.image ||
                "/static/customers/images/category-placeholder.png";

            image.alt = category.name;


            const name = document.createElement("h3");

            name.textContent = category.name;


            card.appendChild(image);

            card.appendChild(name);

            categoryList.appendChild(card);

        });

    }

    catch (error) {

        console.error("Category API error:", error);

        categoryList.textContent =
            "Unable to load categories.";

    }

}


// ============================================
// 4. FETCH PRODUCTS FROM DJANGO API
// ============================================

async function initializeProducts() {

    const productList = document.getElementById("product-list");

    try {

        const response = await fetch("/api/catalog/products/");

        if (!response.ok) {
            throw new Error("Unable to load products.");
        }

        products = await response.json();

        // Support both plain arrays and paginated responses.

        if (!Array.isArray(products)) {
            products = products.results || [];
        }

        displayProducts(products);

    }

    catch (error) {

        console.error("Product API error:", error);

        productList.textContent =
            "Unable to load products.";

    }

}


// ============================================
// 5. DISPLAY PRODUCTS
// ============================================

function displayProducts(productData) {

    const productList = document.getElementById("product-list");

    const emptyMessage = document.getElementById(
        "product-empty-message"
    );

    productList.replaceChildren();

    if (productData.length === 0) {

        emptyMessage.classList.remove("hidden");

        return;

    }

    emptyMessage.classList.add("hidden");


    productData.forEach(function (product) {

        createProductCard(product, productList);

    });

}


// ============================================
// 6. CREATE PRODUCT CARD
// ============================================

function createProductCard(product, productList) {

    const card = document.createElement("a");

    card.href = "/products/" + product.id + "/";

    card.className = "product-card";


    // Product image

    const image = document.createElement("img");

    image.src = product.product_image ||
        "/static/customers/images/category-placeholder.png";

    image.alt = product.name;


    // Product name

    const name = document.createElement("h3");

    name.textContent = product.name;


    // Category

    const category = document.createElement("p");

    category.textContent = product.category_name;


    // Starting price

    const price = document.createElement("p");

    if (product.starting_price !== null &&
        product.starting_price !== undefined) {

        const strong = document.createElement("strong");

        strong.textContent =
            "From " + formatPrice(product.starting_price) +
            " / " + product.base_unit;

        price.appendChild(strong);

    } else {

        price.textContent = "Price unavailable";

    }


    // Number of sellers

    const sellerCount = document.createElement("p");

    sellerCount.textContent =
        product.seller_count +
        (Number(product.seller_count) === 1
            ? " seller available"
            : " sellers available");


    // Add everything to the card

    card.appendChild(image);

    card.appendChild(name);

    card.appendChild(category);

    card.appendChild(price);

    card.appendChild(sellerCount);


    // Add card to homepage

    productList.appendChild(card);

}


// ============================================
// 7. FORMAT PRICE
// ============================================

function formatPrice(amount) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

        minimumFractionDigits: 2

    }).format(Number(amount));

}


// ============================================
// 8. PRODUCT SEARCH
// ============================================

function initializeSearch() {

    const searchForms = document.querySelectorAll(
        'form[role="search"]'
    );

    searchForms.forEach(function (form) {

        form.addEventListener("submit", function (event) {

            event.preventDefault();

            const input = form.querySelector(
                'input[type="search"]'
            );

            const searchTerm = input.value.trim().toLowerCase();


            // Filter products already fetched from the API.

            const filteredProducts = products.filter(function (product) {

                return product.name.toLowerCase().includes(searchTerm);

            });


            displayProducts(filteredProducts);


            // Scroll to product section.

            document.getElementById("popular-vegetables")
                .scrollIntoView({

                    behavior: "smooth",

                    block: "start"

                });

        });

    });

}




// Fetch sellers from Django API
async function initializeSellers() {

    const sellerList = document.getElementById("seller-list");

    try {

        const response = await fetch("/api/sellers/public/");

        if (!response.ok) {
            throw new Error("Failed to fetch sellers");
        }

        const sellers = await response.json();

        displaySellers(sellers);

    } catch (error) {

        console.error("Seller API error:", error);

        sellerList.textContent = "Unable to load sellers.";

    }
}




// Display sellers on homepage
function displaySellers(sellers) {

    const sellerList = document.getElementById("seller-list");

    sellerList.innerHTML = "";

    if (sellers.length === 0) {

        sellerList.textContent = "No sellers are currently available.";

        return;
    }

    sellers.forEach(function(seller) {

        const card = document.createElement("article");
        card.className = "seller-card";

        const information = document.createElement("div");

        const name = document.createElement("h3");
        name.textContent = seller.store_name;

        const address = document.createElement("p");
        address.textContent = seller.business_address;

        const description = document.createElement("p");
        description.textContent = seller.store_description;

        information.appendChild(name);
        information.appendChild(address);
        information.appendChild(description);

        card.appendChild(information);

        sellerList.appendChild(card);

    });

}