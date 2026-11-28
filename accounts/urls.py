from django.urls import path
from .views import RegisterView, VerifyOTPView, ResendOTPView, LoginView, CurrentUserView, LogoutView, ForgotPasswordView, VerifyResetOTPView, ResetPasswordView

from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("verify-otp/", VerifyOTPView.as_view(), name="verify_otp"),
    path("resend-otp/", ResendOTPView.as_view(), name="resend_otp"),
    path("login/", LoginView.as_view(), name="login"),
    path("me/", CurrentUserView.as_view(), name="current_user"),

    path("token/refresh/",TokenRefreshView.as_view(),name="token_refresh"),

    path("logout/", LogoutView.as_view(), name="logout"),
    path("forgot-password/",ForgotPasswordView.as_view(), name="forgot_password"),
    path("verify-reset-otp/",VerifyResetOTPView.as_view(),name="verify_reset_otp"),
    path("reset-password/",ResetPasswordView.as_view(),name="reset_password"),
]