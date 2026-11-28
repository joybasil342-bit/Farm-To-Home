from django.db import models
from django.conf import settings


class SellerProfile(models.Model):

    class VerificationStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="seller_profile"
    )

    store_name = models.CharField(max_length=150)

    store_description = models.TextField(blank=True)

    contact_person = models.CharField(max_length=150)

    business_phone = models.CharField(max_length=20)

    business_email = models.EmailField(blank=True)

    business_address = models.TextField()

    verification_status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.store_name