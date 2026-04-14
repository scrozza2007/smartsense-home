# Changelog

All notable changes to SmartSense Home will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-04-14

### 🎉 Initial Release

#### Added
- **Backend API**
  - User authentication system (register, login, logout)
  - Device management endpoints
  - Sensor data storage and retrieval
  - Command queue system for device control
  - Token-based device authentication
  - MySQL database schema with optimized indexes

- **Frontend Dashboard**
  - Responsive web interface
  - User registration and login pages
  - Device management dashboard
  - Real-time data visualization
  - Command control interface
  - Auto-refresh functionality

- **ESP32 Firmware**
  - WiFi connectivity with auto-reconnect
  - HTTP REST API client
  - Sensor data transmission (batch support)
  - Command polling and execution
  - Built-in LED control example
  - Serial debugging output

- **Security Features**
  - Bcrypt password hashing
  - SQL injection protection (prepared statements)
  - Input validation and sanitization
  - Session management
  - Device token authentication
  - XSS protection

- **Documentation**
  - Comprehensive README
  - Installation guide
  - API documentation
  - ESP32 setup guide
  - Code comments

### Technical Stack
- PHP 8.0+ with PDO
- MySQL 5.7+ / MariaDB 10.3+
- Vanilla JavaScript (ES6+)
- Arduino framework for ESP32
- Apache 2.4+ web server

### Supported Hardware
- ESP32-C3 Super Mini
- ESP32 (all variants)
- ESP8266 (with modifications)

---

## [Unreleased]

### Planned Features
- Data export functionality (CSV, JSON)
- Alert system (email, SMS)
- Device groups and automation rules
- WebSocket support for real-time updates
- Charts and advanced data visualization
- Mobile app (React Native)
- MQTT support (optional)
- OTA firmware updates

### Known Issues
- None reported

---

## Version History

- **1.0.0** (2026-04-14) - Initial release

---

[1.0.0]: https://github.com/yourusername/smartsense-home/releases/tag/v1.0.0
[Unreleased]: https://github.com/yourusername/smartsense-home/compare/v1.0.0...HEAD
