from django.urls import path, include
from . views import AdminSellerVerificationView, AdminCategoryListCreateView,  AdminCategoryDetailView,  AdminProductDetailView, AdminProductListCreateView, AdminSellerProductVerificationView, AdminSellerProductListView, AdminSellerProductDetailView, AdminSellerApplicationListView, AdminCustomerListView

urlpatterns = [
    path("sellers/<int:seller_id>/verification/",AdminSellerVerificationView.as_view(),name="admin-seller-verification"),
    path("categories/",AdminCategoryListCreateView.as_view(),name="admin-category-list-create"),
    path("categories/<int:category_id>/",AdminCategoryDetailView.as_view(),name="admin-category-detail"),
    path("products/<int:product_id>/",AdminProductDetailView.as_view(),name="admin-product-detail"),
    path("products/",AdminProductListCreateView.as_view(),name="admin-product-list-create"),
    path("seller-listings/<int:listing_id>/verify/",AdminSellerProductVerificationView.as_view(),name="admin-seller-listing-verification"),
    path("seller-listings/",AdminSellerProductListView.as_view(),name="admin-seller-listings",),
    path("seller-listings/<int:listing_id>/",AdminSellerProductDetailView.as_view(),name="admin-seller-listing-detail",),
    path("sellers/",AdminSellerApplicationListView.as_view(),name="admin-seller-applications"),
    path("customers/",AdminCustomerListView.as_view(),name="admin-customer-list"),

]