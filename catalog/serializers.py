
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

    # Display the category name in the API response.
    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    # Display the number of seller listings associated
    # with this product.
    seller_listing_count = serializers.IntegerField(
        read_only=True
    )

    class Meta:
        model = Product

        fields = [
            "id",
            "category",
            "category_name",
            "name",
            "slug",
            "description",
            "base_unit",
            "is_active",
            "seller_listing_count",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "slug",
            "seller_listing_count",
            "created_at",
            "updated_at",
        ]

    # =====================================
    # CATEGORY VALIDATION
    # =====================================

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

    seller_id = serializers.IntegerField(
        source="seller.id",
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
            "seller_id",
            "seller_name",
            "selling_price",
            "available_quantity",
            "minimum_order_quantity",
            "images",
        ]




class PublicProductSummarySerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    seller_count = serializers.IntegerField(
        read_only=True
    )

    starting_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    product_image = serializers.SerializerMethodField()

    class Meta:
        model = Product

        fields = [
            "id",
            "name",
            "slug",
            "category",
            "category_name",
            "description",
            "base_unit",
            "seller_count",
            "starting_price",
            "product_image",
        ]

    def get_product_image(self, obj):

        # Get the seller listings prefetched by the view.
        listings = getattr(obj, "homepage_listings", [])

        # Find the first listing that has an image.
        for listing in listings:
            images = list(listing.images.all())

            if images:
                image = images[0].image

                request = self.context.get("request")

                if request:
                    return request.build_absolute_uri(image.url)

                return image.url

        return None






class PublicProductDetailSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    seller_count = serializers.IntegerField(
        read_only=True
    )

    starting_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    seller_offers = PublicSellerProductSerializer(
        source="eligible_seller_offers",
        many=True,
        read_only=True
    )

    class Meta:
        model = Product

        fields = [
            "id",
            "name",
            "slug",
            "description",
            "category",
            "category_name",
            "base_unit",
            "seller_count",
            "starting_price",
            "seller_offers",
        ]
