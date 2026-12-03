
from django.shortcuts import render


def home(request):
    return render(request, "customers/home.html")


def product_detail(request, product_id):
    return render(
        request,
        "products/product_detail.html",
        {"product_id": product_id},
    )


def customer_register(request):
    return render(request, "accounts/register.html", {
        "registration_role": "CUSTOMER",
        "page_title": "Customer Registration",
    })


def seller_register(request):
    return render(request, "accounts/register.html", {
        "registration_role": "SELLER",
        "page_title": "Seller Registration",
    })


def verify_email(request):
    return render(request, "accounts/verify_email.html")


def forgot_password(request):
    return render(request, "accounts/forgot_password.html")


def verify_reset_otp(request):
    return render(request, "accounts/verify_reset_otp.html")


def reset_password(request):
    return render(request, "accounts/reset_password.html")



def login(request):
    return render(request, "accounts/login.html")


def seller_dashboard(request):
    return render(request, "sellers/dashboard.html")


def admin_dashboard(request):
    return render(request, "admin/dashboard.html")


def admin_seller_listings(request):
    return render(request, "admin/seller_listings.html")



def category_management(request):
    return render(request, "admin/category_management.html")


def product_management(request):
    return render(
        request,
        "admin/product_management.html"
    )



def seller_product_requests(request):
    return render(
        request,
        "admin/seller_product_requests.html"
    )




def seller_application_management(request):
    return render(
        request,
        "admin/seller_application_management.html"
    )



def seller_list(request):
    return render(
        request,
        "admin/seller_list.html"
    )



def customer_list(request):
    return render(request, "admin/customer_list.html")