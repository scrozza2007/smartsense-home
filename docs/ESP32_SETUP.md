# ESP32-C3 Setup Guide

Complete guide for setting up ESP32-C3 Super Mini with SmartSense Home.

---

## 📋 Hardware Requirements

- **ESP32-C3 Super Mini** (or compatible ESP32 board)
- USB-C cable (for programming and power)
- Optional sensors:
  - DHT22 (temperature & humidity)
  - BMP280 (temperature & pressure)
  - Any analog/digital sensors

---

## 🔌 ESP32-C3 Super Mini Pinout

```
                ESP32-C3 Super Mini
                ┌─────────────────┐
            5V  │  5V         GND │  GND
            3V3 │  3V3        RST │  Reset
           GPIO0│  0           1  │  GPIO1 (TX)
           GPIO1│  1 (TX)      2  │  GPIO2
           GPIO2│  2           3  │  GPIO3 (RX)
           GPIO3│  3 (RX)      4  │  GPIO4
           GPIO4│  4           5  │  GPIO5
           GPIO5│  5           6  │  GPIO6
           GPIO6│  6           7  │  GPIO7
           GPIO7│  7           8  │  GPIO8 (LED)
           GPIO8│  8 (LED)     9  │  GPIO9
           GPIO9│  9          10  │  GPIO10
                └─────────────────┘
```

**Built-in LED:** GPIO8

---

## 🛠 Software Setup

### Step 1: Install Arduino IDE

