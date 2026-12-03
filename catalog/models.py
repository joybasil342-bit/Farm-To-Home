from django.db import models

# Create your models here.

from django.utils.text import slugify


from django.core.validators import MinValueValidator
from django.conf import settings

from sellers.models import SellerProfile


class Category(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True
    )

    slug = models.SlugField(
        max_length=120,
        unique=True
    )

    description = models.TextField(
        blank=True
    )

    image = models.ImageField(
        upload_to="categories/",
        blank=True,
        null=True
    )

    is_active = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    
    def save(self, *args, **kwargs):
        if not self.slug or (
            self.pk and Category.objects.filter(pk=self.pk).exclude(name=self.name).exists()
        ):
            base_slug = slugify(self.name)
            slug = base_slug
            counter = 2

            while Category.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1

            self.slug = slug

        super().save(*args, **kwargs)

    def __str__(self):
        return self.name




class Product(models.Model):

    class BaseUnit(models.TextChoices):
        KG = "KG", "Kilogram"
        GRAM = "GRAM", "Gram"
        PIECE = "PIECE", "Piece"

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="products"
    )

    name = models.CharField(
        max_length=150
    )

    slug = models.SlugField(
        max_length=180,
        unique=True
    )

    description = models.TextField(
        blank=True
    )

    base_unit = models.CharField(
        max_length=10,
        choices=BaseUnit.choices
    )

    is_active = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

        
    def save(self, *args, **kwargs):
        if not self.slug or (
            self.pk and Product.objects.filter(pk=self.pk).exclude(name=self.name).exists()
        ):
            base_slug = slugify(self.name)
            slug = base_slug
            counter = 2

            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1

            self.slug = slug

        super().save(*args, **kwargs)

    def __str__(self):
        return self.name







class SellerProduct(models.Model):

    class ListingStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    seller = models.ForeignKey(
        SellerProfile,
        on_delete=models.PROTECT,
        related_name="listings"
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name="seller_listings"
    )

    selling_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0.01)]
    )

    available_quantity = models.DecimalField(
        max_digits=12,
        decimal_places=3,
        validators=[MinValueValidator(0)]
    )

    minimum_order_quantity = models.DecimalField(
        max_digits=12,
        decimal_places=3,
        validators=[MinValueValidator(0.001)]
    )

    is_available = models.BooleanField(default=True)

    listing_status = models.CharField(
        max_length=10,
        choices=ListingStatus.choices,
        default=ListingStatus.PENDING
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["seller", "product"],
                name="unique_seller_product"
            )
        ]

    def __str__(self):
        return f"{self.seller.store_name} - {self.product.name}"


class SellerProductImage(models.Model):

    seller_product = models.ForeignKey(
        SellerProduct,
        on_delete=models.CASCADE,
        related_name="images"
    )

    image = models.ImageField(upload_to="seller_products/")

    is_primary = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)


    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["seller_product"],
                condition=models.Q(is_primary=True),
                name="unique_primary_image_per_listing"
            )
        ]

    def __str__(self):
        return f"Image for {self.seller_product}"
