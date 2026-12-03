
from rest_framework import serializers
from .models import SellerProfile


class SellerProfileSerializer(serializers.ModelSerializer):

    # Details from the associated User model
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = SellerProfile
        fields = [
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

        read_only_fields = [
            "user_id",
            "first_name",
            "last_name",
            "email",
            "verification_status",
            "is_active",
            "created_at",
            "updated_at",
        ]

    def create(self, validated_data):
        user = self.context["request"].user

        return SellerProfile.objects.create(
            user=user,
            **validated_data
        )


class PublicSellerSerializer(serializers.ModelSerializer):

    class Meta:
        model = SellerProfile
        fields = [
            "id",
            "store_name",
            "store_description",
            "business_address",
        ]
