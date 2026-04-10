from django.shortcuts import render
from django.http import JsonResponse
from django.core.files.base import ContentFile
from .models import CameraCapture
import base64
from django.views.decorators.csrf import csrf_exempt

def camera_page(request):
    return render(request, "camera.html")

def delivery_tracking(request):
    # Mock order data for the hackathon demo
    context = {
        'order': {
            'vendor_lat': 23.8441,
            'vendor_lng': 86.1024,
            'customer_lat': 23.8103,
            'customer_lng': 86.4128,
        }
    }
    return render(request, 'delivery_tracking.html', context)

@csrf_exempt
def save_capture(request):
    print("🔥 save_capture called")

    if request.method != "POST":
        print("❌ Not a POST request")
        return JsonResponse({"error": "POST required"}, status=400)

    try:
        image_data = request.POST.get("image")
        lat = request.POST.get("latitude")
        lng = request.POST.get("longitude")
        captured_time = request.POST.get("captured_time")
        device_type = request.POST.get("device_type")
        flash_used = request.POST.get("flash_used") == "true"

        print(f"📍 Lat: {lat}, Lng: {lng}")
        print(f"⏰ Time: {captured_time}")
        print(f"📱 Device: {device_type}")
        print(f"⚡ Flash: {flash_used}")

        if not image_data:
            print("❌ No image data received")
            return JsonResponse({"error": "No image"}, status=400)

        print("🖼 Raw image data head:", image_data[:50])

        if ';base64,' not in image_data:
            print("❌ Invalid image format")
            return JsonResponse({"error": "Invalid image format"}, status=400)

        format, imgstr = image_data.split(';base64,')
        ext = format.split('/')[-1]

        print("📂 Extension:", ext)

        file = ContentFile(
            base64.b64decode(imgstr),
            name=f'capture.{ext}'
        )

        obj = CameraCapture.objects.create(
            image=file,
            latitude=lat or "",
            longitude=lng or "",
            device_type=device_type or "unknown",
            flash_used=flash_used
        )

        print("✅ Image saved with ID:", obj.id)

        return JsonResponse({
            "status": "saved",
            "id": obj.id,
            "url": obj.image.url
        })

    except Exception as e:
        print("🔥 ERROR in save_capture:", str(e))
        import traceback
        traceback.print_exc()
        return JsonResponse({"error": str(e)}, status=500)

