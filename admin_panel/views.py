from django.shortcuts import render

# Create your views here.

from django.db import transaction

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound

from accounts.permissions import IsAdmin
from sellers.models import SellerProfile
from sellers.serializers import SellerProfileSerializer
from .serializers import SellerVerificationSerializer, SellerProductVerificationSerializer, AdminSellerProductInspectionSerializer
from catalog.serializers import CategorySerializer, ProductSerializer

from catalog.models import Category, Product, SellerProduct

from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.pagination import PageNumberPagination


class AdminSellerVerificationView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, seller_id):

        try:
            with transaction.atomic():

                profile = SellerProfile.objects.select_for_update().get(
                    id=seller_id
                )

                if profile.verification_status != SellerProfile.VerificationStatus.PENDING:
                    return Response(
                        {"detail": "This seller has already been reviewed."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                serializer = SellerVerificationSerializer(
                    profile,
                    data=request.data,
                    partial=True
                )

                if serializer.is_valid():
                    serializer.save()

                    return Response(
                        {
                            "message": "Seller verification updated successfully.",
                            "seller": SellerProfileSerializer(profile).data
                        },
                        status=status.HTTP_200_OK
                    )

                return Response(
                    serializer.errors,
                    status=status.HTTP_400_BAD_REQUEST
                )

        except SellerProfile.DoesNotExist:
            raise NotFound("Seller profile not found.")






class AdminCategoryListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request):
        categories = Category.objects.all().order_by("-created_at")

        serializer = CategorySerializer(
            categories,
            many=True,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def post(self, request):

        serializer = CategorySerializer(
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Category created successfully.",
                    "category": serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )





class AdminCategoryDetailView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]
    parser_classes = [MultiPartParser, FormParser]

    def get_object(self, category_id):
        try:
            return Category.objects.get(id=category_id)
        except Category.DoesNotExist:
            raise NotFound("Category not found.")

    def get(self, request, category_id):
        category = self.get_object(category_id)

        serializer = CategorySerializer(
            category,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def put(self, request, category_id):
        category = self.get_object(category_id)

        serializer = CategorySerializer(
            category,
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Category updated successfully.",
                    "category": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, category_id):
        category = self.get_object(category_id)

        serializer = CategorySerializer(
            category,
            data=request.data,
            partial=True,
            context={"request": request}
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Category updated successfully.",
                    "category": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, category_id):
        category = self.get_object(category_id)

        if not category.is_active:
            return Response(
                {"message": "Category is already inactive."},
                status=status.HTTP_400_BAD_REQUEST
            )

        category.is_active = False
        category.save(update_fields=["is_active", "updated_at"])

        return Response(
            {"message": "Category deactivated successfully."},
            status=status.HTTP_200_OK
        )



class AdminProductListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        products = Product.objects.select_related(
            "category"
        ).all().order_by("-created_at")

        serializer = ProductSerializer(
            products,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def post(self, request):
        serializer = ProductSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Product created successfully.",
                    "product": serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )





class AdminProductDetailView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def get_object(self, product_id):
        try:
            return Product.objects.select_related(
                "category"
            ).get(id=product_id)

        except Product.DoesNotExist:
            raise NotFound("Product not found.")

    def get(self, request, product_id):
        product = self.get_object(product_id)

        serializer = ProductSerializer(product)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def put(self, request, product_id):
        product = self.get_object(product_id)

        serializer = ProductSerializer(
            product,
            data=request.data
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Product updated successfully.",
                    "product": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, product_id):
        product = self.get_object(product_id)

        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Product updated successfully.",
                    "product": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, product_id):
        product = self.get_object(product_id)

        if not product.is_active:
            return Response(
                {"message": "Product is already inactive."},
                status=status.HTTP_400_BAD_REQUEST
            )

        product.is_active = False

        product.save(
            update_fields=["is_active", "updated_at"]
        )

        return Response(
            {"message": "Product deactivated successfully."},
            status=status.HTTP_200_OK
        )







class AdminSellerProductVerificationView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, listing_id):

        with transaction.atomic():

            try:
                listing = SellerProduct.objects.select_for_update().get(
                    id=listing_id
                )
            except SellerProduct.DoesNotExist:
                raise NotFound("Seller product listing not found.")

            serializer = SellerProductVerificationSerializer(
                listing,
                data=request.data,
                partial=True
            )

            if serializer.is_valid():
                serializer.save()

                return Response(
                    {
                        "message": "Seller product listing reviewed successfully.",
                        "listing": serializer.data
                    },
                    status=status.HTTP_200_OK
                )

            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )






class AdminSellerProductListView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):

        listings = SellerProduct.objects.select_related(
            "seller",
            "seller__user",
            "product",
            "product__category"
        ).prefetch_related(
            "images"
        ).all().order_by("-created_at")

        paginator = PageNumberPagination()

        paginated_listings = paginator.paginate_queryset(
            listings,
            request,
            view=self
        )

        serializer = AdminSellerProductInspectionSerializer(
            paginated_listings,
            many=True,
            context={"request": request}
        )

        return paginator.get_paginated_response(
            serializer.data
        )






class AdminSellerProductDetailView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request, listing_id):

        try:
            listing = SellerProduct.objects.select_related(
                "seller",
                "seller__user",
                "product",
                "product__category"
            ).prefetch_related(
                "images"
            ).get(id=listing_id)

        except SellerProduct.DoesNotExist:
            raise NotFound("Seller product listing not found.")

        serializer = AdminSellerProductInspectionSerializer(
            listing,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )
