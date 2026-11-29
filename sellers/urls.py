from django.urls import path
from .views import SellerProfileView, SellerOnboardingView

urlpatterns = [
    path("onboarding/", SellerOnboardingView.as_view(), name="seller-onboarding"),
    path("profile/", SellerProfileView.as_view(), name="seller-profile"),
]