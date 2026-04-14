# SmartSense Home - API Documentation

Complete REST API reference for SmartSense Home platform.

---

## Base URL

```
http://localhost/smartsense-home/backend/api
```

For production, replace with your domain:
```
https://yourdomain.com/api
```

---

## Authentication

SmartSense Home uses two authentication methods:

### 1. Session-Based (Web Dashboard)
- Used for user endpoints
- Session cookie managed automatically
- Login required before accessing protected endpoints

### 2. Device Token (ESP32)
- Used for device endpoints
- Token passed in `Device-Token` header
- Generated when creating a device

---

## Response Format

All endpoints return JSON:

**Success Response:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { }
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Error description"
}
```

---

## User Authentication Endpoints

### Register User

Create a new user account.

**Endpoint:** `POST /auth/register.php`

**Request Body:**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "secure123"
}
```

**Validation:**
- Username: 3-50 characters, alphanumeric + underscore
- Email: valid email format
- Password: minimum 6 characters

**Response (201):**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user_id": 1,
    "username": "johndoe",
    "email": "john@example.com"
  }
}
```

**Errors:**
- `400`: Invalid input or validation failed
- `409`: Username or email already exists
- `500`: Server error

---

### Login

Authenticate user and create session.

**Endpoint:** `POST /auth/login.php`

**Request Body:**
```json
{
  "username": "johndoe",
  "password": "secure123"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user_id": 1,
    "username": "johndoe",
    "email": "john@example.com"
  }
}
```

**Errors:**
- `401`: Invalid credentials
- `403`: Account disabled
- `500`: Server error

---

### Logout

End user session.

**Endpoint:** `POST /auth/logout.php`

**Authentication:** Required (session)

**Response (200):**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

## Device Management Endpoints

### List Devices

Get all devices belonging to authenticated user.

**Endpoint:** `GET /devices/list.php`

**Authentication:** Required (session)

**Response (200):**
```json
{
  "success": true,
  "message": "Devices retrieved successfully",
  "data": [
    {
      "id": 1,
      "device_name": "Living Room Sensor",
      "device_type": "ESP32-C3",
      "description": "Temperature and LED control",
      "is_online": true,
      "last_seen": "2026-04-14 15:30:45",
      "created_at": "2026-04-10 10:00:00",
      "data_count": 1250,
      "last_data_time": "2026-04-14 15:30:45"
    }
  ]
}
```

---

### Create Device

Register a new IoT device.

**Endpoint:** `POST /devices/create.php`

**Authentication:** Required (session)

**Request Body:**
```json
{
  "device_name": "Living Room Sensor",
  "device_type": "ESP32-C3",
  "description": "Temperature and humidity sensor"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Device created successfully",
  "data": {
    "device_id": 1,
    "device_name": "Living Room Sensor",
    "device_token": "a1b2c3d4e5f6...",
    "device_type": "ESP32-C3",
    "description": "Temperature and humidity sensor"
  }
}
```

**Important:** Save the `device_token` - it's needed for ESP32 configuration!

**Errors:**
- `400`: Missing or invalid device_name
- `500`: Server error

---

### Get Device Data

Retrieve sensor data from a specific device.

**Endpoint:** `GET /devices/data.php`

**Authentication:** Required (session)

**Query Parameters:**
- `device_id` (required): Device ID
- `limit` (optional): Number of records (default: 50, max: 1000)

**Example:**
```
GET /devices/data.php?device_id=1&limit=100
```

**Response (200):**
```json
{
  "success": true,
  "message": "Data retrieved successfully",
  "data": {
    "device": {
      "device_name": "Living Room Sensor",
      "device_type": "ESP32-C3",
      "is_online": true,
      "last_seen": "2026-04-14 15:30:45"
    },
    "data": [
      {
        "id": 1234,
        "sensor_type": "temperature",
        "sensor_value": "22.5",
        "unit": "°C",
        "timestamp": "2026-04-14 15:30:45"
      },
      {
        "id": 1235,
        "sensor_type": "humidity",
        "sensor_value": "65",
        "unit": "%",
        "timestamp": "2026-04-14 15:30:45"
      }
    ],
    "count": 100
  }
}
```

**Errors:**
- `400`: Invalid device_id
- `403`: Access denied (device not owned by user)
- `500`: Server error

---

### Send Command

Send a command to a device.

**Endpoint:** `POST /devices/command.php`

**Authentication:** Required (session)

**Request Body:**
```json
{
  "device_id": 1,
  "command_type": "LED",
  "command_value": "ON"
}
```

**Common Commands:**
- `LED`: `ON`, `OFF`, `TOGGLE`
- `RELAY`: `ON`, `OFF`
- `RESET`: (no value needed)

**Response (201):**
```json
{
  "success": true,
  "message": "Command sent successfully",
  "data": {
    "command_id": 42,
    "device_id": 1,
    "command_type": "LED",
    "command_value": "ON",
    "status": "pending"
  }
}
```

**Errors:**
- `400`: Missing required fields or invalid device_id
- `403`: Access denied
- `500`: Server error

---

## ESP32 Device Endpoints

### Send Data

ESP32 sends sensor data to server.

**Endpoint:** `POST /device/send_data.php`

**Authentication:** Device Token (header)

**Request Headers:**
```
Content-Type: application/json
Device-Token: YOUR_DEVICE_TOKEN_HERE
```

**Request Body (Single Reading):**
```json
{
  "sensor_type": "temperature",
  "sensor_value": "22.5",
  "unit": "°C"
}
```

**Request Body (Multiple Readings):**
```json
{
  "readings": [
    {
      "sensor_type": "temperature",
      "sensor_value": "22.5",
      "unit": "°C"
    },
    {
      "sensor_type": "humidity",
      "sensor_value": "65",
      "unit": "%"
    },
    {
      "sensor_type": "led_status",
      "sensor_value": "ON",
      "unit": ""
    }
  ]
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Data received successfully",
  "data": {
    "device_id": 1,
    "readings_saved": 3
  }
}
```

**Errors:**
- `400`: Invalid JSON or missing data
- `401`: Invalid or missing device token
- `500`: Server error

---

### Get Commands

ESP32 polls for pending commands.

**Endpoint:** `GET /device/get_commands.php`

**Authentication:** Device Token (header)

**Request Headers:**
```
Device-Token: YOUR_DEVICE_TOKEN_HERE
```

**Response (200):**
```json
{
  "success": true,
  "message": "Commands retrieved",
  "data": {
    "device_id": 1,
    "commands": [
      {
        "id": 42,
        "command_type": "LED",
        "command_value": "ON",
        "created_at": "2026-04-14 15:35:00"
      }
    ],
    "count": 1
  }
}
```

**Response (No Commands):**
```json
{
  "success": true,
  "message": "Commands retrieved",
  "data": {
    "device_id": 1,
    "commands": [],
    "count": 0
  }
}
```

**Errors:**
- `401`: Invalid or missing device token
- `500`: Server error

---

### Update Command Status

ESP32 reports command execution status.

**Endpoint:** `POST /device/update_command.php`

**Authentication:** Device Token (header)

**Request Headers:**
```
Content-Type: application/json
Device-Token: YOUR_DEVICE_TOKEN_HERE
```

**Request Body:**
```json
{
  "command_id": 42,
  "status": "executed"
}
```

**Status Values:**
- `sent`: Command received by device
- `executed`: Command executed successfully
- `failed`: Command execution failed

**Request Body (Failed):**
```json
{
  "command_id": 42,
  "status": "failed",
  "error_message": "LED pin not configured"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Command status updated",
  "data": {
    "command_id": 42,
    "status": "executed"
  }
}
```

**Errors:**
- `400`: Invalid status or missing fields
- `401`: Invalid device token
- `404`: Command not found
- `500`: Server error

---

## HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Request successful |
| 201 | Created | Resource created successfully |
| 400 | Bad Request | Invalid input or validation error |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Valid auth but insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 405 | Method Not Allowed | Wrong HTTP method |
| 409 | Conflict | Resource already exists |
| 500 | Internal Server Error | Server error |

---

## Rate Limiting

Currently no rate limiting is implemented. For production, consider:
- 100 requests per minute per IP (web endpoints)
- 1 request per second per device (data submission)
- 1 request per 5 seconds per device (command polling)

---

## Example cURL Commands

### Register and Login Flow
```bash
# Register
curl -X POST http://localhost/smartsense-home/backend/api/auth/register.php \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"test123"}'

