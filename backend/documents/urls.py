from rest_framework.routers import DefaultRouter
from .views import CSVDocumentViewSet

router = DefaultRouter()
router.register("documents", CSVDocumentViewSet, basename="document")
urlpatterns = router.urls
