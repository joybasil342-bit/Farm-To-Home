
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound

from accounts.permissions import IsSeller
from .models import SellerProfile
from .serializers import SellerProfileSerializer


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
