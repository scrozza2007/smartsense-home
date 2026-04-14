# SmartSense Home - Installation Guide

Complete setup instructions for installing and running SmartSense Home on your local machine or server.

---

## 📋 Requirements

### Server Requirements
- **Web Server**: Apache 2.4+ (included in XAMPP)
- **PHP**: 8.0 or higher
- **MySQL**: 5.7+ or MariaDB 10.3+
- **Extensions**: PDO, PDO_MySQL, JSON

### Hardware Requirements
- **ESP32-C3 Super Mini** (or compatible ESP32 board)
- Optional: DHT22 temperature/humidity sensor
- USB cable for programming

---

## 🚀 Installation Steps

### Step 1: Install XAMPP

1. Download XAMPP from [https://www.apachefriends.org](https://www.apachefriends.org)
2. Install XAMPP to default location (e.g., `C:\xampp` on Windows, `/opt/lampp` on Linux)
3. Start Apache and MySQL services from XAMPP Control Panel

**Linux Quick Install:**
```bash
sudo apt update
sudo apt install xampp
sudo /opt/lampp/lampp start
```

---

### Step 2: Clone/Copy Project Files

1. Navigate to XAMPP's `htdocs` directory:
   - Windows: `C:\xampp\htdocs\`
   - Linux: `/opt/lampp/htdocs/`
   - macOS: `/Applications/XAMPP/htdocs/`

2. Copy the `smartsense-home` folder into `htdocs`:
   ```
   htdocs/
   └── smartsense-home/
       ├── backend/
       ├── frontend/
       ├── database/
       └── ...
   ```

---

### Step 3: Create Database

#### Option A: Using phpMyAdmin (Recommended for beginners)

1. Open browser and go to: `http://localhost/phpmyadmin`
2. Click "New" in left sidebar
3. Database name: `smartsense_home`
4. Collation: `utf8mb4_unicode_ci`
5. Click "Create"
6. Select the database, then click "Import" tab
7. Choose file: `database/schema.sql`
8. Click "Go"

#### Option B: Using MySQL Command Line

```bash
# Linux/Mac
mysql -u root -p < database/schema.sql

# Windows (in XAMPP shell)
cd C:\xampp\htdocs\smartsense-home
mysql -u root < database\schema.sql
```

---

### Step 4: Configure Database Connection

Open `backend/config/database.php` and verify settings:

```php
private $host = 'localhost';
private $db_name = 'smartsense_home';
private $username = 'root';
private $password = '';  // Default XAMPP has no password
```

**Production Note:** Change `root` password for security:
```sql
ALTER USER 'root'@'localhost' IDENTIFIED BY 'your_secure_password';
```

---

### Step 5: Configure PHP Session

Ensure PHP sessions are enabled. In XAMPP, this is default. To verify:

1. Find `php.ini` (XAMPP Control Panel → Apache Config → php.ini)
2. Check these lines are uncommented:
   ```ini
   session.save_path = "/tmp"
   session.auto_start = 0
   ```

---

### Step 6: Access Web Application

1. Open browser and go to: `http://localhost/smartsense-home/frontend/index.html`
2. You should see the login page
3. Click "Create account" to register
4. Login with your credentials
5. You're in! 🎉

---

### Step 7: Test with Demo Account (Optional)

The database includes a demo account:
- **Username**: `demo`
- **Email**: `demo@smartsense.local`
- **Password**: `demo123`

---

## 🔧 API Endpoint Testing

### Test Authentication

```bash
# Register new user
curl -X POST http://localhost/smartsense-home/backend/api/auth/register.php \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"test123"}'

# Login
curl -X POST http://localhost/smartsense-home/backend/api/auth/login.php \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"test123"}' \
  -c cookies.txt

# List devices (requires login session)
curl -X GET http://localhost/smartsense-home/backend/api/devices/list.php \
  -b cookies.txt
```

### Test Device Data Submission (ESP32)

```bash
curl -X POST http://localhost/smartsense-home/backend/api/device/send_data.php \
  -H "Content-Type: application/json" \
  -H "Device-Token: YOUR_DEVICE_TOKEN" \
  -d '{
    "readings": [
      {"sensor_type":"temperature","sensor_value":"22.5","unit":"°C"},
      {"sensor_type":"humidity","sensor_value":"65","unit":"%"}
    ]
  }'
```

---

## 📱 ESP32 Setup

### Step 1: Install Arduino IDE

1. Download from [https://www.arduino.cc/en/software](https://www.arduino.cc/en/software)
2. Install Arduino IDE

### Step 2: Install ESP32 Board Support

1. Open Arduino IDE
2. Go to **File → Preferences**
3. Add to "Additional Board Manager URLs":
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Go to **Tools → Board → Boards Manager**
5. Search for "esp32"
6. Install "esp32" by Espressif Systems

### Step 3: Install Required Libraries

Go to **Sketch → Include Library → Manage Libraries**, install:
- `ArduinoJson` by Benoit Blanchon (v6.x)

Optional (for DHT22 sensor):
- `DHT sensor library` by Adafruit
- `Adafruit Unified Sensor`

### Step 4: Configure ESP32 Code

1. Open `esp32/smartsense_device/smartsense_device.ino`
2. Modify configuration:
   ```cpp
   const char* WIFI_SSID = "YourWiFiName";
   const char* WIFI_PASSWORD = "YourWiFiPassword";
   const char* API_BASE_URL = "http://YOUR_SERVER_IP/smartsense-home/backend/api";
   const char* DEVICE_TOKEN = "YOUR_DEVICE_TOKEN";
   ```

**Get Device Token:**
1. Login to web dashboard
2. Click "Add Device"
3. Enter device name and save
4. Copy the displayed token

### Step 5: Upload to ESP32

1. Connect ESP32-C3 via USB
2. Select board: **Tools → Board → ESP32 Arduino → ESP32C3 Dev Module**
3. Select port: **Tools → Port → (your ESP32 port)**
4. Click **Upload** button
5. Open **Serial Monitor** (115200 baud) to see output

---

## 🐛 Troubleshooting

### Apache won't start
- **Cause**: Port 80 already in use
- **Solution**: 
  - Windows: Stop IIS or Skype
  - Linux: `sudo netstat -tulpn | grep :80`
  - Change Apache port in `httpd.conf`

### MySQL won't start
- **Cause**: Port 3306 in use
- **Solution**: 
  - Stop other MySQL instances
  - Change port in `my.ini`

### "Database connection failed"
- Check MySQL is running
- Verify credentials in `backend/config/database.php`
- Check database exists: `SHOW DATABASES;`

### ESP32 won't connect
- Verify WiFi credentials
- Check server IP is accessible from ESP32's network
- Ensure firewall allows port 80/443
- Check Device Token is correct

### API returns 404
- Verify `.htaccess` is in place (if using)
- Check file paths match URL
- Enable Apache `mod_rewrite` if needed

### Session not persisting
- Check `session.save_path` is writable
- Verify cookies are enabled in browser
- Check PHP session is started

---

## 🔒 Security Checklist (Production)

- [ ] Change MySQL root password
- [ ] Use HTTPS (SSL/TLS certificate)
- [ ] Set strong `session.cookie_secure` in PHP
- [ ] Disable directory listing in Apache
- [ ] Move database credentials to environment variables
- [ ] Enable PHP `open_basedir` restriction
- [ ] Set up regular database backups
- [ ] Implement rate limiting on API
- [ ] Use prepared statements (already done)
- [ ] Validate all input (already done)

---

## 📞 Support

For issues and questions:
- Check documentation in `docs/` folder
- Review error logs: `backend/logs/error.log`
- Check Apache logs: `xampp/apache/logs/error.log`
- Check MySQL logs: `xampp/mysql/data/*.err`

---

## ✅ Quick Verification

After setup, verify everything works:

1. ✅ Web app loads at `http://localhost/smartsense-home/frontend/`
2. ✅ Can create account and login
3. ✅ Can add device and get token
4. ✅ ESP32 connects to WiFi
5. ✅ ESP32 sends data successfully
6. ✅ Dashboard shows device as "Online"
7. ✅ Can see sensor data in dashboard
8. ✅ Can send command and ESP32 executes it

**You're all set! 🎉**
