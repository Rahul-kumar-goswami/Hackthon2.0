const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const previewThumb = document.getElementById("preview-thumb");
const previewContainer = document.getElementById("preview-container");
const cameraUI = document.getElementById("camera-ui");
const offScreen = document.getElementById("off-screen");
const statusText = document.getElementById("status");
const modal = document.getElementById("modal");
const modalImg = document.getElementById("modal-img");

let currentStream = null;
let useFront = false;
let flashEnabled = false;

// Location Data
let currentLat = null;
let currentLng = null;
let currentAddress = "Syncing GPS...";
let gpsWatchId = null;

// 📍 GPS Fetching Logic (Aggressive for Laptops)
function startGpsTracking() {
    if (!navigator.geolocation) {
        statusText.innerText = "❌ Geolocation not supported";
        return;
    }
    
    // Clear existing watch if any
    if (gpsWatchId) navigator.geolocation.clearWatch(gpsWatchId);

    statusText.innerHTML = "🛰️ <span style='color:#00d4ff;'>System: Requesting Device GPS...</span>";

    gpsWatchId = navigator.geolocation.watchPosition(
        async function(position) {
            currentLat = position.coords.latitude;
            currentLng = position.coords.longitude;
            
            console.log("🎯 GPS Found:", currentLat, currentLng);
            
            // Fetch address with proper headers
            const address = await getAddress(currentLat, currentLng);
            currentAddress = address;
            
            // Show first part of address in UI
            statusText.innerHTML = `🏠 <span style='color:#00ff00;'>Location Ready:</span> ${currentAddress.split(',').slice(0,2).join(',')}`;
        },
        function(error) {
            console.error("GPS Error:", error);
            if (error.code === 1) {
                statusText.innerHTML = "❌ <span style='color:red;'>Permission Denied</span>. Enable GPS in Windows Settings & Browser.";
            } else {
                statusText.innerHTML = "📍 <span style='color:orange;'>GPS Signal Searching...</span> (Ensure Wi-Fi is ON)";
            }
        },
        { 
            enableHighAccuracy: true, 
            timeout: 15000, 
            maximumAge: 0 
        }
    );
}

async function getAddress(lat, lng) {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
        const res = await fetch(url, {
            headers: {
                "Accept": "application/json",
                "User-Agent": "GeotagCameraPro/1.0"
            }
        });
        const data = await res.json();
        return data.display_name || "Unknown Street Address";
    } catch (e) { 
        console.error("Geocode Error:", e);
        return "Address Sync Failed"; 
    }
}

// 🎥 Camera Controls
async function startCamera() {
    // ⚠️ Laptop GPS Security Check
    if (window.location.hostname === "127.0.0.1") {
        statusText.innerHTML = "⚠️ <span style='color:orange;'>Browser blocks GPS on 127.0.0.1. Use <b>http://localhost:8050</b></span>";
    }

    try {
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
        }

        const constraints = {
            video: { 
                facingMode: useFront ? "user" : "environment", 
                width: { ideal: 1920 }, 
                height: { ideal: 1080 } 
            }
        };

        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = currentStream;
        
        offScreen.style.display = "none";
        cameraUI.style.display = "block";
        
        // Start GPS tracking immediately
        startGpsTracking();
    } catch (error) {
        statusText.innerText = "❌ Camera Access Denied";
    }
}

function stopCamera() {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
    }
    if (gpsWatchId) {
        navigator.geolocation.clearWatch(gpsWatchId);
        gpsWatchId = null;
    }
    video.srcObject = null;
    cameraUI.style.display = "none";
    offScreen.style.display = "block";
}

window.onload = startCamera;

function switchCamera() {
    useFront = !useFront;
    startCamera();
}

async function toggleFlash() {
    try {
        const track = currentStream.getVideoTracks()[0];
        const capabilities = track.getCapabilities();
        if (capabilities.torch) {
            flashEnabled = !flashEnabled;
            await track.applyConstraints({ advanced: [{ torch: flashEnabled }] });
            statusText.innerText = flashEnabled ? "⚡ Flash: ON" : "⚡ Flash: OFF";
        }
    } catch (err) { console.error(err); }
}

// 📸 Capture & Geotag
async function capturePhoto() {
    if (!video.videoWidth) return;
    statusText.innerText = "📸 Processing Geotag Stamp...";

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    const now = new Date().toLocaleString();
    const latStr = currentLat ? currentLat.toFixed(6) : "Searching...";
    const lngStr = currentLng ? currentLng.toFixed(6) : "Searching...";

    // --- STYLISH OVERLAY ---
    const boxW = 700;
    const boxH = 200;
    const margin = 40;
    const y = canvas.height - boxH - margin;

    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(margin, y, boxW, boxH);
    ctx.strokeStyle = "#00d4ff";
    ctx.lineWidth = 5;
    ctx.strokeRect(margin, y, boxW, boxH);

    ctx.fillStyle = "white";
    ctx.textBaseline = "top";
    ctx.font = "bold 28px Arial";
    ctx.fillText(`🕒 ${now}`, margin + 30, y + 25);

    ctx.fillStyle = "#00d4ff";
    ctx.font = "bold 26px Arial";
    
    const words = currentAddress.split(' ');
    let line = "📍 ";
    let lineY = y + 70;
    let count = 0;
    for (let n = 0; n < words.length; n++) {
        let test = line + words[n] + " ";
        if (test.length > 50 && n > 0) {
            ctx.fillText(line, margin + 30, lineY);
            line = words[n] + " ";
            lineY += 40;
            count++;
            if (count >= 2) break;
        } else { line = test; }
    }
    if (count < 2) ctx.fillText(line, margin + 30, lineY);

    ctx.fillStyle = "#aaaaaa";
    ctx.font = "22px Arial";
    ctx.fillText(`🌐 Lat: ${latStr} | Lng: ${lngStr}`, margin + 30, y + 155);

    const imgData = canvas.toDataURL("image/jpeg", 0.9);
    previewThumb.src = imgData;
    previewContainer.style.display = "block";

    const form = new FormData();
    form.append("image", imgData);
    form.append("address", currentAddress);
    form.append("latitude", latStr);
    form.append("longitude", lngStr);
    form.append("captured_time", now);
    form.append("device_type", useFront ? "front" : "rear");
    form.append("flash_used", flashEnabled);
    fetch("/save-capture/", { method: "POST", body: form });
}

function openFullPreview() { modalImg.src = previewThumb.src; modal.style.display = "flex"; }
function closeFullPreview() { modal.style.display = "none"; }
