
from rest_framework import serializers
from sellers.models import SellerProfile
from catalog.models import SellerProduct

from rest_framework import serializers

from sellers.models import SellerProfile
from sellers.serializers import SellerProfileSerializer

from catalog.models import SellerProduct
from catalog.serializers import SellerProductImageSerializer




class SellerVerificationSerializer(serializers.ModelSerializer):

    class Meta:
        model = SellerProfile
        fields = ["verification_status"]

    def validate_verification_status(self, value):

        if value not in [
            SellerProfile.VerificationStatus.APPROVED,
            SellerProfile.VerificationStatus.REJECTED,
        ]:
            raise serializers.ValidationError(
                "Verification status must be APPROVED or REJECTED."
            )

        return value



class SellerProductVerificationSerializer(serializers.ModelSerializer):

    class Meta:
        model = SellerProduct
        fields = ["listing_status"]

    def validate_listing_status(self, value):

        if value not in [
            SellerProduct.ListingStatus.APPROVED,
            SellerProduct.ListingStatus.REJECTED
        ]:
            raise serializers.ValidationError(
                "Listing can only be approved or rejected."
            )

        if self.instance.listing_status != SellerProduct.ListingStatus.PENDING:
            raise serializers.ValidationError(
                "Only pending listings can be reviewed."
            )

        return value





class AdminSellerProductInspectionSerializer(serializers.ModelSerializer):

    seller = SellerProfileSerializer(read_only=True)

    product_name = serializers.CharField(
        source="product.name",
        read_only=True
    )

    product_description = serializers.CharField(
        source="product.description",
        read_only=True
    )

    base_unit = serializers.CharField(
        source="product.base_unit",
        read_only=True
    )

    category_name = serializers.CharField(
        source="product.category.name",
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
            "seller",
            "product",
            "product_name",
            "product_description",
            "category_name",
            "base_unit",
            "selling_price",
            "available_quantity",
            "minimum_order_quantity",
            "is_available",
            "listing_status",
            "images",
            "created_at",
            "updated_at",
        ]
