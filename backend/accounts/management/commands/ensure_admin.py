import os
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model


class Command(BaseCommand):
    help = "Idempotently create an ADMIN superuser from ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_FULL_NAME env vars."

    def handle(self, *args, **options):
        email = os.getenv("ADMIN_EMAIL")
        password = os.getenv("ADMIN_PASSWORD")
        full_name = os.getenv("ADMIN_FULL_NAME", "System Admin")

        if not email or not password:
            self.stdout.write(
                self.style.WARNING("ADMIN_EMAIL or ADMIN_PASSWORD not set; skipping admin creation.")
            )
            return

        User = get_user_model()
        if User.objects.filter(email=email).exists():
            self.stdout.write(self.style.SUCCESS(f"Admin user {email} already exists."))
            return

        User.objects.create_superuser(
            email=email,
            password=password,
            full_name=full_name,
            role="ADMIN",
        )
        self.stdout.write(self.style.SUCCESS(f"Created admin superuser {email}."))
