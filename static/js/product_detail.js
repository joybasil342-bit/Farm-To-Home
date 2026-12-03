"use strict";


// ==========================================
// 1. GET PRODUCT ID FROM DJANGO
// ==========================================

const productId = window.PRODUCT_DETAIL_CONFIG.productId;

const apiUrl = `/api/catalog/products/${productId}/`;

let selectedOffer = null;


// ==========================================
// 2. FETCH PRODUCT DETAILS FROM API
// ==========================================

async function loadProduct() {

    try {

        const response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error("Unable to load product details.");
        }

        const product = await response.json();

        displayProduct(product);

    }

    catch (error) {

        document.getElementById("message").textContent =
            error.message;

        console.error(error);

    }

}


// ==========================================
// 3. DISPLAY PRODUCT INFORMATION
// ==========================================

function displayProduct(product) {

    document.getElementById("message").classList.add("hidden");

    document.getElementById("product-content").classList.remove("hidden");

    document.getElementById("description-section").classList.remove("hidden");


    document.getElementById("product-name").textContent =
        product.name;

    document.getElementById("product-category").textContent =
        product.category_name;

    document.getElementById("category-name").textContent =
        product.category_name;

    document.getElementById("breadcrumb-product").textContent =
        product.name;

    document.getElementById("product-description").textContent =
        product.description || "No description available.";

    document.getElementById("full-description").textContent =
        product.description || "No description available.";


    displayProductImage(product.seller_offers);


    document.getElementById("seller-count").textContent =
        `${product.seller_count} sellers available`;

    document.getElementById("availability-status").textContent =
        product.seller_count > 0
            ? "Available"
            : "Currently unavailable";


    displaySellers(product.seller_offers, product.base_unit);

}


// ==========================================
// 4. DISPLAY PRODUCT IMAGE
// ==========================================

function displayProductImage(offers) {

    const image = document.getElementById("product-image");

    const placeholder = document.getElementById("image-placeholder");


    for (const offer of offers) {

        if (offer.images && offer.images.length > 0) {

            const primaryImage = offer.images.find(
                item => item.is_primary
            );

            const selectedImage = primaryImage || offer.images[0];

            image.src = selectedImage.image;

            image.classList.remove("hidden");

            placeholder.classList.add("hidden");

            return;

        }

    }

}


// ==========================================
// 5. DISPLAY SELLER LISTINGS
// ==========================================

function displaySellers(offers, unit) {

    const sellerList = document.getElementById("seller-list");

    const noSellers = document.getElementById("no-sellers");


    sellerList.replaceChildren();


    if (!offers || offers.length === 0) {

        noSellers.classList.remove("hidden");

        return;

    }

    noSellers.classList.add("hidden");


    offers.forEach(function(offer, index) {

        const card = document.createElement("div");

        card.className = "seller-card";


        const details = document.createElement("div");

        details.className = "seller-details";


        const sellerName = document.createElement("h3");

        sellerName.textContent = offer.seller_name;


        const price = document.createElement("p");

        price.className = "seller-price";

        price.textContent =
            formatPrice(offer.selling_price) + " / " + unit;


        const meta = document.createElement("p");

        meta.className = "seller-meta";

        meta.textContent =
            "Available: " + offer.available_quantity + " " + unit +
            " | Minimum order: " + offer.minimum_order_quantity + " " + unit;


        details.appendChild(sellerName);

        details.appendChild(price);

        details.appendChild(meta);


        const radio = document.createElement("input");

        radio.type = "radio";

        radio.name = "seller";

        radio.value = offer.id;


        const label = document.createElement("label");

        label.appendChild(details);

        label.appendChild(radio);

        card.appendChild(label);

        sellerList.appendChild(card);


        radio.addEventListener("change", function() {

            selectSeller(offer, card, unit);

        });


        if (index === 0) {

            radio.checked = true;

            selectSeller(offer, card, unit);

        }

    });

}


// ==========================================
// 6. SELECT SELLER
// ==========================================

