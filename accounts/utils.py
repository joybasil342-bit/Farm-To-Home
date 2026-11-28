import secrets
from datetime import timedelta

from django.contrib.auth.hashers import make_password
from django.utils import timezone

from .models import OTPVerification


from django.contrib.auth.hashers import check_password
from django.db import transaction
from django.utils import timezone



from django.core import signing
from django.contrib.auth import get_user_model



def generate_otp():
    return str(secrets.randbelow(900000) + 100000)


def hash_otp(otp):
    return make_password(otp)


def create_otp(user, purpose):
    OTPVerification.objects.filter(
        user=user,
        purpose=purpose,
        is_used=False
    ).update(is_used=True)

    otp = generate_otp()

    OTPVerification.objects.create(
        user=user,
        purpose=purpose,
        code_hash=hash_otp(otp),
        expires_at=timezone.now() + timedelta(minutes=5)
    )

    return otp




def verify_otp(user, submitted_otp, purpose):

    with transaction.atomic():

        record = OTPVerification.objects.select_for_update().filter(
            user=user,
            purpose=purpose,
            is_used=False
        ).order_by("-created_at").first()

        if not record:
            return False, "No active OTP found."

        if record.expires_at <= timezone.now():
            record.is_used = True
            record.save(update_fields=["is_used"])
            return False, "OTP has expired."

        if record.attempts >= 5:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return False, "Maximum attempts exceeded."

        if not check_password(submitted_otp, record.code_hash):
            record.attempts += 1

            if record.attempts >= 5:
                record.is_used = True

            record.save(update_fields=["attempts", "is_used"])

            return False, "Invalid OTP."

        record.is_used = True
        record.save(update_fields=["is_used"])

        return True, "OTP verified successfully."





def can_resend_otp(user, purpose):

    now = timezone.now()

    one_hour_ago = now - timedelta(hours=1)

    recent_otp_count = OTPVerification.objects.filter(
        user=user,
        purpose=purpose,
        created_at__gte=one_hour_ago
    ).count()

    if recent_otp_count >= 5:
        return False, "Maximum OTP requests reached. Try again later."

    last_otp = OTPVerification.objects.filter(
        user=user,
        purpose=purpose
    ).order_by("-created_at").first()

    if not last_otp:
        return True, "You can request an OTP."

    elapsed = (now - last_otp.created_at).total_seconds()

    cooldown = 60

    if elapsed < cooldown:
        remaining = int(cooldown - elapsed) + 1

        return False, f"Please wait {remaining} seconds before requesting another OTP."

    return True, "You can request an OTP."



from django.core.mail import send_mail
from django.conf import settings


def send_otp_email(user, otp, purpose):

    if purpose == OTPVerification.Purpose.EMAIL_VERIFICATION:
        subject = "Verify your Farm to Home account"
        message = f"""
Hello,

Your Farm to Home verification code is: {otp}

This OTP expires in 5 minutes.

If you did not request this code, please ignore this email.

Farm to Home Team
"""

    elif purpose == OTPVerification.Purpose.PASSWORD_RESET:
        subject = "Farm to Home Password Reset"
        message = f"""
Hello,

Your password reset code is: {otp}

This OTP expires in 5 minutes.

If you did not request this code, please ignore this email.

Farm to Home Team
"""

    else:
        raise ValueError("Invalid OTP purpose")

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False
    )




User = get_user_model()

RESET_TOKEN_SALT = "farm-to-home-password-reset"



def generate_password_reset_token(user):
    return signing.dumps(
        {
            "user_id": user.id,
            "password_hash": user.password,
        },
        salt=RESET_TOKEN_SALT
    )


def verify_password_reset_token(token):

    try:
        data = signing.loads(
            token,
            salt=RESET_TOKEN_SALT,
            max_age=600
        )

        user = User.objects.get(id=data["user_id"])

        # Check whether the password has changed
        if user.password != data["password_hash"]:
            return None

        return user

    except (
        signing.BadSignature,
        signing.SignatureExpired,
        User.DoesNotExist,
        KeyError,
    ):
        return None
