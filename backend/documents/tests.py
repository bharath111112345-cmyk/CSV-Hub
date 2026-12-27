import csv
import io
from django.test import TestCase
from rest_framework.test import APIClient
from .models import CSVDocument

class CSVDocumentAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.document = CSVDocument.objects.create(
            name="People", original_filename="people.csv",
            headers=["Name", "City"], rows=[["Asha", "Hyderabad"]]
        )

    def test_list_documents(self):
        response = self.client.get("/api/documents/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_update_document(self):
        response = self.client.patch(
            f"/api/documents/{self.document.id}/",
            {"headers": ["Name", "City"], "rows": [["Ravi", "Pune"]]},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.document.refresh_from_db()
        self.assertEqual(self.document.rows[0][0], "Ravi")

    def test_download_document(self):
        response = self.client.get(f"/api/documents/{self.document.id}/download/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/csv", response["Content-Type"])
        self.assertIn("Name,City", response.content.decode("utf-8-sig"))
