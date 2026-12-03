
from django.db import IntegrityError, transaction

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound

from accounts.permissions import IsSeller
from .models import SellerProfile
from .serializers import SellerProfileSerializer, PublicSellerSerializer

from rest_framework.permissions import AllowAny


class SellerOnboardingView(APIView):

    permission_classes = [IsAuthenticated, IsSeller]

    def post(self, request):

        # Check whether the seller already has a profile.
        if SellerProfile.objects.filter(user=request.user).exists():
            return Response(
                {"detail": "Seller profile already exists."},
                status=status.HTTP_409_CONFLICT
            )

        # Email verification is required before onboarding.
        if not request.user.email_verified:
            return Response(
                {"detail": "Please verify your email before onboarding."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = SellerProfileSerializer(
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            try:
                with transaction.atomic():
                    profile = serializer.save()

            except IntegrityError:
                return Response(
                    {"detail": "Seller profile already exists."},
                    status=status.HTTP_409_CONFLICT
                )

            return Response(
                SellerProfileSerializer(profile).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )



class SellerProfileView(APIView):

    permission_classes = [IsAuthenticated, IsSeller]

    def get(self, request):

        try:
            profile = SellerProfile.objects.get(user=request.user)

        except SellerProfile.DoesNotExist:
            raise NotFound("Seller profile not found.")

        serializer = SellerProfileSerializer(profile)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def put(self, request):

        try:
            profile = SellerProfile.objects.get(user=request.user)

        except SellerProfile.DoesNotExist:
            raise NotFound("Seller profile not found.")

        serializer = SellerProfileSerializer(
            profile,
            data=request.data
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request):

        try:
            profile = SellerProfile.objects.get(user=request.user)

        except SellerProfile.DoesNotExist:
            raise NotFound("Seller profile not found.")

        serializer = SellerProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )








class PublicSellerListView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        sellers = SellerProfile.objects.filter(
            verification_status="APPROVED",
            is_active=True
        ).order_by("store_name")

        serializer = PublicSellerSerializer(sellers, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )
