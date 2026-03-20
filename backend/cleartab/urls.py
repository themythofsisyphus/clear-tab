from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from . import views

router = DefaultRouter()

router.register(r"groups", views.GroupViewSet, basename="group")
router.register(r"users", views.UserViewSet, basename="user")
router.register(r"transactions", views.TransactionViewSet, basename="transaction")
router.register(r"categories", views.SpendCategoryViewSet, basename="category")
router.register(
    r"group-transactions", views.GroupTransactionViewSet, basename="grouptransaction"
)

urlpatterns = [
    path("users/me/", views.UserViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy'
    }), kwargs={'pk': 'me'}),
    path("", include(router.urls)),
    path('auth/google/', views.GoogleLogin.as_view(), name='google_login'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('spending/summary', views.SpendingView.as_view(), name='spending_summary'),
]
