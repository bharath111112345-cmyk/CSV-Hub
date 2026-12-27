import csv
import io

from django.http import HttpResponse
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response

from .models import CSVDocument
from .serializers import CSVDocumentSerializer


@api_view(["GET"])
def health_check(request):
    return Response({"status": "ok", "message": "CSV Hub API is running"})


class CSVDocumentViewSet(viewsets.ModelViewSet):
    queryset = CSVDocument.objects.all()
    serializer_class = CSVDocumentSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return CSVDocument.objects.all().order_by("-updated_at")

    def create(self, request, *args, **kwargs):
        uploaded = request.FILES.get("file")
        if uploaded is None:
            return Response({"error": "Choose a CSV file to upload."},
                            status=status.HTTP_400_BAD_REQUEST)
        if not uploaded.name.lower().endswith(".csv"):
            return Response({"error": "Only .csv files are supported."},
                            status=status.HTTP_400_BAD_REQUEST)
        if uploaded.size > 5 * 1024 * 1024:
            return Response({"error": "Maximum upload size is 5 MB."},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            content = uploaded.read().decode("utf-8-sig")
            parsed = list(csv.reader(io.StringIO(content)))
        except UnicodeDecodeError:
            return Response({"error": "Please save the CSV using UTF-8 encoding."},
                            status=status.HTTP_400_BAD_REQUEST)
        except csv.Error:
            return Response({"error": "The CSV file could not be parsed."},
                            status=status.HTTP_400_BAD_REQUEST)

        if not parsed:
            return Response({"error": "The CSV file is empty."},
                            status=status.HTTP_400_BAD_REQUEST)
        headers = [str(value) for value in parsed[0]]
        if not headers:
            return Response({"error": "The CSV needs a header row."},
                            status=status.HTTP_400_BAD_REQUEST)
        width = len(headers)
        rows = [(row + [""] * width)[:width] for row in parsed[1:]]
        name = uploaded.name.rsplit(".", 1)[0][:255]
        document = CSVDocument.objects.create(
            name=name or "Untitled CSV",
            original_filename=uploaded.name[:255],
            headers=headers,
            rows=rows,
        )
        return Response(CSVDocumentSerializer(document).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get"])
    def download(self, request, pk=None):
        document = self.get_object()
        output = io.StringIO(newline="")
        writer = csv.writer(output)
        writer.writerow(document.headers)
        writer.writerows(document.rows)
        response = HttpResponse("\ufeff" + output.getvalue(), content_type="text/csv; charset=utf-8")
        safe_name = "".join(ch for ch in document.name if ch.isalnum() or ch in (" ", "-", "_")).strip()
        response["Content-Disposition"] = f'attachment; filename="{safe_name or "csv-hub"}.csv"'
        return response
