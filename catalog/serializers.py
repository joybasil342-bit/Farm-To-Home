
from rest_framework import serializers
from .models import Category, Product, SellerProduct, SellerProductImage

from PIL import Image, UnidentifiedImageError


class CategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image",
            "is_active",
            "created_at",
            "updated_at",
        ]   

        read_only_fields = [
            "id",
            "slug",
            "created_at",
            "updated_at",
        ]




class ProductSerializer(serializers.ModelSerializer):

    class Meta:
        model = Product

        fields = [
            "id",
            "category",
            "name",
            "slug",
            "description",
            "base_unit",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "slug",
            "created_at",
            "updated_at",
        ]

    def validate_category(self, value):
        if not value.is_active:
            raise serializers.ValidationError(
                "You cannot assign a product to an inactive category."
            )

        return value




class SellerProductSerializer(serializers.ModelSerializer):

    class Meta:
        model = SellerProduct
        fields = [
            "id",
            "product",
            "selling_price",
            "available_quantity",
            "minimum_order_quantity",
            "is_available",
            "listing_status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "listing_status",
            "created_at",
            "updated_at",
        ]




class SellerProductImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = SellerProductImage
        fields = [
            "id",
            "seller_product",
            "image",
            "is_primary",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "seller_product",
            "created_at",
        ]

    def validate_image(self, image):

        # Rule 1: Maximum file size is 5 MB.
        max_size = 5 * 1024 * 1024

        if image.size > max_size:
            raise serializers.ValidationError(
                "Image size cannot exceed 5 MB."
            )

        # Rule 2 and 3: Check actual image format and validity.
        allowed_formats = ["JPEG", "PNG", "WEBP"]

        try:
            with Image.open(image) as img:

                if img.format not in allowed_formats:
                    raise serializers.ValidationError(
                        "Only JPEG, PNG and WebP images are allowed."
                    )

                img.verify()

        except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
            raise serializers.ValidationError(
                "Uploaded file is not a valid image."
            )

        finally:
            image.seek(0)

        return image




class PublicSellerProductSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    category_name = serializers.CharField(
        source="product.category.name",
        read_only=True
    )

    seller_name = serializers.CharField(
        source="seller.store_name",
        read_only=True
    )

    images = SellerProductImageSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = SellerProduct
        fields = [
            "id",
            "product",
            "product_name",
            "category_name",
            "seller_name",
            "selling_price",
            "available_quantity",
            "minimum_order_quantity",
            "images",
        ]