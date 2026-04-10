from django.contrib import admin




from .models import CameraCapture
@admin.register(CameraCapture)
class CameraCaptureAdmin(admin.ModelAdmin):
    list_display = ('id', 'image', 'device_type', 'flash_used', 'captured_at')
    list_filter = ('device_type', 'flash_used', 'captured_at')


# Register your models here.
