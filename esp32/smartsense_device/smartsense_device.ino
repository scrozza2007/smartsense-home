/**
 * SmartSense Home - ESP32-C3 Super Mini Client
 * 
 * Features:
 * - Captive Portal for WiFi & Token configuration
 * - Automatic Network Scan
 * - WiFi connection
 * - Send sensor data (temperature, humidity, LED status)
 * 
 * Hardware:
 * - ESP32-C3 Super Mini
 * - DHT22 sensor on pin GPIO10
 * - LED on built-in pin GPIO8
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <Preferences.h>
#include <DHT.h>

// ============================================
// CONFIGURATION
// ============================================

const int LED_PIN = 8;
const int SENSOR_PIN = 10;
#define DHT_TYPE DHT11
DHT dht(SENSOR_PIN, DHT_TYPE);

const unsigned long DATA_SEND_INTERVAL = 30000;  // Send data every 30 seconds

// ============================================
// GLOBAL VARIABLES
// ============================================

unsigned long lastDataSendTime = 0;
int failedConnectionAttempts = 0;

String wifi_ssid = "";
String wifi_password = "";
String device_token = "";
String server_ip = "";
bool configMode = false;

String getApiBaseUrl() {
    return "http://" + server_ip + "/smartsense-home/backend/api";
}

WebServer server(80);
DNSServer dnsServer;
Preferences preferences;

const byte DNS_PORT = 53;
const char* AP_NAME = "SmartSense-Setup";

// ============================================
// FUNCTION DECLARATIONS
// ============================================

void scanForServer();
void startCaptivePortal();
bool connectToWiFi();
void sendSensorData();

// ============================================
// CAPTIVE PORTAL HTML (RENEWED)
// ============================================
const char* htmlPage = R"=====(
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>SmartSense Setup</title>
    <style>
        :root {
            --bg-color: #0f172a;
            --glass-bg: rgba(30, 41, 59, 0.7);
            --glass-border: rgba(255, 255, 255, 0.1);
            --primary: #3b82f6;
            --primary-hover: #2563eb;
            --danger: #ef4444;
            --danger-hover: #dc2626;
            --text-main: #f8fafc;
            --text-muted: #94a3b8;
        }
        body {
            font-family: 'Inter', -apple-system, sans-serif;
            margin: 0;
            padding: 0;
            background: var(--bg-color);
            background-image: radial-gradient(circle at top right, #1e1b4b 0%, transparent 40%),
                              radial-gradient(circle at bottom left, #0f172a 0%, transparent 40%);
            color: var(--text-main);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .container {
            width: 100%;
            max-width: 400px;
            padding: 40px 30px;
            margin: 20px;
            background: var(--glass-bg);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid var(--glass-border);
            border-radius: 20px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        h2 {
            margin: 0 0 10px 0;
            font-size: 28px;
            font-weight: 700;
            background: linear-gradient(135deg, #60a5fa, #a78bfa);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        p { margin: 0; color: var(--text-muted); font-size: 14px; }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 8px; font-size: 13px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; }
        input { 
            width: 100%; padding: 14px 16px; 
            background: rgba(15, 23, 42, 0.6); 
            border: 1px solid var(--glass-border); 
            border-radius: 10px; 
            color: var(--text-main); 
            font-size: 15px; 
            box-sizing: border-box; 
            transition: all 0.3s ease;
        }
        input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.3); }
        button { 
            width: 100%; padding: 16px; 
            background: linear-gradient(135deg, #3b82f6, #6366f1); 
            color: white; 
            border: none; 
            border-radius: 10px; 
            font-size: 16px; font-weight: 600; 
            cursor: pointer; 
            transition: transform 0.2s, box-shadow 0.2s;
            margin-top: 10px;
        }
        button:hover { transform: translateY(-2px); box-shadow: 0 10px 20px -10px rgba(99, 102, 241, 0.6); }
        button:active { transform: translateY(0); }
        .danger-zone { margin-top: 24px; padding-top: 22px; border-top: 1px solid var(--glass-border); }
        .danger-zone p { margin-bottom: 12px; line-height: 1.45; }
        .danger-button { background: linear-gradient(135deg, var(--danger), #f97316); }
        .danger-button:hover { box-shadow: 0 10px 20px -10px rgba(239, 68, 68, 0.65); }
        .footer { margin-top: 25px; text-align: center; font-size: 12px; color: var(--text-muted); opacity: 0.7; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>SmartSense</h2>
            <p>Device Configuration</p>
        </div>
        <form action="/save" method="POST">
            <div class="form-group">
                <label for="ssid">WiFi Network</label>
                <input type="text" id="ssid" name="ssid" required placeholder="Enter WiFi SSID">
            </div>
            <div class="form-group">
                <label for="password">WiFi Password</label>
                <input type="password" id="password" name="password" placeholder="Enter WiFi Password">
            </div>
            <div class="form-group">
                <label for="token">Device Token</label>
                <input type="text" id="token" name="token" required placeholder="Paste Device Token">
            </div>
            <button type="submit">Connect Device</button>
        </form>
        <div class="danger-zone">
            <p>Delete saved WiFi, token and server settings from this ESP32.</p>
            <form action="/clear" method="POST" onsubmit="return confirm('Delete all saved SmartSense credentials from this ESP32?');">
                <button class="danger-button" type="submit">Clear Saved Credentials</button>
            </form>
        </div>
        <div class="footer">Powered by SmartSense Home</div>
    </div>
</body>
</html>
)=====";

// ============================================
// NETWORK SCAN FOR SERVER
// ============================================

void scanForServer() {
    Serial.println("\n--- Starting Network Scan for SmartSense Server ---");
    Serial.println("Scanning local network for the backend API. This might take ~1 minute...");
    
    IPAddress localIP = WiFi.localIP();
    
    for (int i = 1; i < 255; i++) {
        IPAddress targetIP = localIP;
        targetIP[3] = i;
        
        if (targetIP == localIP) continue;
        
        Serial.print("Checking ");
        Serial.print(targetIP.toString());
        Serial.print("... ");
        
        WiFiClient client;
        if (client.connect(targetIP, 80, 800)) {
            client.stop();
            Serial.print("Port 80 open! Verifying... ");
            
            HTTPClient http;
            // Ping send_data.php which will return 405 (Method Not Allowed) or 401 if we use GET
            String targetUrl = "http://" + targetIP.toString() + "smartsense-home/backend/api/device/send_data.php";
            http.begin(targetUrl);
            http.setTimeout(1000);
            http.addHeader("Device-Token", device_token.c_str());
            
            int httpCode = http.GET();
            http.end();
            
            // 405 means Method Not Allowed (since send_data expects POST), 401 means Unauthorized
            if (httpCode == 200 || httpCode == 401 || httpCode == 405) {
                Serial.println("FOUND!");
                server_ip = targetIP.toString();
                preferences.putString("server_ip", server_ip);
                Serial.println("Server IP saved: " + server_ip);
                return;
            } else {
                Serial.println("Not our API.");
            }
        } else {
            Serial.println("Timeout");
        }
    }
    
    Serial.println("Scan complete. Server not found.");
}

// ============================================
// SETUP
// ============================================

void setup() {
    Serial.begin(115200);
    delay(1000);
    
    Serial.println("\n\n=================================");
    Serial.println("SmartSense Home - ESP32-C3 Client");
    Serial.println("=================================\n");
    
    pinMode(LED_PIN, OUTPUT);
    digitalWrite(LED_PIN, LOW);
    
    dht.begin();
    
    // Load saved credentials
    preferences.begin("smartsense", false);
    wifi_ssid = preferences.getString("ssid", "");
    wifi_password = preferences.getString("password", "");
    device_token = preferences.getString("token", "");
    server_ip = preferences.getString("server_ip", "");
    
    if (wifi_ssid == "" || device_token == "") {
        Serial.println("Missing configuration. Starting Captive Portal...");
        startCaptivePortal();
    } else {
        if (!connectToWiFi()) {
            Serial.println("Failed to connect to WiFi. Starting Captive Portal...");
            startCaptivePortal();
        } else {
            if (server_ip == "") {
                scanForServer();
            }
            Serial.println("\nDevice initialized successfully!");
            Serial.println("Starting main loop...\n");
        }
    }
}

// ============================================
// MAIN LOOP
// ============================================

void loop() {
    if (configMode) {
        dnsServer.processNextRequest();
        server.handleClient();
        return;
    }

    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("WiFi disconnected! Reconnecting...");
        if (!connectToWiFi()) {
            return;
        }
    }
    
    unsigned long currentMillis = millis();
    
    if (server_ip == "") {
        static unsigned long lastScan = 0;
        if (currentMillis - lastScan > 60000) { // Retry scan every 60s
            scanForServer();
            lastScan = millis();
        }
        return; // Skip data send if no server IP
    }
    
    if (currentMillis - lastDataSendTime >= DATA_SEND_INTERVAL) {
        sendSensorData();
        lastDataSendTime = currentMillis;
    }
    
    delay(100);
}

// ============================================
// CAPTIVE PORTAL LOGIC
// ============================================

void startCaptivePortal() {
    configMode = true;
    WiFi.mode(WIFI_AP);
    WiFi.softAP(AP_NAME);
    
    Serial.print("Access Point started: ");
    Serial.println(AP_NAME);
    Serial.print("IP Address: ");
    Serial.println(WiFi.softAPIP());
    
    dnsServer.start(DNS_PORT, "*", WiFi.softAPIP());
    
    server.on("/", HTTP_GET, []() {
        server.send(200, "text/html", htmlPage);
    });
    
    server.on("/save", HTTP_POST, []() {
        String new_ssid = server.arg("ssid");
        String new_password = server.arg("password");
        String new_token = server.arg("token");
        
        preferences.putString("ssid", new_ssid);
        preferences.putString("password", new_password);
        preferences.putString("token", new_token);
        
        // Reset server IP so it re-scans on the new network
        preferences.putString("server_ip", "");
        server_ip = "";
        
        String responseHtml = "<html><head><meta name='viewport' content='width=device-width, initial-scale=1'><style>body{background:#0f172a;color:#f8fafc;font-family:sans-serif;text-align:center;padding:50px;}h2{color:#3b82f6;}</style></head><body><h2>Settings Saved!</h2><p>Device is restarting and will try to connect to <b>" + new_ssid + "</b>.</p></body></html>";
        server.send(200, "text/html", responseHtml);
        
        delay(2000);
        ESP.restart();
    });

    server.on("/clear", HTTP_POST, []() {
        preferences.clear();

        wifi_ssid = "";
        wifi_password = "";
        device_token = "";
        server_ip = "";

        String responseHtml = "<html><head><meta name='viewport' content='width=device-width, initial-scale=1'><style>body{background:#0f172a;color:#f8fafc;font-family:sans-serif;text-align:center;padding:50px;}h2{color:#ef4444;}</style></head><body><h2>Credentials Deleted</h2><p>Saved WiFi, token and server settings were removed. Device is restarting in setup mode.</p></body></html>";
        server.send(200, "text/html", responseHtml);

        delay(2000);
        ESP.restart();
    });
    
    server.onNotFound([]() {
        server.sendHeader("Location", "/", true);
        server.send(302, "text/plain", "");
    });
    
    server.begin();
    Serial.println("HTTP server started.");
}

// ============================================
// WiFi CONNECTION
// ============================================

bool connectToWiFi() {
    Serial.print("Connecting to WiFi: ");
    Serial.println(wifi_ssid);
    
    WiFi.mode(WIFI_STA);
    WiFi.begin(wifi_ssid.c_str(), wifi_password.c_str());
    
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
        delay(500);
        Serial.print(".");
        attempts++;
    }
    
    if (WiFi.status() == WL_CONNECTED) {
        Serial.println("\nWiFi connected!");
        Serial.print("IP address: ");
        Serial.println(WiFi.localIP());
        Serial.print("Signal strength: ");
        Serial.print(WiFi.RSSI());
        Serial.println(" dBm\n");
        failedConnectionAttempts = 0;
        return true;
    } else {
        Serial.println("\nWiFi connection failed!");
        failedConnectionAttempts++;
        if (failedConnectionAttempts >= 3) {
            Serial.println("Too many failed attempts. Falling back to Captive Portal...");
            startCaptivePortal();
        }
        return false;
    }
}

// ============================================
// SEND SENSOR DATA
// ============================================

void sendSensorData() {
    if (WiFi.status() != WL_CONNECTED) return;
    
    Serial.println("--- Sending Sensor Data ---");
    
    float temperature = dht.readTemperature();
    float humidity = dht.readHumidity();
    
    if (isnan(temperature) || isnan(humidity)) {
        Serial.println("Failed to read from DHT sensor!");
        return;
    }
    
    HTTPClient http;
    String url = getApiBaseUrl() + "/device/send_data.php";
    
    http.begin(url);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("Device-Token", device_token.c_str());
    
    StaticJsonDocument<512> doc;
    JsonArray readings = doc.createNestedArray("readings");
    
    JsonObject temp = readings.createNestedObject();
    temp["sensor_type"] = "temperature";
    temp["sensor_value"] = String(temperature, 1);
    temp["unit"] = "°C";
    
    JsonObject hum = readings.createNestedObject();
    hum["sensor_type"] = "humidity";
    hum["sensor_value"] = String(humidity, 0);
    hum["unit"] = "%";
    
    String jsonData;
    serializeJson(doc, jsonData);
    
    Serial.println("Sending: " + jsonData);
    
    int httpResponseCode = http.POST(jsonData);
    
    if (httpResponseCode > 0) {
        String response = http.getString();
        Serial.print("HTTP Response code: ");
        Serial.println(httpResponseCode);
        Serial.println("Response: " + response);
    } else {
        Serial.print("Error sending data. Code: ");
        Serial.println(httpResponseCode);
    }
    
    http.end();
    Serial.println();
}
