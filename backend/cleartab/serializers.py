from rest_framework import serializers

from .models import Group, GroupTransaction, SpendCategory, Transaction, User, UserGroup
from .utils import UserUtil, TransactionUtil


class SpendCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = SpendCategory
        fields = ["id", "name"]

class GroupSerializer(serializers.ModelSerializer):
    member_emails = serializers.ListField(
        child=serializers.EmailField(), write_only=True, required=False
    )

    class Meta:
        model = Group
        fields = ["id", "name", "description", "member_emails"]
        read_only_fields = ["created_at", "updated_at"]

    def create(self, validated_data):
        member_emails = validated_data.pop("member_emails", [])
        group = super().create(validated_data)
        
        # Add creator to the group
        creator = validated_data.get("created_by")
        if creator:
            UserUtil.add_user_to_group(creator, group)
            
        # Add other users by their email
        for email in member_emails:
            if creator and email == creator.email:
                continue
            
            user = UserUtil.get_or_create_shadow_user(email)
            UserUtil.add_user_to_group(user, group)
            
        return group


class UserGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserGroup
        fields = ["id", "user", "group"]

        read_only_fields = ["created_by", "created_at", "updated_at"]


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "name", "email"]

        read_only_fields = ["created_at", "updated_at", "email"]


class TransactionSerializer(serializers.ModelSerializer):
    group_transaction = serializers.PrimaryKeyRelatedField(read_only=True)
    name = serializers.CharField(required=False)
    category = serializers.PrimaryKeyRelatedField(
        queryset=SpendCategory.objects.all(),
        required=False,
        allow_null=True
    )
    category_name = serializers.SerializerMethodField()
    user_name = serializers.SerializerMethodField()
    group_transaction_name = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = ["id", "name", "amount", "user", "group_transaction", "category", "category_name", "user_name", "group_transaction_name"]
        read_only_fields = ["created_at", "updated_at"]
        extra_kwargs = {"user": {"required": False, "allow_null": True}}

    def get_category_name(self, obj):
        if obj.category:
            return obj.category.name
        return None

    def get_user_name(self, obj):
        return obj.user.name
    
    def get_group_transaction_name(self, obj):
        if obj.group_transaction:
            return obj.group_transaction.group.name
        return None

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Amount should be positive or greater than 0"
            )
        return value


class GroupTransactionSerializer(serializers.ModelSerializer):
    transactions = TransactionSerializer(many=True, required=False)

    class Meta:
        model = GroupTransaction
        fields = [
            "id",
            "name",
            "amount",
            "paid_by",
            "group",
            "is_settled",
            "transactions",
        ]

        read_only_fields = ["created_at", "updated_at"]

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        representation["paid_by"] = UserSerializer(instance.paid_by).data
        return representation

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Amount should be positive or greater than 0"
            )
        return value

    def create(self, validated_data):
        transactions_data = validated_data.pop("transactions")
        group_transaction = GroupTransaction.objects.create(**validated_data)

        TransactionUtil.create_transaction_splits(group_transaction, transactions_data)

        return group_transaction

    def update(self, instance, validated_data):
        transactions_data = validated_data.pop("transactions", None)

        # Update top-level group transaction fields (name, amount, etc.)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # If new split data was provided, replace all child transactions
        if transactions_data is not None:
            instance.transactions.all().delete()
            TransactionUtil.create_transaction_splits(instance, transactions_data)

        return instance
