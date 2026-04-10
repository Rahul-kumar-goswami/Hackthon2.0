from django.db import models

# Create your models here.
from django.db import models

class CameraCapture(models.Model):
    image = models.ImageField(upload_to='captures/')
    address = models.TextField(blank=True, null=True)
    latitude = models.CharField(max_length=100, blank=True)
    longitude = models.CharField(max_length=100, blank=True)
    device_type = models.CharField(max_length=20, default="rear")
    flash_used = models.BooleanField(default=False)
    captured_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Capture {self.id}"
