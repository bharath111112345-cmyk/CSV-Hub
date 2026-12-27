from django.core.management.base import BaseCommand
from documents.models import CSVDocument

class Command(BaseCommand):
    help = "Create a sample CSV document if the database is empty."

    def handle(self, *args, **options):
        if CSVDocument.objects.exists():
            self.stdout.write(self.style.WARNING("CSV documents already exist; no sample added."))
            return
        CSVDocument.objects.create(
            name="Sample customers",
            original_filename="sample-customers.csv",
            headers=["Name", "Email", "City", "Status"],
            rows=[
                ["Aarav Sharma", "aarav@example.com", "Hyderabad", "Active"],
                ["Diya Patel", "diya@example.com", "Pune", "Active"],
                ["Kabir Reddy", "kabir@example.com", "Bengaluru", "Pending"],
            ],
        )
        self.stdout.write(self.style.SUCCESS("Sample CSV document created."))
