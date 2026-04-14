/**
 * SmartSense Home - ESP32-C3 Super Mini Client
 * 
 * This sketch connects an ESP32-C3 to WiFi and communicates
 * with the SmartSense Home backend via HTTP REST API.
 * 
 * Features:
 * - WiFi connection
 * - Send sensor data (temperature, humidity, LED status)
 * - Receive and execute commands (LED control)
 * - Automatic reconnection
 * 
 * Hardware:
 * - ESP32-C3 Super Mini
 * - DHT22 sensor (optional) on pin GPIO4
 * - LED on built-in pin GPIO8
 * 
 * @version 1.0.0
 * @author SmartSense Team
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ============================================
// CONFIGURATION - MODIFY THESE VALUES
// ============================================

// WiFi credentials
const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// API configuration
const char* API_BASE_URL = "http://YOUR_SERVER_IP/smartsense-home/backend/api";
const char* DEVICE_TOKEN = "YOUR_DEVICE_TOKEN_HERE";

// Hardware pins
const int LED_PIN = 8;  // Built-in LED on ESP32-C3 Super Mini
const int SENSOR_PIN = 4;  // Optional: DHT22 or other sensor

// Timing configuration
const unsigned long DATA_SEND_INTERVAL = 30000;  // Send data every 30 seconds
const unsigned long COMMAND_CHECK_INTERVAL = 5000;  // Check commands every 5 seconds

// ============================================
// GLOBAL VARIABLES
// ============================================

unsigned long lastDataSendTime = 0;
unsigned long lastCommandCheckTime = 0;
bool ledState = false;
int failedConnectionAttempts = 0;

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
    
    connectToWiFi();
    
    Serial.println("\nDevice initialized successfully!");
    Serial.println("Starting main loop...\n");
}

// ============================================
// MAIN LOOP
// ============================================

void loop() {
    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("WiFi disconnected! Reconnecting...");
        connectToWiFi();
        return;
    }
    
    unsigned long currentMillis = millis();
    
    if (currentMillis - lastDataSendTime >= DATA_SEND_INTERVAL) {
        sendSensorData();
        lastDataSendTime = currentMillis;
    }
    
    if (currentMillis - lastCommandCheckTime >= COMMAND_CHECK_INTERVAL) {
        checkForCommands();
        lastCommandCheckTime = currentMillis;
    }
    
    delay(100);
}

// ============================================
// WiFi CONNECTION
// ============================================

void connectToWiFi() {
    Serial.print("Connecting to WiFi: ");
    Serial.println(WIFI_SSID);
    
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 30) {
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
    } else {
        Serial.println("\nWiFi connection failed!");
        failedConnectionAttempts++;
        if (failedConnectionAttempts >= 3) {
            Serial.println("Too many failed attempts. Restarting...");
            ESP.restart();
        }
    }
}

// ============================================
// SEND SENSOR DATA
// ============================================

void sendSensorData() {
    if (WiFi.status() != WL_CONNECTED) return;
    
    Serial.println("--- Sending Sensor Data ---");
    
    float temperature = readTemperature();
    float humidity = readHumidity();
    String ledStatus = ledState ? "ON" : "OFF";
    
    HTTPClient http;
    String url = String(API_BASE_URL) + "/device/send_data.php";
    
    http.begin(url);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("Device-Token", DEVICE_TOKEN);
    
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
    
    JsonObject led = readings.createNestedObject();
    led["sensor_type"] = "led_status";
    led["sensor_value"] = ledStatus;
    led["unit"] = "";
    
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

// ============================================
// CHECK FOR COMMANDS
// ============================================

void checkForCommands() {
    if (WiFi.status() != WL_CONNECTED) return;
    
    HTTPClient http;
    String url = String(API_BASE_URL) + "/device/get_commands.php";
    
    http.begin(url);
    http.addHeader("Device-Token", DEVICE_TOKEN);
    
    int httpResponseCode = http.GET();
    
    if (httpResponseCode == 200) {
        String response = http.getString();
        
        StaticJsonDocument<1024> doc;
        DeserializationError error = deserializeJson(doc, response);
        
        if (!error) {
            bool success = doc["success"];
            
            if (success) {
                JsonArray commands = doc["data"]["commands"];
                int count = doc["data"]["count"];
                
                if (count > 0) {
                    Serial.println("--- Received Commands ---");
                    Serial.print("Count: ");
                    Serial.println(count);
                    
                    for (JsonObject command : commands) {
                        int commandId = command["id"];
                        String commandType = command["command_type"].as<String>();
                        String commandValue = command["command_value"].as<String>();
                        
                        Serial.print("Executing: ");
                        Serial.print(commandType);
                        Serial.print(" = ");
                        Serial.println(commandValue);
                        
                        executeCommand(commandType, commandValue);
                        updateCommandStatus(commandId, "executed", "");
                    }
                    
                    Serial.println();
                }
            }
        }
    } else if (httpResponseCode != 401) {
        Serial.print("Error checking commands. Code: ");
        Serial.println(httpResponseCode);
    }
    
    http.end();
}

// ============================================
// EXECUTE COMMAND
// ============================================

void executeCommand(String type, String value) {
    if (type == "LED") {
        if (value == "ON") {
            digitalWrite(LED_PIN, HIGH);
            ledState = true;
            Serial.println("✓ LED turned ON");
        } else if (value == "OFF") {
            digitalWrite(LED_PIN, LOW);
            ledState = false;
            Serial.println("✓ LED turned OFF");
        } else if (value == "TOGGLE") {
            ledState = !ledState;
            digitalWrite(LED_PIN, ledState ? HIGH : LOW);
            Serial.println(ledState ? "✓ LED toggled ON" : "✓ LED toggled OFF");
        }
    } else if (type == "RESET") {
        Serial.println("✓ Resetting device...");
        delay(1000);
        ESP.restart();
    } else {
        Serial.println("✗ Unknown command type: " + type);
    }
}

// ============================================
// UPDATE COMMAND STATUS
// ============================================

void updateCommandStatus(int commandId, String status, String errorMsg) {
    HTTPClient http;
    String url = String(API_BASE_URL) + "/device/update_command.php";
    
    http.begin(url);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("Device-Token", DEVICE_TOKEN);
    
    StaticJsonDocument<256> doc;
    doc["command_id"] = commandId;
    doc["status"] = status;
    if (errorMsg.length() > 0) {
        doc["error_message"] = errorMsg;
    }
    
    String jsonData;
    serializeJson(doc, jsonData);
    
    http.POST(jsonData);
    http.end();
}

// ============================================
// SENSOR READING FUNCTIONS
// ============================================

float readTemperature() {
    // Simulated temperature reading
    // Replace with actual sensor code (e.g., DHT22)
    return 20.0 + (random(0, 100) / 10.0);
}

float readHumidity() {
    // Simulated humidity reading
    // Replace with actual sensor code (e.g., DHT22)
    return 50.0 + (random(0, 200) / 10.0);
}

// ============================================
// EXAMPLE: DHT22 SENSOR INTEGRATION
// ============================================
/*
#include <DHT.h>
#define DHT_TYPE DHT22
DHT dht(SENSOR_PIN, DHT_TYPE);

// In setup():
dht.begin();

float readTemperature() {
    float temp = dht.readTemperature();
    return isnan(temp) ? 0.0 : temp;
}

float readHumidity() {
    float hum = dht.readHumidity();
    return isnan(hum) ? 0.0 : hum;
}
*/
