from django.db.models import Sum
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response

from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from dj_rest_auth.registration.views import SocialLoginView
from rest_framework.views import APIView

from .utils import SettlementUtil, UserUtil

from .models import Group, GroupTransaction, Transaction, User, UserGroup, SpendCategory
from .serializers import (
    GroupSerializer,
    GroupTransactionSerializer,
    TransactionSerializer,
    UserSerializer,
    SpendCategorySerializer,
)


class SpendCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SpendCategory.objects.all()
    serializer_class = SpendCategorySerializer
    permission_classes = [IsAuthenticated]


class GroupViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = GroupSerializer

    def get_queryset(self):
        return self.request.user.my_groups.all()

    @action(detail=True, methods=["get"])
    def transactions(self, request, pk=None):
        group = self.get_object()

        group_transactions = GroupTransaction.objects.filter(
            group=group, is_settled=False
        )
        serializer = GroupTransactionSerializer(group_transactions, many=True)

        return Response(serializer.data)

    @action(detail=True, methods=["get"])
    def settlements(self, request, pk=None):
        group = self.get_object()

        group_transactions = GroupTransaction.objects.filter(
            group=group, is_settled=False
        )
        users = UserGroup.objects.filter(group=group)
        settlements = SettlementUtil().calculate_settlements(users, group_transactions)
        
        # Optimize by getting all unique user IDs involved in settlements
        user_ids = set()
        for s in settlements:
            user_ids.add(s["payer"])
            user_ids.add(s["payee"])
            
        user_map = {user.id: user.name for user in User.objects.filter(id__in=user_ids)}
        
        # Add names to settlements using the user_map
        for settlement in settlements:
            settlement["payer_name"] = user_map.get(settlement["payer"], "Unknown")
            settlement["payee_name"] = user_map.get(settlement["payee"], "Unknown")
            
        return Response(settlements)

    @action(detail=True, methods=["get"])
    def members(self, request, pk=None):
        group = self.get_object()
        return Response(UserSerializer(group.members.all(), many=True).data)

    @action(detail=True, methods=["post"])
    def add_member(self, request, pk=None):
        group = self.get_object()
        email = request.data.get("email")
        if not email:
            return Response({"error": "Email is required"}, status=400)
        
        user = UserUtil.get_or_create_shadow_user(email)
        _, created = UserUtil.add_user_to_group(user, group)
        
        if not created:
            return Response({"message": "User is already a member"}, status=200)
            
        return Response(UserSerializer(user).data, status=201)

    @action(detail=True, methods=["post"])
    def remove_member(self, request, pk=None):
        group = self.get_object()
        user_id = request.data.get("user_id")
        if not user_id:
            return Response({"error": "User ID is required"}, status=400)
            
        # Prevent removing oneself if they are the creator? 
        # For now, just remove.
        ug = UserGroup.objects.filter(group=group, user_id=user_id).first()
        if not ug:
            return Response({"error": "User is not a member of this group"}, status=404)
            
        ug.delete()
        return Response({"message": "Member removed successfully"}, status=200)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class UserViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = User.objects.all()
    serializer_class = UserSerializer

    def get_object(self):
        if self.kwargs.get("pk") == "me":
            return self.request.user
        return super().get_object()

    @action(detail=True, methods=["get"])
    def transactions(self, request, pk=None):
        user = self.get_object()
        serializer = TransactionSerializer(user.transaction_set.all(), many=True)
        return Response(serializer.data)


class TransactionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = TransactionSerializer

    def get_queryset(self):
        return (
            Transaction.objects.select_related("user", "group_transaction", "category")
            .filter(user=self.request.user)
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=False, methods=["get"])
    def analytics(self, request):
        from django.db.models import Sum, Count, Avg
        from django.db.models.functions import TruncMonth, TruncDay
        from django.utils import timezone
        from datetime import timedelta
        
        period = request.query_params.get("period", "month")
        category_id = request.query_params.get("category")
        user = self.request.user
        now = timezone.now()
        
        # 0. Base Querysets
        qs = Transaction.objects.for_period(user, period).select_related("category")
        if category_id:
            qs = qs.filter(category_id=category_id)
            
        total = qs.aggregate(total=Sum("amount"))["total"] or 0
        
        # 1. Category Distribution
        cat_dist = (
            qs.values("category__name", "category__id")
            .annotate(total=Sum("amount"))
            .order_by("-total")
        )
        categories = [{
            "name": x["category__name"] or "Other",
            "id": x["category__id"],
            "total": float(x["total"]),
            "color": None # Will be mapped on frontend
        } for x in cat_dist]
            
        # 2. Daily average & Forecast (Assuming 30 day month for simplicity)
        days_in_period = 7 if period == "week" else (365 if period == "year" else 30)
        daily_avg = total / max(days_in_period, 1)
        forecast = daily_avg * days_in_period
        
        # 3. Comparison with previous period
        prev_start = now - timedelta(days=days_in_period * 2)
        prev_end = now - timedelta(days=days_in_period)
        prev_total = Transaction.objects.filter(
            user=user,
            created_at__gte=prev_start,
            created_at__lt=prev_end
        ).aggregate(total=Sum("amount"))["total"] or 0
        
        delta = 0
        if prev_total > 0:
            delta = ((total - prev_total) / prev_total) * 100
            
        # 4. Recurring Predictions (Top same-named transactions)
        recurring = (
            qs.values("name")
            .annotate(count=Count("id"), total_amt=Sum("amount"))
            .filter(count__gt=1)
            .order_by("-total_amt")[:3]
        )
        prediction = [{"name": x["name"], "count": x["count"], "total": float(x["total_amt"])} for x in recurring]

        # 5. Trend Logic
        if period == "year":
            trend_qs = qs.annotate(date_group=TruncMonth("created_at"))
        else:
            trend_qs = qs.annotate(date_group=TruncDay("created_at"))
            
        trend_data = (
            trend_qs.values("date_group")
            .annotate(total=Sum("amount"))
            .order_by("date_group")
        )
        trend = [{
            "label": x["date_group"].strftime("%b %d" if period != "year" else "%b"),
            "amount": float(x["total"])
        } for x in trend_data]
            
        return Response({
            "total": float(total),
            "forecast": float(forecast),
            "comparison_delta": float(delta),
            "prev_total": float(prev_total),
            "categories": categories,
            "trend": trend,
            "predictions": prediction,
            "period": period,
            "insights": {
                "top_category": categories[0]["name"] if categories else "N/A",
                "savings_potential": float(total * 0.12), # Business logic: 12% saving target
                "daily_average": float(daily_avg)
            }
        })


class GroupTransactionViewSet(viewsets.ModelViewSet):
    serializer_class = GroupTransactionSerializer

    def get_queryset(self):
        return (
            GroupTransaction.objects.select_related("paid_by", "group")
            .prefetch_related("transactions__user")
            .all()
        )

class SpendingView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        total_spending = Transaction.objects.monthly_total(request.user)
        return Response({"total": total_spending})


class GoogleLogin(SocialLoginView):
    adapter_class = GoogleOAuth2Adapter
    client_class = OAuth2Client

    @property
    def callback_url(self):
        # On mobile/Expo Go, the redirect URI is actually handled by the app proxy.
        # This dynamic property ensures the backend uses the callback_url sent from the frontend
        # or defaults to the standard localhost one.
        val = self.request.data.get('callback_url') or 'http://localhost:8000/auth/google/callback'
        import logging
        logger = logging.getLogger('cleartab')
        logger.debug(f"Google Login callback_url: {val}")
        return val
