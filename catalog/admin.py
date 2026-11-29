from django.contrib import admin

# Register your models here.
from django.contrib import admin
from .models import Category


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):

    list_display = [
        "id",
        "name",
        "slug",
        "is_active",
        "created_at",
    ]

    search_fields = [
        "name",
        "slug",
    ]

    list_filter = [
        "is_active",
        "created_at",
    ]

    prepopulated_fields = {
        "slug": ("name",)
    }




from .models import Category, Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):

    list_display = [
        "id",
        "name",
        "category",
        "base_unit",
        "is_active",
        "created_at",
    ]

    search_fields = [
        "name",
        "slug",
    ]

    list_filter = [
        "category",
        "base_unit",
        "is_active",
    ]

    prepopulated_fields = {
        "slug": ("name",)
    }