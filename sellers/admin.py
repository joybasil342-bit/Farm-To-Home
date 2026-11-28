from django.contrib import admin
from .models import SellerProfile


@admin.register(SellerProfile)
class SellerProfileAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "store_name",
        "user",
        "business_phone",
        "verification_status",
        "is_active",
    )

    search_fields = (
        "store_name",
        "user__email",
        "business_email",
        "business_phone",
    )

    list_filter = (
        "verification_status",
        "is_active",
    )