function selectSeller(offer, selectedCard, unit) {

    console.log("selectSeller function executed!");

    const cards = document.querySelectorAll(".seller-card");

    cards.forEach(function(card) {

        card.classList.remove("selected");

    });


    selectedCard.classList.add("selected");


    document.getElementById("purchase-section").classList.remove("hidden");


    selectedOffer = offer;


    document.getElementById("selected-seller").textContent =
        offer.seller_name;

    document.getElementById("selected-price").textContent =
        formatPrice(offer.selling_price) + " / " + unit;

    document.getElementById("available-stock").textContent =
        offer.available_quantity + " " + unit;

    



    const quantityInput = document.getElementById("quantity");

    quantityInput.min = offer.minimum_order_quantity;

    quantityInput.max = offer.available_quantity;

    quantityInput.step = offer.minimum_order_quantity;

    quantityInput.value = offer.minimum_order_quantity;


    document.getElementById("minimum-quantity").textContent =
        "Minimum order: " + offer.minimum_order_quantity + " " + unit;


    console.log("Selected seller:", offer.seller_name);
    console.log("Selected price:", offer.selling_price);
    console.log("Selected quantity:", document.getElementById("quantity").value);
    

    calculateTotal();

}


// ==========================================
// 7. CALCULATE ESTIMATED TOTAL
// ==========================================

function calculateTotal() {

    if (!selectedOffer) {
        return;
    }


    const quantity = Number(
        document.getElementById("quantity").value
    );

    const minimum = Number(
        selectedOffer.minimum_order_quantity
    );

    const maximum = Number(
        selectedOffer.available_quantity
    );

    const price = Number(
        selectedOffer.selling_price
    );


    if (
        !Number.isFinite(quantity) ||
        quantity < minimum ||
        quantity > maximum
    ) {

        document.getElementById("total-price").textContent =
            "Enter a valid quantity";

        return;

    }


    const total = quantity * price;

    document.getElementById("total-price").textContent =
        formatPrice(total);

}


// ==========================================
// 8. FORMAT PRICE
// ==========================================

function formatPrice(amount) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

        minimumFractionDigits: 2

    }).format(Number(amount));

}


// ==========================================
// 9. QUANTITY INPUT EVENT
// ==========================================

document.getElementById("quantity").addEventListener(
    "input",
    calculateTotal
);


// ==========================================
// 10. INITIALIZE PAGE
// ==========================================

loadProduct();



// ==========================================
// DISPLAY ALL PRODUCT IMAGES
// ==========================================

function displayProductImage(offers) {

    const mainImage = document.getElementById("product-image");

    const placeholder = document.getElementById("image-placeholder");

    const imageList = document.getElementById("product-image-list");


    // Clear previous images.

    imageList.replaceChildren();


    // Collect images from all seller listings.

    let images = [];

    offers.forEach(function(offer) {

        if (offer.images && offer.images.length > 0) {

            offer.images.forEach(function(image) {

                images.push(image);

            });

        }

    });


    // Sort primary images first.

    images.sort(function(a, b) {

        return Number(b.is_primary) - Number(a.is_primary);

    });


    // Remove duplicate image URLs.

    const uniqueImages = [];

    images.forEach(function(image) {

        const alreadyExists = uniqueImages.some(function(item) {

            return item.image === image.image;

        });

        if (!alreadyExists) {

            uniqueImages.push(image);

        }

    });


    // Handle products without images.

    if (uniqueImages.length === 0) {

        mainImage.classList.add("hidden");

        placeholder.classList.remove("hidden");

        return;

    }


    // Display the first image as the main image.

    mainImage.src = uniqueImages[0].image;

    mainImage.classList.remove("hidden");

    placeholder.classList.add("hidden");


    // Display all additional images.

    uniqueImages.forEach(function(image) {

        const thumbnail = document.createElement("img");

        thumbnail.src = image.image;

        thumbnail.alt = "Product image";

        thumbnail.className = "product-thumbnail";


        // Change main image when clicked.

        thumbnail.addEventListener("click", function() {

            mainImage.src = image.image;

        });


        imageList.appendChild(thumbnail);

    });

}