# Login (save session)
curl -X POST http://localhost/smartsense-home/backend/api/auth/login.php \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"test123"}' \
  -c cookies.txt

# List devices
curl -X GET http://localhost/smartsense-home/backend/api/devices/list.php \
  -b cookies.txt

# Create device
curl -X POST http://localhost/smartsense-home/backend/api/devices/create.php \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"device_name":"Test Device","device_type":"ESP32-C3"}'
```

### Device Communication
```bash
# Send data
curl -X POST http://localhost/smartsense-home/backend/api/device/send_data.php \
  -H "Content-Type: application/json" \
  -H "Device-Token: YOUR_TOKEN" \
  -d '{"readings":[{"sensor_type":"temp","sensor_value":"23.5","unit":"°C"}]}'

# Get commands
curl -X GET http://localhost/smartsense-home/backend/api/device/get_commands.php \
  -H "Device-Token: YOUR_TOKEN"

# Update command status
curl -X POST http://localhost/smartsense-home/backend/api/device/update_command.php \
  -H "Content-Type: application/json" \
  -H "Device-Token: YOUR_TOKEN" \
  -d '{"command_id":1,"status":"executed"}'
```

---

## Best Practices

1. **Always use HTTPS in production**
2. **Store device tokens securely**
3. **Validate all input on client-side before sending**
4. **Handle errors gracefully**
5. **Implement exponential backoff for failed requests**
6. **Cache device list to reduce API calls**
7. **Use batch operations when possible (multiple readings)**

---

## Changelog

### Version 1.0.0 (2026-04-14)
- Initial API release
- User authentication endpoints
- Device management endpoints
- ESP32 communication endpoints
