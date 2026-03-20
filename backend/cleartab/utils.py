from .models import User, UserGroup, Transaction, GroupTransaction

class SettlementUtil:
    """Utility class for calculating settlements between group members."""

    @staticmethod
    def calculate_settlements(users, group_transactions):
        balances = dict()
        for user_group in users:
            balances[user_group.user_id] = 0

        for gtx in group_transactions:
            balances[gtx.paid_by_id] += gtx.amount

            for tx in gtx.transactions.all():
                balances[tx.user_id] -= tx.amount

        creditors = []
        debtors = []

        for user_id, amount in balances.items():
            if amount > 0:
                creditors.append([user_id, amount])
            elif amount < 0:
                debtors.append([user_id, -amount])

        settlements = []

        while creditors and debtors:
            creditor, credit_amount = creditors.pop()
            debtor, debt_amount = debtors.pop()

            settle_amount = min(credit_amount, debt_amount)

            settlements.append(
                {
                    "payer": debtor,
                    "payee": creditor,
                    "amount": settle_amount,
                }
            )

            if credit_amount > debt_amount:
                creditors.append([creditor, credit_amount - debt_amount])
            elif debt_amount > credit_amount:
                debtors.append([debtor, debt_amount - credit_amount])

        return settlements


class UserUtil:
    """Utility class for common user-related operations."""

    @staticmethod
    def get_or_create_shadow_user(email):
        """
        Retrieves a user by email. if not found, creates a shadow user.
        """
        user = User.objects.filter(email=email).first()
        if not user:
            # Generate a simple name from email for shadow users
            name = email.split("@")[0][:30].capitalize()
            # Use email as username for uniqueness
            user = User.objects.create(
                username=email,
                email=email,
                name=name,
                is_shadow=True,
                is_active=False
            )
        return user

    @staticmethod
    def add_user_to_group(user, group):
        """
        Adds a user to a group if they aren't already a member.
        Returns the UserGroup instance and a boolean (created).
        """
        return UserGroup.objects.get_or_create(user=user, group=group)


class TransactionUtil:
    """Utility class for common transaction-related operations."""

    @staticmethod
    def create_transaction_splits(group_transaction, transactions_data):
        """
        Creates individual Transaction records for a GroupTransaction split.
        """
        created_transactions = []
        for tx_data in transactions_data:
            category = tx_data.pop("category", None)
            tx = Transaction.objects.create(
                group_transaction=group_transaction,
                name=group_transaction.name,
                category=category,
                **tx_data,
            )
            created_transactions.append(tx)
        return created_transactions
