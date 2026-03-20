# 💎 ClearTab

**ClearTab** is a premium, high-performance expense management and group-sharing application built with a stunning "glossy" UI. It simplifies tracking personal spending and splitting bills with friends, all while providing a state-of-the-art visual experience.

![ClearTab Hero Mockup](./assets/images/cleartab_hero_mockup.png)

## 🚀 Key Features

### 📊 Sophisticated Dashboard
- **Real-time Analytics**: Instant overview of your total spending.
- **Category-wise Breakdown**: Beautifully visualized spending patterns (Food, Shopping, Travel, etc.).
- **Localized Experience**: Full support for Indian Rupee (₹) and localized formatting.

### 👥 Group Transactions & Bill Splitting
- **Dynamic Groups**: Create groups for trips, roommates, or dinner outings.
- **Easy Splitting**: Split transactions among group members with a single tap.
- **Settlement Tracking**: Keep track of who owes whom at a glance.

### 🔐 Secure Authentication
- **Multi-Platform Google Sign-In**: Seamless login experience on both Web and Mobile (Android/iOS).
- **Secure Token Management**: Persistent sessions with automatic token refresh.

### 🎨 Premium "Glossy" UI
- **Glassmorphism**: Experience a futuristic interface with frosted-glass effects and backdrop blurs.
- **Dynamic Glows**: Responsive background gradients that shift based on your interactions.
- **Fluid Animations**: Scale-in/out transitions for modals and interactive elements.

## 🛠️ Tech Stack

- **Frontend**: 
    - [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/)
    - [Expo Router](https://docs.expo.dev/routing/introduction/) (File-based routing)
    - [TypeScript](https://www.typescriptlang.org/) for type safety
    - [Vanilla CSS/StyleSheet](https://reactnative.dev/docs/stylesheet) for custom glossy designs

- **Backend**:
    - [Django](https://www.djangoproject.com/) & [Django REST Framework](https://www.django-rest-framework.org/)
    - [dj-rest-auth](https://dj-rest-auth.readthedocs.io/) with [django-allauth](https://django-allauth.readthedocs.io/)
    - [PostgreSQL](https://www.postgresql.org/) (Recommended for production)

## 🏁 Getting Started

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- Expo Go app on your physical phone (for mobile testing)

### 1. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\\Scripts\\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npx expo start -c
```

## ⚙️ Configuration
Create a `.env` file in the `frontend` and `backend` directories using the provided examples. Ensure your **Google Client IDs** are correctly configured in both the Google Cloud Console and the `AuthContext.tsx` file.

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
