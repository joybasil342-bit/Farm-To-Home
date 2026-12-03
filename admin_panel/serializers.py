
from rest_framework import serializers
from sellers.models import SellerProfile
from catalog.models import SellerProduct

from rest_framework import serializers

from sellers.models import SellerProfile
from sellers.serializers import SellerProfileSerializer

from catalog.models import SellerProduct
from catalog.serializers import SellerProductImageSerializer
from customers.models import CustomerProfile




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



class AdminSellerApplicationSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = SellerProfile
        fields = [
            "id",
            "user_id",
            "first_name",
            "last_name",
            "email",
            "store_name",
            "store_description",
            "contact_person",
            "business_phone",
            "business_email",
            "business_address",
            "verification_status",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields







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




class AdminCustomerListSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    email_verified = serializers.BooleanField(
        source="user.email_verified",
        read_only=True
    )
    is_active = serializers.BooleanField(
        source="user.is_active",
        read_only=True
    )

    class Meta:
        model = CustomerProfile
        fields = [
            "id",
            "user_id",
            "first_name",
            "last_name",
            "email",
            "phone_number",
            "profile_image",
            "date_of_birth",
            "email_verified",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields