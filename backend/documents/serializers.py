from rest_framework import serializers
from .models import CSVDocument

class CSVDocumentSerializer(serializers.ModelSerializer):
    row_count = serializers.SerializerMethodField()
    column_count = serializers.SerializerMethodField()

    class Meta:
        model = CSVDocument
        fields = [
            "id", "name", "original_filename", "headers", "rows",
            "row_count", "column_count", "created_at", "updated_at"
        ]
        read_only_fields = ["id", "original_filename", "created_at", "updated_at",
                            "row_count", "column_count"]

    def get_row_count(self, obj):
        return len(obj.rows)

    def get_column_count(self, obj):
        return len(obj.headers)

    def validate_headers(self, value):
        if not isinstance(value, list) or not value:
            raise serializers.ValidationError("CSV must have at least one column.")
        if len(value) > 200:
            raise serializers.ValidationError("A maximum of 200 columns is supported.")
        return [str(item) for item in value]

    def validate_rows(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Rows must be a list.")
        if len(value) > 100000:
            raise serializers.ValidationError("A maximum of 100,000 rows is supported.")
        return value

    def validate(self, attrs):
        headers = attrs.get("headers", getattr(self.instance, "headers", []))
        rows = attrs.get("rows", getattr(self.instance, "rows", []))
        width = len(headers)
        cleaned = []
        for row in rows:
            if not isinstance(row, list):
                raise serializers.ValidationError({"rows": "Every row must be an array."})
            cleaned.append([str(cell) for cell in (row + [""] * width)[:width]])
        attrs["rows"] = cleaned
        return attrs
