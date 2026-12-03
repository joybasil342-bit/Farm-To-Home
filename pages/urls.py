from django.urls import path
from . import views

app_name = "pages"

urlpatterns = [
    path("", views.home, name="home"),
    path("products/<int:product_id>/",views.product_detail,name="product_detail"),
    path("customer/register/", views.customer_register, name="customer_register"),
    path("seller/register/", views.seller_register, name="seller_register"),
    path("accounts/verify-email/", views.verify_email, name="verify_email"),
    path("customer/login/", views.login, name="login"),
    path("accounts/forgot-password/",views.forgot_password,name="forgot_password"),
    path("accounts/verify-reset-otp/",views.verify_reset_otp,name="verify_reset_otp"),
    path("accounts/reset-password/",views.reset_password,name="reset_password"),
    path("seller/dashboard/", views.seller_dashboard, name="seller_dashboard"),


    path("admin-dashboard/", views.admin_dashboard, name="admin_dashboard"),
    path("admin-seller-listings/",views.admin_seller_listings,name="admin_seller_listings"),
    path("admin-category-management/",views.category_management,name="category_management"),
    path("admin-product-management/",views.product_management,name="product_management"),
    path("seller-product-requests/",views.seller_product_requests,name="seller_product_requests"),
    path("seller-application-management/",views.seller_application_management,name="seller_application_management"),
    path("admin-seller-list/",views.seller_list,name="seller_list"),
    path("admin-customer-list/",views.customer_list,name="customer_list"),
   
]