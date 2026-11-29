
from rest_framework import serializers
from .models import SellerProfile


class SellerProfileSerializer(serializers.ModelSerializer):

    class Meta:
        model = SellerProfile
        fields = [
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



