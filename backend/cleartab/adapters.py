from allauth.socialaccount.adapter import DefaultSocialAccountAdapter
from django.contrib.auth import get_user_model

class ClearTabSocialAccountAdapter(DefaultSocialAccountAdapter):
    def pre_social_login(self, request, sociallogin):
        user = sociallogin.user
        if user.id:
            return
        if not user.email:
            return

        User = get_user_model()
        try:
            existing_user = User.objects.get(email=user.email)
            
            if existing_user.is_shadow:
                existing_user.is_shadow = False
                existing_user.is_active = True
                
                data = sociallogin.account.extra_data
                given_name = data.get('given_name') or ''
                family_name = data.get('family_name') or ''
                name = data.get('name') or f"{given_name} {family_name}".strip()
                
                if name:
                    existing_user.name = name
                    
                existing_user.save()
                
            sociallogin.connect(request, existing_user)
        except User.DoesNotExist:
            pass
        except Exception as e:
            pass

    def save_user(self, request, sociallogin, form=None):
        user = super().save_user(request, sociallogin, form)
        
        data = sociallogin.account.extra_data
        if not user.name:
            user.name = data.get('name') or data.get('given_name', '') + ' ' + data.get('family_name', '')
            user.save()

        return user
