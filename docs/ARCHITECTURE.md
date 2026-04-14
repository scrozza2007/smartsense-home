# 🏗️ SmartSense Home - Technical Architecture

Complete technical documentation of the system architecture.

---

## 📐 System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        USER LAYER                            │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │ Web Browser  │    │ Mobile App   │    │  ESP32 IoT   │  │
│  │  (Desktop)   │    │  (Future)    │    │   Device     │  │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘  │
└─────────┼──────────────────┼──────────────────┼────────────┘
          │                  │                  │
          │ HTTP/HTTPS       │                  │ HTTP
          │                  │                  │
┌─────────▼──────────────────▼──────────────────▼────────────┐
│                    APPLICATION LAYER                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │           Apache Web Server (XAMPP)                   │  │
│  │  ┌────────────────┐         ┌────────────────┐      │  │
│  │  │   Frontend     │         │   Backend      │      │  │
│  │  │ (HTML/CSS/JS)  │◄───────►│  (PHP 8+ API)  │      │  │
│  │  └────────────────┘         └────────┬───────┘      │  │
│  └──────────────────────────────────────┼──────────────┘  │
└─────────────────────────────────────────┼─────────────────┘
                                          │
                                          │ PDO
                                          │
┌─────────────────────────────────────────▼─────────────────┐
│                      DATA LAYER                            │
│  ┌──────────────────────────────────────────────────────┐ │
│  │           MySQL Database (InnoDB Engine)             │ │
│  │  ┌──────┐  ┌────────┐  ┌─────────────┐  ┌────────┐ │ │
│  │  │Users │  │Devices │  │Sensor Data  │  │Commands│ │ │
│  │  └──────┘  └────────┘  └─────────────┘  └────────┘ │ │
│  └──────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow Architecture

### User → Device Command Flow

```
[User Dashboard]
    │
    │ 1. Click "Send Command"
    │    (LED = ON)
    ▼
[JavaScript/AJAX]
    │
    │ 2. POST /api/devices/command.php
    │    {device_id, command_type, command_value}
    ▼
[PHP Backend API]
    │
    │ 3. Validate session
    │ 4. Verify device ownership
    │ 5. Insert into commands table
    │    (status = 'pending')
    ▼
[MySQL Database]
    │
    │ 6. Command stored
    ▼
[ESP32 Device]
    │
    │ 7. Polls every 5s:
    │    GET /api/device/get_commands.php
    │    (Device-Token header)
    ▼
[PHP Backend API]
    │
    │ 8. Validate device token
    │ 9. Fetch pending commands
    │    WHERE status='pending'
    ▼
[ESP32 Device]
    │
    │ 10. Receives command JSON
    │ 11. Executes (digitalWrite LED)
    │ 12. POST /api/device/update_command.php
    │     {command_id, status:'executed'}
    ▼
[MySQL Database]
    │
    │ 13. Update command status
    ▼
✅ [Command Complete]
```

### Device → Dashboard Data Flow

```
[ESP32 Device]
    │
    │ 1. Read sensors
    │    (temperature, humidity, LED status)
    ▼
[Arduino Code]
    │
    │ 2. Build JSON payload
    │    {"readings": [{...}, {...}]}
    ▼
[HTTP Client]
    │
    │ 3. POST /api/device/send_data.php
    │    Header: Device-Token
    │    Body: JSON readings
    ▼
[PHP Backend API]
    │
    │ 4. Validate device token
    │ 5. Parse JSON
    │ 6. Validate readings
    ▼
[MySQL Database]
    │
    │ 7. INSERT INTO sensor_data
    │    (device_id, sensor_type, sensor_value, unit, timestamp)
    │ 8. UPDATE devices SET last_seen = NOW()
    ▼
[Dashboard Auto-Refresh]
    │
    │ 9. Every 10s:
    │    GET /api/devices/data.php?device_id=X
    ▼
[PHP Backend API]
    │
    │ 10. Validate session
    │ 11. Verify ownership
    │ 12. SELECT latest data
    ▼
[JavaScript/Dashboard]
    │
    │ 13. Update UI
    │     - Latest values cards
    │     - Data table
    │     - Online status
    ▼
✅ [Dashboard Updated]
```

