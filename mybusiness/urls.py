
from django.contrib import admin
from django.urls import path, include
from myapp.views import profit_report
from rest_framework.authtoken.views import obtain_auth_token


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('myapp.urls')),
    path('api/reports/profit/', profit_report, name='profit-report'),
    path('api/login/', obtain_auth_token, name='api-login'),
]
