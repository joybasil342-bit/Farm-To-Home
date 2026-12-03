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
from customers.models import CustomerProfile
from sellers.serializers import SellerProfileSerializer
from .serializers import SellerVerificationSerializer, SellerProductVerificationSerializer, AdminSellerProductInspectionSerializer, AdminSellerApplicationSerializer, AdminCustomerListSerializer
from catalog.serializers import CategorySerializer, ProductSerializer

from catalog.models import Category, Product, SellerProduct

from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.pagination import PageNumberPagination


from .pagination import AdminCategoryPagination

from django.db.models import Q, Count

from django.contrib.auth import get_user_model
User = get_user_model()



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





class AdminCustomerListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):

        # 1. Get only customer profiles belonging to customer accounts.
        customers = CustomerProfile.objects.select_related(
            "user"
        ).filter(
            user__role=User.Role.CUSTOMER
        ).order_by("-created_at")

        # 2. Search by customer name, email or phone number.
        search_query = request.query_params.get(
            "search", ""
        ).strip()

        if search_query:
            customers = customers.filter(
                Q(user__first_name__icontains=search_query) |
                Q(user__last_name__icontains=search_query) |
                Q(user__email__icontains=search_query) |
                Q(phone_number__icontains=search_query)
            )

        # 3. Filter by account status.
        active_filter = request.query_params.get(
            "is_active", ""
        ).strip().lower()

        if active_filter:
            if active_filter not in ["true", "false"]:
                return Response(
                    {
                        "is_active": [
                            "Use true or false."
                        ]
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            customers = customers.filter(
                user__is_active=(active_filter == "true")
            )

        # 4. Apply pagination.
        paginator = AdminCategoryPagination()

        paginated_customers = paginator.paginate_queryset(
            customers,
            request,
            view=self
        )

        serializer = AdminCustomerListSerializer(
            paginated_customers,
            many=True
        )

        response = paginator.get_paginated_response(
            serializer.data
        )

        # 5. Add global summary counts.
        all_customers = CustomerProfile.objects.filter(
            user__role=User.Role.CUSTOMER
        )

        response.data["total_count"] = all_customers.count()

        response.data["active_count"] = all_customers.filter(
            user__is_active=True
        ).count()

        response.data["inactive_count"] = all_customers.filter(
            user__is_active=False
        ).count()

        return response






class AdminSellerApplicationListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):

        # =========================================
        # 1. RETRIEVE SELLER APPLICATIONS
        # =========================================

        applications = SellerProfile.objects.select_related(
            "user"
        ).all().order_by("-created_at")


        # =========================================
        # 2. SEARCH SELLER APPLICATIONS
        # =========================================

        search_query = request.query_params.get(
            "search", ""
        ).strip()

        if search_query:
            applications = applications.filter(
                Q(store_name__icontains=search_query) |
                Q(contact_person__icontains=search_query) |
                Q(business_phone__icontains=search_query) |
                Q(business_email__icontains=search_query) |
                Q(user__first_name__icontains=search_query) |
                Q(user__last_name__icontains=search_query) |
                Q(user__email__icontains=search_query)
            )


        # =========================================
        # 3. FILTER BY VERIFICATION STATUS
        # =========================================

        status_filter = request.query_params.get(
            "verification_status", ""
        ).strip().upper()

        valid_statuses = [
            SellerProfile.VerificationStatus.PENDING,
            SellerProfile.VerificationStatus.APPROVED,
            SellerProfile.VerificationStatus.REJECTED,
        ]

        if status_filter:

            if status_filter not in valid_statuses:
                return Response(
                    {
                        "verification_status": [
                            "Use PENDING, APPROVED or REJECTED."
                        ]
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            applications = applications.filter(
                verification_status=status_filter
            )


        # =========================================
        # 4. FILTER BY ACCOUNT STATUS
        # =========================================

        active_filter = request.query_params.get(
            "is_active", ""
        ).strip().lower()

        if active_filter:

            if active_filter not in ["true", "false"]:
                return Response(
                    {
                        "is_active": [
                            "Use true or false."
                        ]
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            applications = applications.filter(
                is_active=(active_filter == "true")
            )


        # =========================================
        # 5. PAGINATION
        # =========================================

        paginator = AdminCategoryPagination()

        paginated_applications = paginator.paginate_queryset(
            applications,
            request,
            view=self
        )

        serializer = AdminSellerApplicationSerializer(
            paginated_applications,
            many=True
        )

        response = paginator.get_paginated_response(
            serializer.data
        )


        # =========================================
        # 6. GLOBAL APPLICATION SUMMARY COUNTS
        # =========================================

        response.data["total_count"] = SellerProfile.objects.count()

        response.data["pending_count"] = SellerProfile.objects.filter(
            verification_status=SellerProfile.VerificationStatus.PENDING
        ).count()

        response.data["approved_count"] = SellerProfile.objects.filter(
            verification_status=SellerProfile.VerificationStatus.APPROVED
        ).count()

        response.data["rejected_count"] = SellerProfile.objects.filter(
            verification_status=SellerProfile.VerificationStatus.REJECTED
        ).count()


        # =========================================
        # 7. APPROVED SELLER ACCOUNT COUNTS
        # =========================================

        response.data["approved_active_count"] = SellerProfile.objects.filter(
            verification_status=SellerProfile.VerificationStatus.APPROVED,
            is_active=True
        ).count()

        response.data["approved_inactive_count"] = SellerProfile.objects.filter(
            verification_status=SellerProfile.VerificationStatus.APPROVED,
            is_active=False
        ).count()


        return response









class AdminCategoryListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser,
    ]

    # =====================================
    # GET: LIST, SEARCH, FILTER AND PAGINATE
    # =====================================

    def get(self, request):

        # Start with all categories.
        categories = Category.objects.all().order_by("-created_at")

        # =====================================
        # 1. SERVER-SIDE SEARCH
        # =====================================

        search_query = request.query_params.get(
            "search", ""
        ).strip()

        if search_query:

            categories = categories.filter(
                Q(name__icontains=search_query) |
                Q(slug__icontains=search_query)
            )

        # =====================================
        # 2. STATUS FILTER
        # =====================================

        status_filter = request.query_params.get("is_active")

        if status_filter == "true":

            categories = categories.filter(
                is_active=True
            )

        elif status_filter == "false":

            categories = categories.filter(
                is_active=False
            )

        # =====================================
        # 3. PAGINATION
        # =====================================

        paginator = AdminCategoryPagination()

        paginated_categories = paginator.paginate_queryset(
            categories,
            request,
            view=self
        )

        # =====================================
        # 4. SERIALIZATION
        # =====================================

        serializer = CategorySerializer(
            paginated_categories,
            many=True,
            context={"request": request}
        )

        response = paginator.get_paginated_response(
            serializer.data
        )

        # =====================================
        # 5. GLOBAL SUMMARY COUNTS
        # =====================================

        response.data["active_count"] = Category.objects.filter(
            is_active=True
        ).count()

        response.data["inactive_count"] = Category.objects.filter(
            is_active=False
        ).count()

        return response

    # =====================================
    # POST: CREATE CATEGORY
    # =====================================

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
                    "category": serializer.data,
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )







class AdminCategoryDetailView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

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

    # =====================================
    # GET: LIST, SEARCH, FILTER AND PAGINATE
    # =====================================

    def get(self, request):

        # Step 1: Retrieve all products and their categories.
        # Also calculate the number of seller listings per product.

        products = Product.objects.select_related(
            "category"
        ).annotate(
            seller_listing_count=Count("seller_listings")
        ).order_by("-created_at")

        # =====================================
        # STEP 2: SEARCH PRODUCTS
        # =====================================

        search_query = request.query_params.get(
            "search", ""
        ).strip()

        if search_query:

            products = products.filter(
                Q(name__icontains=search_query) |
                Q(slug__icontains=search_query)
            )

        # =====================================
        # STEP 3: FILTER BY CATEGORY
        # =====================================

        category_filter = request.query_params.get("category")

        if category_filter:

            if not category_filter.isdigit():

                return Response(
                    {
                        "category": [
                            "Enter a valid category ID."
                        ]
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            products = products.filter(
                category_id=int(category_filter)
            )

        # =====================================
        # STEP 4: FILTER BY ACTIVE STATUS
        # =====================================

        status_filter = request.query_params.get("is_active")

        if status_filter == "true":

            products = products.filter(
                is_active=True
            )

        elif status_filter == "false":

            products = products.filter(
                is_active=False
            )

        elif status_filter not in [None, ""]:

            return Response(
                {
                    "is_active": [
                        "Use true or false."
                    ]
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # =====================================
        # STEP 5: PAGINATION
        # =====================================

        paginator = AdminCategoryPagination()

        paginated_products = paginator.paginate_queryset(
            products,
            request,
            view=self
        )

        # =====================================
        # STEP 6: SERIALIZATION
        # =====================================

        serializer = ProductSerializer(
            paginated_products,
            many=True,
            context={"request": request}
        )

        response = paginator.get_paginated_response(
            serializer.data
        )

        # =====================================
        # STEP 7: GLOBAL SUMMARY COUNTS
        # =====================================

        response.data["total_count"] = Product.objects.count()

        response.data["active_count"] = Product.objects.filter(
            is_active=True
        ).count()

        response.data["inactive_count"] = Product.objects.filter(
            is_active=False
        ).count()

        return response

    # =====================================
    # POST: CREATE PRODUCT
    # =====================================

    def post(self, request):

        serializer = ProductSerializer(
            data=request.data,
            context={"request": request}
        )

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

    # =====================================
    # GET: PRODUCT DETAILS
    # =====================================

    def get(self, request, product_id):

        product = self.get_object(product_id)

        serializer = ProductSerializer(
            product,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    # =====================================
    # PUT: FULL UPDATE
    # =====================================

    def put(self, request, product_id):

        product = self.get_object(product_id)

        serializer = ProductSerializer(
            product,
            data=request.data,
            context={"request": request}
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

    # =====================================
    # PATCH: PARTIAL UPDATE
    # =====================================

    def patch(self, request, product_id):

        product = self.get_object(product_id)

        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=True,
            context={"request": request}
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

    # =====================================
    # DELETE: SOFT DEACTIVATION
    # =====================================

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

        # =====================================
        # STEP 1: RETRIEVE SELLER LISTINGS
        # =====================================

        listings = SellerProduct.objects.select_related(
            "seller",
            "seller__user",
            "product",
            "product__category"
        ).prefetch_related(
            "images"
        ).all().order_by("-created_at")


        # =====================================
        # STEP 2: SEARCH BY PRODUCT OR SELLER
        # =====================================

        search_query = request.query_params.get(
            "search", ""
        ).strip()

        if search_query:

            listings = listings.filter(
                Q(product__name__icontains=search_query) |
                Q(seller__store_name__icontains=search_query) |
                Q(seller__user__email__icontains=search_query)
            )


        # =====================================
        # STEP 3: FILTER BY LISTING STATUS
        # =====================================

        status_filter = request.query_params.get(
            "listing_status", ""
        ).strip().upper()

        valid_statuses = [
            SellerProduct.ListingStatus.PENDING,
            SellerProduct.ListingStatus.APPROVED,
            SellerProduct.ListingStatus.REJECTED
        ]

        if status_filter:

            if status_filter not in valid_statuses:

                return Response(
                    {
                        "listing_status": [
                            "Use PENDING, APPROVED or REJECTED."
                        ]
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            listings = listings.filter(
                listing_status=status_filter
            )


        # =====================================
        # STEP 4: PAGINATION
        # =====================================

        paginator = AdminCategoryPagination()

        paginated_listings = paginator.paginate_queryset(
            listings,
            request,
            view=self
        )


        # =====================================
        # STEP 5: SERIALIZATION
        # =====================================

        serializer = AdminSellerProductInspectionSerializer(
            paginated_listings,
            many=True,
            context={"request": request}
        )

        response = paginator.get_paginated_response(
            serializer.data
        )


        # =====================================
        # STEP 6: GLOBAL SUMMARY COUNTS
        # =====================================

        response.data["total_count"] = SellerProduct.objects.count()

        response.data["pending_count"] = SellerProduct.objects.filter(
            listing_status=SellerProduct.ListingStatus.PENDING
        ).count()

        response.data["approved_count"] = SellerProduct.objects.filter(
            listing_status=SellerProduct.ListingStatus.APPROVED
        ).count()

        response.data["rejected_count"] = SellerProduct.objects.filter(
            listing_status=SellerProduct.ListingStatus.REJECTED
        ).count()


        return response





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