---

## 🗄️ Database Architecture

### Entity-Relationship Diagram

```
┌─────────────┐
│    users    │
├─────────────┤
│ id (PK)     │◄────────┐
│ username    │         │
│ email       │         │
│ password_hash│        │ 1:N
└─────────────┘         │
                        │
                        │
┌─────────────┐         │
│   devices   │         │
├─────────────┤         │
│ id (PK)     │◄────────┤
│ user_id (FK)├─────────┘
│ device_token│
│ is_online   │
│ last_seen   │◄────────┐
└──────┬──────┘         │
       │                │
       │ 1:N            │ Device ownership
       │                │
       ▼                │
┌─────────────────┐     │
│  sensor_data    │     │
├─────────────────┤     │
│ id (PK)         │     │
│ device_id (FK)  ├─────┘
│ sensor_type     │
│ sensor_value    │
│ unit            │
│ timestamp       │
└─────────────────┘
       │
       │ 1:N
       │
       ▼
┌─────────────────┐
│   commands      │
├─────────────────┤
│ id (PK)         │
│ device_id (FK)  ├─────┐
│ command_type    │     │
│ command_value   │     │ 1:N
│ status          │     │
│ created_at      │     │
│ executed_at     │     │
└─────────────────┘     │
                        │
                        └─────► Device commands
```

### Table Relationships

```sql
users (1) ──────< devices (N)
devices (1) ────< sensor_data (N)
devices (1) ────< commands (N)
```

### Indexes Strategy

**users:**
- PRIMARY: `id`
- UNIQUE: `username`, `email`
- INDEX: `username`, `email` (for fast login)

**devices:**
- PRIMARY: `id`
- UNIQUE: `device_token`
- INDEX: `user_id` (for listing user devices)
- INDEX: `device_token` (for ESP32 auth)
- INDEX: `last_seen` (for online status)

**sensor_data:**
- PRIMARY: `id`
- INDEX: `device_id` (for device data queries)
- INDEX: `timestamp` (for time-range queries)
- COMPOSITE: `(device_id, timestamp)` (optimized device+time queries)

**commands:**
- PRIMARY: `id`
- INDEX: `device_id` (for device commands)
- INDEX: `status` (for pending commands)
- COMPOSITE: `(device_id, status)` (optimized polling)

---

## 🔐 Security Architecture

### Authentication Flow

```
┌──────────────┐
│ User Login   │
└──────┬───────┘
       │
       │ POST /api/auth/login.php
       │ {username, password}
       ▼
┌──────────────────────┐
│ Backend Validation   │
│ • Username exists?   │
│ • Account active?    │
└──────┬───────────────┘
       │
       │ password_verify()
       ▼
┌──────────────────────┐
│ Password Check       │
│ • Hash from DB       │
│ • Bcrypt verify      │
└──────┬───────────────┘
       │
       │ ✅ Success
       ▼
┌──────────────────────┐
│ Session Creation     │
│ • session_start()    │
│ • $_SESSION[user_id] │
│ • session_regenerate │
└──────┬───────────────┘
       │
       │ Set-Cookie
       ▼
┌──────────────────────┐
│ User Authenticated   │
└──────────────────────┘
```

### Device Authentication Flow

```
┌──────────────┐
│ ESP32 Device │
└──────┬───────┘
       │
       │ HTTP Request
       │ Header: Device-Token: xxx...
       ▼
┌──────────────────────┐
│ Backend Validation   │
│ • Token present?     │
│ • Token format OK?   │
└──────┬───────────────┘
       │
       │ SELECT * FROM devices
       │ WHERE device_token = ?
       ▼
┌──────────────────────┐
│ Database Lookup      │
│ • Device exists?     │
│ • User active?       │
└──────┬───────────────┘
       │
       │ ✅ Valid
       ▼
┌──────────────────────┐
│ Device Authenticated │
│ • getDeviceByToken() │
│ • UPDATE last_seen   │
└──────────────────────┘
```

### Security Layers

```
┌───────────────────────────────────────┐
│   LAYER 1: Input Validation           │
│   • Validate email format             │
│   • Check username pattern            │
│   • Verify required fields            │
└───────────────┬───────────────────────┘
                │
┌───────────────▼───────────────────────┐
│   LAYER 2: Sanitization               │
│   • htmlspecialchars()                │
│   • trim() whitespace                 │
│   • Type casting                      │
└───────────────┬───────────────────────┘
                │
┌───────────────▼───────────────────────┐
│   LAYER 3: SQL Protection             │
│   • Prepared statements               │
│   • Parameter binding                 │
│   • No raw queries                    │
└───────────────┬───────────────────────┘
                │
┌───────────────▼───────────────────────┐
│   LAYER 4: Authentication             │
│   • Session validation                │
│   • Token verification                │
│   • Ownership checks                  │
└───────────────┬───────────────────────┘
                │
┌───────────────▼───────────────────────┐
│   LAYER 5: Encryption                 │
│   • Bcrypt password hashing           │
│   • Secure random token generation    │
│   • HTTPS (production)                │
└───────────────────────────────────────┘
```

---

## 🚀 API Architecture

### RESTful Design

```
Resource: Users
POST   /api/auth/register    Create user
POST   /api/auth/login       Authenticate
POST   /api/auth/logout      End session

Resource: Devices (User)
GET    /api/devices/list     List user devices
POST   /api/devices/create   Add device
GET    /api/devices/data     Get device data
POST   /api/devices/command  Send command

Resource: Devices (ESP32)
POST   /api/device/send_data       Submit readings
GET    /api/device/get_commands    Poll commands
POST   /api/device/update_command  Update status
```

### API Response Format

**Success:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    "key": "value"
  }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error description"
}
```

### HTTP Status Codes

| Code | Usage |
|------|-------|
| 200 | GET success |
| 201 | POST created |
| 400 | Bad request / Validation error |
| 401 | Unauthorized / Invalid auth |
| 403 | Forbidden / No permission |
| 404 | Resource not found |
| 405 | Method not allowed |
| 409 | Conflict / Already exists |
| 500 | Internal server error |

---

## 📡 ESP32 Architecture

### Firmware State Machine

```
┌──────────┐
│  BOOT    │
└────┬─────┘
     │
     │ setup()
     ▼
┌──────────────┐
│ WIFI_CONNECT │◄───────┐
└────┬─────────┘        │
     │                  │
     │ Success          │ Retry
     ▼                  │
┌──────────────┐        │
│    READY     │────────┘
└────┬─────────┘ Failed
     │
     │ loop()
     ▼
┌──────────────┐
│ CHECK_TIMER  │
└────┬─────────┘
     │
     ├──► Data Timer? ──► SEND_DATA ──┐
     │                                 │
     └──► Cmd Timer?  ──► POLL_CMD ───┤
                                       │
                           ┌───────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │  EXECUTE     │
                    │  COMMAND     │
                    └──────┬───────┘
                           │
                           ▼
                    ┌──────────────┐
                    │   UPDATE     │
                    │   STATUS     │
                    └──────┬───────┘
                           │
                           └──► Continue loop
```

### Memory Layout

```
Flash Memory (4MB)
├── Bootloader     (~48KB)
├── Partition Table (~4KB)
├── App Code       (~1.5MB)
│   ├── WiFi Stack
│   ├── HTTP Client
│   ├── JSON Parser
│   └── Application Logic
├── SPIFFS/LittleFS (~2MB available)
└── OTA Partition  (optional)

RAM (400KB)
├── WiFi/BT Stack  (~100KB)
├── HTTP Buffers   (~20KB)
├── JSON Buffers   (~10KB)
├── Stack          (~8KB)
└── Application    (~262KB available)
```

---

## ⚡ Performance Optimization

### Database Optimization

**Indexes:**
```sql
-- Fast user lookup (login)
INDEX idx_username ON users(username);