1. Download from: [https://www.arduino.cc/en/software](https://www.arduino.cc/en/software)
2. Install for your operating system
3. Launch Arduino IDE

### Step 2: Add ESP32 Board Support

1. Open **Arduino IDE**
2. Go to **File → Preferences**
3. In "Additional Board Manager URLs", add:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Click **OK**
5. Go to **Tools → Board → Boards Manager**
6. Search for "**esp32**"
7. Install "**esp32 by Espressif Systems**" (latest version)

### Step 3: Install Required Libraries

Go to **Sketch → Include Library → Manage Libraries**

**Required:**
- `ArduinoJson` by Benoit Blanchon (version 6.x or 7.x)

**Optional (for DHT sensors):**
- `DHT sensor library` by Adafruit
- `Adafruit Unified Sensor` by Adafruit

**Optional (for BMP280):**
- `Adafruit BMP280 Library`
- `Adafruit Unified Sensor`

---

## 📝 Configuration

### Step 1: Open Sketch

1. Open `esp32/smartsense_device/smartsense_device.ino`
2. Locate the configuration section at the top

### Step 2: Configure WiFi

```cpp
const char* WIFI_SSID = "YourWiFiName";
const char* WIFI_PASSWORD = "YourWiFiPassword";
```

**Important:**
- ESP32 only supports **2.4GHz WiFi** (not 5GHz)
- Ensure SSID and password are correct (case-sensitive)

### Step 3: Configure Server

```cpp
const char* API_BASE_URL = "http://192.168.1.100/smartsense-home/backend/api";
```

**Finding Your Server IP:**

**Windows:**
```cmd
ipconfig
```
Look for "IPv4 Address"

**Linux/Mac:**
```bash
ip addr show
# or
ifconfig
```
Look for "inet" address

**Important:**
- Use your computer's local IP (e.g., 192.168.1.100)
- Don't use `localhost` or `127.0.0.1` (ESP32 needs actual IP)
- Ensure ESP32 and server are on same network

### Step 4: Get Device Token

1. Open web dashboard: `http://localhost/smartsense-home/frontend/dashboard.html`
2. Login to your account
3. Click "**Add Device**"
4. Enter device name (e.g., "Living Room Sensor")
5. Click "**Add Device**"
6. **Copy the displayed token** (you'll need this!)

### Step 5: Configure Device Token

```cpp
const char* DEVICE_TOKEN = "paste_your_token_here";
```

Example:
```cpp
const char* DEVICE_TOKEN = "a1b2c3d4e5f6789012345678901234567890abcdefghij1234567890abcd";
```

---

## 🚀 Upload to ESP32

### Step 1: Select Board

1. Go to **Tools → Board → esp32**
2. Select: **ESP32C3 Dev Module**

**If "ESP32C3 Dev Module" is not listed:**
- Select "**ESP32S3 Dev Module**" or "**ESP32 Dev Module**"

### Step 2: Configure Board Settings

**Tools menu settings:**
```
Board: "ESP32C3 Dev Module"
Upload Speed: "921600"
CPU Frequency: "160MHz"
Flash Frequency: "80MHz"
Flash Mode: "QIO"
Flash Size: "4MB (32Mb)"
Partition Scheme: "Default 4MB with spiffs"
Core Debug Level: "None"
Erase All Flash Before Sketch Upload: "Disabled"
```

### Step 3: Select Port

1. Connect ESP32-C3 to computer via USB-C
2. Go to **Tools → Port**
3. Select your ESP32 port:
   - **Windows:** `COM3`, `COM4`, etc.
   - **Linux:** `/dev/ttyUSB0`, `/dev/ttyACM0`
   - **Mac:** `/dev/cu.usbserial-XXXX`

**Port not showing?**
- Install CH340 or CP2102 USB drivers
- Try different USB cable (some cables are power-only)
- Press BOOT button on ESP32 while connecting

### Step 4: Upload Sketch

1. Click **Upload** button (→) or press `Ctrl+U`
2. Wait for compilation and upload
3. You should see: "Hard resetting via RTS pin..."
4. Upload complete! ✅

### Step 5: Complete Captive Portal Setup

1. Complete the captive portal form with the WiFi credentials.
2. Wait until your PC or phone is connected to your WiFi network.
3. After the connection is active, restart the ESP32 module by unplugging it from power and plugging it back in.

---

## 🔍 Monitoring Serial Output

### Step 1: Open Serial Monitor

1. Click **Serial Monitor** icon (magnifying glass) or press `Ctrl+Shift+M`
2. Set baud rate to: **115200**
3. You should see output like:

```
=================================
SmartSense Home - ESP32-C3 Client
=================================

Connecting to WiFi: YourWiFiName
...........
WiFi connected!
IP address: 192.168.1.150
Signal strength: -45 dBm

Device initialized successfully!
Starting main loop...

--- Sending Sensor Data ---
Sending: {"readings":[{"sensor_type":"temperature","sensor_value":"22.5","unit":"°C"},...]}
HTTP Response code: 201
Response: {"success":true,"message":"Data received successfully"...}

--- Received Commands ---
Count: 1
Executing: LED = ON
✓ LED turned ON
```

---

## 🔧 Troubleshooting

### WiFi Connection Issues

**Problem:** ESP32 won't connect to WiFi
```
Connecting to WiFi: YourWiFiName
................................
WiFi connection failed!
```

**Solutions:**
1. Verify SSID and password (case-sensitive)
2. Ensure WiFi is 2.4GHz (ESP32 doesn't support 5GHz)
3. Check WiFi signal strength (move closer to router)
4. Restart router
5. Check for MAC address filtering

---

### HTTP Error Codes

**Error 401: Unauthorized**
```
Error sending data. Code: -1
```
- Invalid device token
- Token not configured
- Check token in dashboard

**Error -1: Connection Failed**
```
Error sending data. Code: -1
```
- Server IP incorrect
- Server not running
- Firewall blocking connection
- ESP32 and server on different networks

**Error 404: Not Found**
```
HTTP Response code: 404
```
- Incorrect API URL
- Backend files not in correct location
- Check `API_BASE_URL` path

---

### Upload Issues

**Problem:** "Failed to connect to ESP32"
- Press and hold **BOOT** button while clicking Upload
- Release BOOT when "Connecting..." appears
- Try different USB cable
- Install USB drivers (CH340 or CP2102)

**Problem:** "Port not found"
- Check USB connection
- Install drivers
- Try different USB port
- Restart Arduino IDE

**Problem:** "Compilation error"
- Install required libraries (ArduinoJson)
- Check board selection
- Update ESP32 board package

---

## 🔌 Adding DHT22 Sensor

### Wiring

```
DHT22          ESP32-C3
────────       ────────
VCC    ───────  3V3
GND    ───────  GND
DATA   ───────  GPIO4
```

**Note:** DHT22 data pin needs a 10kΩ pull-up resistor to 3V3 (or use DHT22 module with built-in resistor)

### Code Changes

1. Uncomment at top of sketch:
```cpp
#include <DHT.h>
#define DHT_TYPE DHT22
DHT dht(SENSOR_PIN, DHT_TYPE);
```

2. In `setup()`, uncomment:
```cpp
dht.begin();
```

3. Replace `readTemperature()` and `readHumidity()` functions with:
```cpp
float readTemperature() {
    float temp = dht.readTemperature();
    return isnan(temp) ? 0.0 : temp;
}

float readHumidity() {
    float hum = dht.readHumidity();
    return isnan(hum) ? 0.0 : hum;
}
```

---

## 💡 Testing LED Control

1. Open web dashboard
2. Select your device
3. Scroll to "Send Command"
4. Select: `LED`
5. Enter: `ON`
6. Click "Send"
7. Watch ESP32 built-in LED turn on!

**Available LED Commands:**
- `ON` - Turn LED on
- `OFF` - Turn LED off
- `TOGGLE` - Toggle LED state

---

## 🔄 Customizing Data Send Interval

Modify timing constants:

```cpp
const unsigned long DATA_SEND_INTERVAL = 30000;  // 30 seconds
const unsigned long COMMAND_CHECK_INTERVAL = 5000;  // 5 seconds
```

**Recommended values:**
- **Testing:** 5000ms (5 seconds)
- **Normal:** 30000ms (30 seconds)
- **Battery saving:** 300000ms (5 minutes)

---

## 📊 Adding Custom Sensors

### Example: Analog Sensor (Light Sensor)

```cpp
const int LIGHT_SENSOR_PIN = A0;

void setup() {
    pinMode(LIGHT_SENSOR_PIN, INPUT);
}

int readLightLevel() {
    int rawValue = analogRead(LIGHT_SENSOR_PIN);
    return map(rawValue, 0, 4095, 0, 100);  // Convert to percentage
}

// In sendSensorData(), add:
JsonObject light = readings.createNestedObject();
light["sensor_type"] = "light_level";
light["sensor_value"] = String(readLightLevel());
light["unit"] = "%";
```

---

## 🔒 Security Best Practices

1. **Never hardcode sensitive data in public repositories**
   - Use separate config file
   - Add to `.gitignore`

2. **Use HTTPS in production**
   - Get SSL certificate
   - Change `http://` to `https://`

3. **Rotate device tokens periodically**

4. **Monitor for unusual activity**
   - Check data patterns
   - Watch for connection failures

---

## 📈 Performance Tips

1. **Reduce data send frequency**
   - Longer intervals save power
   - Less server load

2. **Batch multiple readings**
   - Already implemented in code
   - More efficient than individual requests

3. **Use deep sleep for battery operation**
   ```cpp
   esp_deep_sleep_start();
   ```

4. **Monitor WiFi signal strength**
   ```cpp
   int rssi = WiFi.RSSI();
   Serial.print("Signal: ");
   Serial.print(rssi);
   Serial.println(" dBm");
   ```

---

## 🎯 Next Steps

1. ✅ Upload code to ESP32
2. ✅ Verify WiFi connection
3. ✅ Check data appears in dashboard
4. ✅ Test LED commands
5. 📝 Add more sensors
6. 🔄 Customize for your project
7. 🚀 Deploy to production

---

## 📞 Support

**Common Serial Monitor Messages:**

| Message | Meaning |
|---------|---------|
| `WiFi connected!` | ✅ Successfully connected to WiFi |
| `HTTP Response code: 201` | ✅ Data sent successfully |
| `Commands retrieved` | ✅ Checked for commands |
| `WiFi connection failed!` | ❌ Can't connect to WiFi |
| `Error sending data. Code: -1` | ❌ Can't reach server |
| `Invalid device token` | ❌ Token incorrect |

---

**Happy Making! 🚀**
