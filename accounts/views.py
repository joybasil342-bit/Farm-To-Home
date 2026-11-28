
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework import status

from django.db import transaction


from .serializers import RegistrationSerializer, OTPVerificationSerializer,  ResendOTPSerializer,  LoginSerializer, ForgotPasswordSerializer, VerifyResetOTPSerializer, ResetPasswordSerializer
from .utils import create_otp, send_otp_email, verify_otp,  can_resend_otp, generate_password_reset_token, verify_password_reset_token
from .models import User, OTPVerification



from rest_framework_simplejwt.tokens import RefreshToken

from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken





class RegisterView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = RegistrationSerializer(data=request.data)

        if serializer.is_valid():

            user = serializer.save()

            purpose = OTPVerification.Purpose.EMAIL_VERIFICATION

            otp = create_otp(user, purpose)

            send_otp_email(user, otp, purpose)

            return Response({
                "message": "Registration successful. Please check your email for the verification OTP.",
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "role": user.role,
                    "email_verified": user.email_verified
                }
            }, status=status.HTTP_201_CREATED)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )



    
class VerifyOTPView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = OTPVerificationSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        email = serializer.validated_data["email"]
        otp = serializer.validated_data["otp"]

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {"message": "Invalid email or OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if user.email_verified:
            return Response(
                {"message": "Email is already verified."},
                status=status.HTTP_400_BAD_REQUEST
            )

        is_valid, message = verify_otp(
            user,
            otp,
            OTPVerification.Purpose.EMAIL_VERIFICATION
        )

        if not is_valid:
            return Response(
                {"message": message},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.email_verified = True
        user.save(update_fields=["email_verified"])

        return Response(
            {"message": "Email verified successfully."},
            status=status.HTTP_200_OK
        )






class ResendOTPView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = ResendOTPSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        email = serializer.validated_data["email"]

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {"message": "If the account is eligible, an OTP will be sent."},
                status=status.HTTP_200_OK
            )

        if user.email_verified:
            return Response(
                {"message": "Email is already verified."},
                status=status.HTTP_400_BAD_REQUEST
            )

        purpose = OTPVerification.Purpose.EMAIL_VERIFICATION

        allowed, message = can_resend_otp(user, purpose)

        if not allowed:
            return Response(
                {"message": message},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        try:
            otp = create_otp(user, purpose)
            send_otp_email(user, otp, purpose)

        except Exception:
            return Response(
                {"message": "Unable to send OTP. Please try again later."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        return Response(
            {"message": "A new verification OTP has been sent."},
            status=status.HTTP_200_OK
        )




class LoginView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = LoginSerializer(
            data=request.data,
            context={"request": request}
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        user = serializer.validated_data["user"]

        refresh = RefreshToken.for_user(user)                         ##This creates a refresh token associated with the authenticated user.

        return Response(
            {
                "message": "Login successful.",
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "role": user.role,
                    "email_verified": user.email_verified
                },
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token)            ##refresh token can generate its corresponding access token.
                }
            },
            status=status.HTTP_200_OK
        )




class CurrentUserView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user

        return Response(
            {
                "id": user.id,
                "email": user.email,
                "role": user.role,
                "email_verified": user.email_verified
            },
            status=status.HTTP_200_OK
        )





class LogoutView(APIView):

    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response(
                {"error": "Refresh token is required."},
                status=400
            )

        try:
            token = RefreshToken(refresh_token)
            token.blacklist()

            return Response(
                {"message": "Logout successful."},
                status=200
            )

        except Exception:
            return Response(
                {"error": "Invalid or expired refresh token."},
                status=400
            )




class ForgotPasswordView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]

        user = User.objects.filter(email=email).first()

        # Always return the same response to avoid email enumeration
        if not user:
            return Response(
                {"message": "If the account exists, a reset OTP will be sent."},
                status=200
            )

        if not user.is_active:
            return Response(
                {"message": "If the account exists, a reset OTP will be sent."},
                status=200
            )

        allowed, message = can_resend_otp(
            user,
            OTPVerification.Purpose.PASSWORD_RESET
        )

        if not allowed:
            return Response(
                {"message": message},
                status=429
            )

        otp = create_otp(
            user,
            OTPVerification.Purpose.PASSWORD_RESET
        )

        send_otp_email(
            user,
            otp,
            OTPVerification.Purpose.PASSWORD_RESET
        )

        return Response(
            {"message": "If the account exists, a reset OTP will be sent."},
            status=200
        )




class VerifyResetOTPView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = VerifyResetOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]
        otp = serializer.validated_data["otp"]

        user = User.objects.filter(
            email=email,
            is_active=True
        ).first()

        if not user:
            return Response(
                {"error": "Invalid email or OTP."},
                status=400
            )

        is_valid, message = verify_otp(
            user,
            otp,
            OTPVerification.Purpose.PASSWORD_RESET
        )

        if not is_valid:
            return Response(
                {"error": message},
                status=400
            )

        reset_token = generate_password_reset_token(user)

        return Response(
            {
                "message": "OTP verified successfully.",
                "reset_token": reset_token
            },
            status=200
        )





class ResetPasswordView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        reset_token = serializer.validated_data["reset_token"]
        new_password = serializer.validated_data["new_password"]

        # Check the reset token
        user = verify_password_reset_token(reset_token)

        if not user:
            return Response(
                {"error": "Invalid or expired reset token."},
                status=400
            )

        with transaction.atomic():

            # Lock the user row to prevent concurrent password resets
            locked_user = User.objects.select_for_update().get(
                pk=user.pk
            )

            # Verify again after acquiring the lock
            if not verify_password_reset_token(reset_token):
                return Response(
                    {"error": "Invalid or expired reset token."},
                    status=400
                )

            # Change the password securely
            locked_user.set_password(new_password)
            locked_user.save(update_fields=["password"])

            # Revoke all outstanding refresh tokens for this user
            outstanding_tokens = OutstandingToken.objects.filter(
                user=locked_user
            )

            for outstanding_token in outstanding_tokens:
                BlacklistedToken.objects.get_or_create(
                    token=outstanding_token
                )

        return Response(
            {"message": "Password reset successful. Please log in again."},
            status=200
        )

