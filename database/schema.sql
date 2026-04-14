-- ============================================
-- SmartSense Home - Database Schema
-- ============================================
-- Database: smartsense_home
-- Version: 1.0.0
-- Description: Multi-user IoT device management platform
-- ============================================

-- Create database
CREATE DATABASE IF NOT EXISTS smartsense_home 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE smartsense_home;

-- ============================================
-- Table: users
-- Description: Application users
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_username (username),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: devices
-- Description: ESP32 devices registered by users
-- ============================================
CREATE TABLE IF NOT EXISTS devices (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    device_name VARCHAR(100) NOT NULL,
    device_token VARCHAR(64) NOT NULL UNIQUE,
    device_type VARCHAR(50) DEFAULT 'ESP32-C3',
    description TEXT,
    is_online BOOLEAN DEFAULT FALSE,
    last_seen TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_device_token (device_token),
    INDEX idx_last_seen (last_seen)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: sensor_data
-- Description: Time-series data from devices
-- ============================================
CREATE TABLE IF NOT EXISTS sensor_data (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    device_id INT UNSIGNED NOT NULL,
    sensor_type VARCHAR(50) NOT NULL,
    sensor_value VARCHAR(255) NOT NULL,
    unit VARCHAR(20),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
    INDEX idx_device_id (device_id),
    INDEX idx_timestamp (timestamp),
    INDEX idx_device_timestamp (device_id, timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: commands
-- Description: Commands sent to devices
-- ============================================
CREATE TABLE IF NOT EXISTS commands (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    device_id INT UNSIGNED NOT NULL,
    command_type VARCHAR(50) NOT NULL,
    command_value VARCHAR(255) NOT NULL,
    status ENUM('pending', 'sent', 'executed', 'failed') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP NULL,
    executed_at TIMESTAMP NULL,
    error_message TEXT,
    FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
    INDEX idx_device_id (device_id),
    INDEX idx_status (status),
    INDEX idx_device_status (device_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: sessions
-- Description: User session management
-- ============================================
CREATE TABLE IF NOT EXISTS sessions (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    session_token VARCHAR(64) NOT NULL UNIQUE,
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_session_token (session_token),
    INDEX idx_user_id (user_id),
    INDEX idx_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Insert demo data (optional, for testing)
-- ============================================

-- Demo user (password: demo123)
INSERT INTO users (username, email, password_hash) VALUES
('demo', 'demo@smartsense.local', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Demo device
INSERT INTO devices (user_id, device_name, device_token, description) VALUES
(1, 'Living Room Sensor', 'demo_token_12345678901234567890123456789012', 'Temperature and LED control');

-- Demo sensor data
INSERT INTO sensor_data (device_id, sensor_type, sensor_value, unit) VALUES
(1, 'temperature', '22.5', '°C'),
(1, 'humidity', '65', '%'),
(1, 'led_status', 'OFF', NULL);

-- ============================================
-- Maintenance queries
-- ============================================

-- Clean old sensor data (keep last 30 days)
-- Run this periodically via cron job
-- DELETE FROM sensor_data WHERE timestamp < DATE_SUB(NOW(), INTERVAL 30 DAY);

-- Clean expired sessions
-- DELETE FROM sessions WHERE expires_at < NOW();

-- Clean old executed commands (keep last 7 days)
-- DELETE FROM commands WHERE status = 'executed' AND executed_at < DATE_SUB(NOW(), INTERVAL 7 DAY);

-- ============================================
-- Performance optimization
-- ============================================

-- Partition sensor_data by month (for large datasets)
-- ALTER TABLE sensor_data PARTITION BY RANGE (UNIX_TIMESTAMP(timestamp)) (
--     PARTITION p202601 VALUES LESS THAN (UNIX_TIMESTAMP('2026-02-01')),
--     PARTITION p202602 VALUES LESS THAN (UNIX_TIMESTAMP('2026-03-01')),
--     ...
-- );

-- ============================================
-- Useful queries for monitoring
-- ============================================

-- Count devices per user
-- SELECT u.username, COUNT(d.id) as device_count 
-- FROM users u LEFT JOIN devices d ON u.id = d.user_id 
-- GROUP BY u.id;

-- Get online devices
-- SELECT * FROM devices WHERE last_seen > DATE_SUB(NOW(), INTERVAL 5 MINUTE);

-- Get latest data per device
-- SELECT d.device_name, sd.sensor_type, sd.sensor_value, sd.timestamp
-- FROM devices d
-- JOIN sensor_data sd ON d.id = sd.device_id
-- WHERE sd.id IN (
--     SELECT MAX(id) FROM sensor_data GROUP BY device_id, sensor_type
-- );
