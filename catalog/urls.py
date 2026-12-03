from django.urls import path
from .views import CategoryListView, ProductListView,  SellerProductListCreateView, SellerProductDetailView, SellerProductImageUploadView, PublicSellerProductListView, ProductDetailView

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("products/", ProductListView.as_view(), name="product-list"),
    path("seller/listings/",SellerProductListCreateView.as_view(),name="seller-listings"),
    path("seller/listings/<int:listing_id>/",SellerProductDetailView.as_view(),name="seller-listing-detail"),
    path("seller/listings/<int:listing_id>/images/",SellerProductImageUploadView.as_view(),name="seller-listing-image-upload"),
    path("seller-products/",PublicSellerProductListView.as_view(),name="public-seller-products"),
    path("products/<int:product_id>/", ProductDetailView.as_view(), name="product-detail"),
]