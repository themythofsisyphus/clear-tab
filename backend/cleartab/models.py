from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    name = models.CharField(max_length=30)
    email = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_shadow = models.BooleanField(default=False)


class Group(models.Model):
    name = models.CharField(max_length=30)
    description = models.CharField(max_length=255, null=True, blank=True)
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    members = models.ManyToManyField("User", through="UserGroup", related_name="my_groups")


class UserGroup(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    group = models.ForeignKey(Group, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "group"], name="unique_user_group_membership"
            )
        ]


class SpendCategory(models.Model):
    name = models.CharField(max_length=20)


class GroupTransaction(models.Model):
    amount = models.IntegerField()
    name = models.CharField(max_length=30)
    is_settled = models.BooleanField(default=False)
    paid_by = models.ForeignKey(User, on_delete=models.CASCADE)
    group = models.ForeignKey(Group, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class TransactionManager(models.Manager):
    """Custom manager for Transaction model to handle common aggregation queries."""
    
    def monthly_total(self, user, date=None):
        """Calculates the total spending for a user in a given month."""
        from django.utils import timezone
        dt = date or timezone.localtime(timezone.now())
        return self.filter(
            user=user,
            created_at__year=dt.year,
            created_at__month=dt.month
        ).aggregate(total=models.Sum("amount"))["total"] or 0

    def for_period(self, user, period="month"):
        """Returns a queryset of transactions for a user within a given period."""
        from django.utils import timezone
        dt = timezone.localtime(timezone.now()).replace(hour=0, minute=0, second=0, microsecond=0)
        
        if period == "week":
            start_date = dt - timezone.timedelta(days=7)
        elif period == "year":
            start_date = dt.replace(month=1, day=1)
        else: # month
            start_date = dt.replace(day=1)
            
        return self.filter(user=user, created_at__gte=start_date)


class Transaction(models.Model):
    amount = models.IntegerField()
    name = models.CharField(max_length=30)
    category = models.ForeignKey(
        SpendCategory, null=True, blank=True, on_delete=models.SET_NULL
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    group_transaction = models.ForeignKey(
        GroupTransaction,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="transactions",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    objects = TransactionManager()