-- Fast device listing
INDEX idx_user_id ON devices(user_id);

-- Fast data retrieval
INDEX idx_device_timestamp ON sensor_data(device_id, timestamp);

-- Fast command polling
INDEX idx_device_status ON commands(device_id, status);
```

**Query Optimization:**
```sql
-- BAD: Full table scan
SELECT * FROM sensor_data WHERE device_id = 1;

-- GOOD: Limited with index
SELECT * FROM sensor_data 
WHERE device_id = 1 
ORDER BY timestamp DESC 
LIMIT 50;
```

### Frontend Optimization

**Lazy Loading:**
- Load device data only when selected
- Auto-refresh only for active device
- Debounce search inputs

**Caching:**
- Cache device list for 30 seconds
- Store last selected device in localStorage
- Minimize API calls

### ESP32 Optimization

**Power Saving:**
```cpp
// Reduce WiFi power in good signal
WiFi.setTxPower(WIFI_POWER_11dBm);

// Use longer intervals for battery operation
DATA_SEND_INTERVAL = 300000; // 5 minutes
```

**Memory Saving:**
```cpp
// Use StaticJsonDocument for known sizes
StaticJsonDocument<512> doc;

// Reuse HTTP client
HTTPClient http;  // Global scope
```

---

## 🔄 Scalability Considerations

### Current Limits

- **Users:** ~1000 (XAMPP default)
- **Devices per user:** ~50 (practical)
- **Data points per device:** Unlimited (30-day retention recommended)
- **Concurrent ESP32 connections:** ~50 (HTTP polling)

### Scaling Strategies

**Horizontal Scaling:**
```
Load Balancer
    │
    ├──► Web Server 1 ──┐
    ├──► Web Server 2 ──┼──► Master DB
    └──► Web Server 3 ──┘       │
                                ├──► Slave DB 1 (Read)
                                └──► Slave DB 2 (Read)
```

**Vertical Scaling:**
- Increase PHP memory_limit
- Optimize MySQL configuration
- Add Redis caching layer

**Data Archiving:**
```sql
-- Move old data to archive table
CREATE TABLE sensor_data_archive LIKE sensor_data;

INSERT INTO sensor_data_archive
SELECT * FROM sensor_data
WHERE timestamp < DATE_SUB(NOW(), INTERVAL 30 DAY);

DELETE FROM sensor_data
WHERE timestamp < DATE_SUB(NOW(), INTERVAL 30 DAY);
```

---

## 🛠 Development Workflow

```
┌──────────────┐
│   Develop    │
│  (Feature)   │
└──────┬───────┘
       │
       │ git commit
       ▼
┌──────────────┐
│    Test      │
│  (Locally)   │
└──────┬───────┘
       │
       │ git push
       ▼
┌──────────────┐
│  Pull Req    │
│  (Review)    │
└──────┬───────┘
       │
       │ Merge
       ▼
┌──────────────┐
│   Deploy     │
│ (Production) │
└──────────────┘
```

---

## 📚 Technology Stack Details

### Backend Stack

```
┌─────────────────────────┐
│        PHP 8.0+         │
│  ┌──────────────────┐   │
│  │   PDO (MySQL)    │   │
│  │  • Prepared stmt │   │
│  │  • Transactions  │   │
│  └──────────────────┘   │
└─────────────────────────┘
```

### Frontend Stack

```
┌─────────────────────────┐
│    Vanilla JavaScript   │
│  ┌──────────────────┐   │
│  │   Fetch API      │   │
│  │  • Async/Await   │   │
│  │  • JSON parsing  │   │
│  └──────────────────┘   │
└─────────────────────────┘
```

### ESP32 Stack

```
┌─────────────────────────┐
│   Arduino Framework     │
│  ┌──────────────────┐   │
│  │   WiFi.h         │   │
│  │   HTTPClient.h   │   │
│  │   ArduinoJson.h  │   │
│  └──────────────────┘   │
└─────────────────────────┘
```

---

**Version:** 1.0.0  
**Last Updated:** April 2026  
**Maintained by:** SmartSense Team
