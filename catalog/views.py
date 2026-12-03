
from django.db import transaction, IntegrityError

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.exceptions import NotFound
from rest_framework.parsers import MultiPartParser, FormParser,  JSONParser

from .models import (
    Category,
    Product,
    SellerProduct,
    SellerProductImage,
)

from .serializers import (
    CategorySerializer,
    ProductSerializer,
    SellerProductSerializer,
    SellerProductImageSerializer,
    PublicSellerProductSerializer,
    PublicProductSummarySerializer,
    PublicProductDetailSerializer
)

from accounts.permissions import IsVerifiedSeller
from rest_framework.pagination import PageNumberPagination

from django.db import connection, reset_queries
from django.db.models import Count, Min, Q, Prefetch



class CategoryListView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        categories = Category.objects.filter(
            is_active=True
        ).order_by("name")

        serializer = CategorySerializer(
            categories,
            many=True,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )





class ProductListView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        # Step 1: Define which seller listings are eligible
        eligible_listings = Q(
            seller_listings__listing_status="APPROVED",
            seller_listings__is_available=True,
            seller_listings__available_quantity__gt=0,
            seller_listings__seller__is_active=True,
            seller_listings__seller__verification_status="APPROVED",
        )

        # Step 2: Get eligible seller listings for image retrieval
        eligible_listing_queryset = SellerProduct.objects.filter(
            listing_status="APPROVED",
            is_available=True,
            available_quantity__gt=0,
            seller__is_active=True,
            seller__verification_status="APPROVED",
        ).select_related(
            "seller"
        ).prefetch_related(
            Prefetch(
                "images",
                queryset=SellerProductImage.objects.order_by(
                    "-is_primary",
                    "-created_at"
                )
            )
        ).order_by("selling_price", "id")

        # Step 3: Get active products and calculate seller information
        products = Product.objects.filter(
            is_active=True,
            category__is_active=True
        ).annotate(
            seller_count=Count(
                "seller_listings",
                filter=eligible_listings,
                distinct=True
            ),
            starting_price=Min(
                "seller_listings__selling_price",
                filter=eligible_listings
            )
        ).filter(
            seller_count__gt=0
        ).select_related(
            "category"
        ).prefetch_related(
            Prefetch(
                "seller_listings",
                queryset=eligible_listing_queryset,
                to_attr="homepage_listings"
            )
        ).order_by("name")

        # Step 4: Apply product search if provided
        search_term = request.query_params.get("search", "").strip()

        if search_term:
            products = products.filter(
                Q(name__icontains=search_term) |
                Q(category__name__icontains=search_term)
            )

        # Step 5: Serialize the products
        serializer = PublicProductSummarySerializer(
            products,
            many=True,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )





class ProductDetailView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, product_id):

        # Step 1: Define the eligibility conditions for seller offers.
        eligible_listings = Q(
            seller_listings__listing_status="APPROVED",
            seller_listings__is_available=True,
            seller_listings__available_quantity__gt=0,
            seller_listings__seller__is_active=True,
            seller_listings__seller__verification_status="APPROVED",
        )

        # Step 2: Prepare the eligible seller listings.
        seller_offers_queryset = SellerProduct.objects.filter(
            listing_status="APPROVED",
            is_available=True,
            available_quantity__gt=0,
            seller__is_active=True,
            seller__verification_status="APPROVED",
        ).select_related(
            "seller",
            "product",
            "product__category",
        ).prefetch_related(
            Prefetch(
                "images",
                queryset=SellerProductImage.objects.order_by(
                    "-is_primary",
                    "-created_at"
                )
            )
        ).order_by("selling_price", "id")

        # Step 3: Retrieve the requested active product.
        product = Product.objects.filter(
            id=product_id,
            is_active=True,
            category__is_active=True,
        ).annotate(
            seller_count=Count(
                "seller_listings",
                filter=eligible_listings,
                distinct=True,
            ),
            starting_price=Min(
                "seller_listings__selling_price",
                filter=eligible_listings,
            ),
        ).select_related(
            "category"
        ).prefetch_related(
            Prefetch(
                "seller_listings",
                queryset=seller_offers_queryset,
                to_attr="eligible_seller_offers",
            )
        ).first()

        # Step 4: Handle a product that does not exist or is inactive.
        if product is None:
            raise NotFound("Product not found.")

        # Step 5: Serialize product details and seller offers.
        serializer = PublicProductDetailSerializer(
            product,
            context={"request": request},
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )







class SellerProductListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsVerifiedSeller]

    
    def get(self, request):

        seller = request.user.seller_profile

        listings = SellerProduct.objects.filter(
            seller=seller
        ).select_related(
            "product",
            "product__category"
        ).order_by("-created_at")

        paginator = PageNumberPagination()

        paginated_listings = paginator.paginate_queryset(
            listings,
            request,
            view=self
        )

        serializer = SellerProductSerializer(
            paginated_listings,
            many=True
        )

        return paginator.get_paginated_response(
            serializer.data
        )

    def post(self, request):

        serializer = SellerProductSerializer(
            data=request.data
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        seller = request.user.seller_profile
        product = serializer.validated_data["product"]

        # Check whether this seller already has this product.
        if SellerProduct.objects.filter(
            seller=seller,
            product=product
        ).exists():

            return Response(
                {
                    "product": [
                        "You already have a listing for this product."
                    ]
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            with transaction.atomic():

                listing = serializer.save(
                    seller=seller
                )

        except IntegrityError:

            return Response(
                {
                    "product": [
                        "You already have a listing for this product."
                    ]
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(
            {
                "message": "Product listing created successfully.",
                "listing": SellerProductSerializer(listing).data
            },
            status=status.HTTP_201_CREATED
        )





class SellerProductDetailView(APIView):

    permission_classes = [IsAuthenticated, IsVerifiedSeller]

    def get_object(self, request, listing_id):

        try:
            return SellerProduct.objects.get(
                id=listing_id,
                seller=request.user.seller_profile
            )

        except SellerProduct.DoesNotExist:
            raise NotFound("Listing not found.")

    def patch(self, request, listing_id):

        with transaction.atomic():

            try:
                listing = SellerProduct.objects.select_for_update().get(
                    id=listing_id,
                    seller=request.user.seller_profile
                )

            except SellerProduct.DoesNotExist:
                raise NotFound("Listing not found.")

            serializer = SellerProductSerializer(
                listing,
                data=request.data,
                partial=True
            )

            if not serializer.is_valid():
                return Response(
                    serializer.errors,
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Fields that require admin re-approval.
            review_fields = [
                "product",
                "selling_price",
                "minimum_order_quantity",
            ]

            # Check whether any review-sensitive field changed.
            requires_review = any(
                field in serializer.validated_data
                and serializer.validated_data[field] != getattr(listing, field)
                for field in review_fields
            )

            # Prevent duplicate products for the same seller.
            new_product = serializer.validated_data.get("product")

            if (
                new_product is not None
                and new_product != listing.product
                and SellerProduct.objects.filter(
                    seller=listing.seller,
                    product=new_product
                ).exclude(id=listing.id).exists()
            ):
                return Response(
                    {
                        "product": [
                            "You already have a listing for this product."
                        ]
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Send modified listings back for admin review.
            if requires_review:

                listing = serializer.save(
                    listing_status=SellerProduct.ListingStatus.PENDING
                )

            else:
                listing = serializer.save()

            message = (
                "Listing updated successfully. It has been sent for admin review."
                if requires_review
                else "Listing updated successfully."
            )

            return Response(
                {
                    "message": message,
                    "listing": SellerProductSerializer(listing).data
                },
                status=status.HTTP_200_OK
            )

    def delete(self, request, listing_id):

        listing = self.get_object(request, listing_id)

        listing.delete()

        return Response(
            {
                "message": "Listing deleted successfully."
            },
            status=status.HTTP_200_OK
        )





class SellerProductImageUploadView(APIView):

    permission_classes = [IsAuthenticated, IsVerifiedSeller]

    parser_classes = [MultiPartParser, FormParser, JSONParser]


    

    def post(self, request, listing_id):

        serializer = SellerProductImageSerializer(
            data=request.data
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():

            try:
                listing = SellerProduct.objects.select_for_update().get(
                    id=listing_id,
                    seller=request.user.seller_profile
                )

            except SellerProduct.DoesNotExist:
                raise NotFound("Listing not found.")

            is_primary = serializer.validated_data.get(
                "is_primary", False
            )

            # Automatically make the first uploaded image primary.
            if not SellerProductImage.objects.filter(
                seller_product=listing
            ).exists():

                is_primary = True

            # Remove the previous primary status.
            if is_primary:

                SellerProductImage.objects.filter(
                    seller_product=listing,
                    is_primary=True
                ).update(is_primary=False)

            image = serializer.save(
                seller_product=listing,
                is_primary=is_primary
            )

        return Response(
            {
                "message": "Image uploaded successfully.",
                "image": SellerProductImageSerializer(
                    image,
                    context={"request": request}
                ).data
            },
            status=status.HTTP_201_CREATED
        )



   
    def get(self, request, listing_id):

        try:
            listing = SellerProduct.objects.get(
                id=listing_id,
                seller=request.user.seller_profile
            )

        except SellerProduct.DoesNotExist:
            raise NotFound("Listing not found.")

        images = SellerProductImage.objects.filter(
            seller_product=listing
        ).order_by("-is_primary", "-created_at")

        serializer = SellerProductImageSerializer(
            images,
            many=True,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )



    def delete(self, request, listing_id):

        image_id = request.data.get("image_id")

        if not image_id:
            return Response(
                {"error": "image_id is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate image ID.
        try:
            image_id = int(image_id)

        except (ValueError, TypeError):
            return Response(
                {"error": "image_id must be a valid integer."},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():

            # Lock the listing during image deletion.
            try:
                listing = SellerProduct.objects.select_for_update().get(
                    id=listing_id,
                    seller=request.user.seller_profile
                )

            except SellerProduct.DoesNotExist:
                raise NotFound("Listing not found.")

            # Retrieve the image belonging to this listing.
            try:
                image = SellerProductImage.objects.get(
                    id=image_id,
                    seller_product=listing
                )

            except SellerProductImage.DoesNotExist:
                raise NotFound("Image not found.")

            was_primary = image.is_primary

            # Store the physical file reference.
            image_storage = image.image.storage
            image_name = image.image.name

            # Delete the database record.
            image.delete()

            # Promote another image if the primary was deleted.
            next_image = None

            if was_primary:

                next_image = SellerProductImage.objects.filter(
                    seller_product=listing
                ).order_by("created_at", "id").first()

                if next_image:

                    next_image.is_primary = True

                    next_image.save(
                        update_fields=["is_primary"]
                    )

            # Delete physical file after successful DB commit.
            transaction.on_commit(
                lambda: image_storage.delete(image_name)
            )

        return Response(
            {
                "message": "Image deleted successfully.",
                "primary_image_reassigned": bool(
                    was_primary and next_image
                )
            },
            status=status.HTTP_200_OK
        )






class PublicSellerProductListView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        listings = SellerProduct.objects.filter(
            listing_status="APPROVED",
            is_available=True,
            available_quantity__gt=0,
            seller__is_active=True,
            seller__verification_status="APPROVED",
            product__is_active=True,
            product__category__is_active=True
        ).select_related(
            "seller",
            "product",
            "product__category"
        ).prefetch_related(
            "images"
        ).order_by("id")

        paginator = PageNumberPagination()

        paginated_listings = paginator.paginate_queryset(
            listings,
            request,
            view=self
        )

        serializer = PublicSellerProductSerializer(
            paginated_listings,
            many=True,
            context={"request": request}
        )


        return paginator.get_paginated_response(
            serializer.data
        )
