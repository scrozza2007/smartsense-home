<?php
/**
 * SmartSense Home - ESP32 Send Data API
 * 
 * Endpoint: POST /api/device/send_data
 * 
 * Request Headers:
 *   Device-Token: {device_token}
 * 
 * Request Body:
 * {
 *   "sensor_type": "temperature",
 *   "sensor_value": "22.5",
 *   "unit": "°C"
 * }
 * 
 * OR send multiple readings:
 * {
 *   "readings": [
 *     {"sensor_type": "temperature", "sensor_value": "22.5", "unit": "°C"},
 *     {"sensor_type": "humidity", "sensor_value": "65", "unit": "%"}
 *   ]
 * }
 * 
 * @version 1.0.0
 */

require_once __DIR__ . '/../../includes/cors.php';
require_once __DIR__ . '/../../includes/functions.php';
require_once __DIR__ . '/../../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed', 405);
}

try {
    $headers = getallheaders();
    $deviceToken = $headers['Device-Token'] ?? $headers['device-token'] ?? null;
    
    if (!$deviceToken) {
        sendResponse(false, null, 'Device token required', 401);
    }
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    $device = getDeviceByToken($pdo, $deviceToken);
    
    if (!$device) {
        sendResponse(false, null, 'Invalid device token', 401);
    }
    
    $input = getJsonInput();
    
    if (!$input) {
        sendResponse(false, null, 'Invalid JSON input', 400);
    }
    
    $readings = [];
    
    if (isset($input['readings']) && is_array($input['readings'])) {
        $readings = $input['readings'];
    } else {
        if (isset($input['sensor_type']) && isset($input['sensor_value'])) {
            $readings[] = $input;
        } else {
            sendResponse(false, null, 'Invalid data format', 400);
        }
    }
    
    if (empty($readings)) {
        sendResponse(false, null, 'No readings provided', 400);
    }
    
    $stmt = $pdo->prepare("
        INSERT INTO sensor_data (device_id, sensor_type, sensor_value, unit) 
        VALUES (?, ?, ?, ?)
    ");
    
    $insertedCount = 0;
    
    foreach ($readings as $reading) {
        if (!isset($reading['sensor_type']) || !isset($reading['sensor_value'])) {
            continue;
        }
        
        $sensorType = sanitizeInput($reading['sensor_type']);
        $sensorValue = sanitizeInput($reading['sensor_value']);
        $unit = isset($reading['unit']) ? sanitizeInput($reading['unit']) : null;
        
        $stmt->execute([$device['id'], $sensorType, $sensorValue, $unit]);
        $insertedCount++;
    }
    
    updateDeviceLastSeen($pdo, $device['id']);
    
    sendResponse(true, [
        'device_id' => (int)$device['id'],
        'readings_saved' => $insertedCount
    ], 'Data received successfully', 201);
    
} catch (Exception $e) {
    error_log("ESP32 Send Data Error: " . $e->getMessage());
    sendResponse(false, null, 'Failed to save data', 500);
}
