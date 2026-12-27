from django.contrib import admin
from .models import CSVDocument

@admin.register(CSVDocument)
class CSVDocumentAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "original_filename", "updated_at")
    search_fields = ("name", "original_filename")
