import os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django
django.setup()

from rest_framework.test import APIRequestFactory
from rest_framework_simplejwt.views import TokenObtainPairView

factory = APIRequestFactory()
request = factory.post('/api/auth/login/', {'employee_id': 'ADM001', 'password': 'admin123'}, format='json')
view = TokenObtainPairView.as_view()
response = view(request)

print(f'Status Code: {response.status_code}')
print(f'Response keys: {list(response.data.keys())}')
if 'access' in response.data:
    print(f'✓ Access token present (length: {len(str(response.data["access"]))})')
if 'detail' in response.data:
    print(f'Error: {response.data["detail"]}')
