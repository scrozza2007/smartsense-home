<?php
/**
 * SmartSense Home - Create Device API
 * 
 * Endpoint: POST /api/devices/create
 * 
 * Request Body:
 * {
 *   "device_name": "string",
 *   "device_type": "string",
 *   "description": "string"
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

requireAuth();

try {
    $input = getJsonInput();
    
    if (!$input) {
        sendResponse(false, null, 'Invalid JSON input', 400);
    }
    
    $missing = validateRequiredFields($input, ['device_name']);
    if (!empty($missing)) {
        sendResponse(false, null, 'Missing required field: device_name', 400);
    }
    
    $userId = getCurrentUserId();
    $deviceName = sanitizeInput($input['device_name']);
    $deviceType = sanitizeInput($input['device_type'] ?? 'ESP32-C3');
    $description = sanitizeInput($input['description'] ?? '');
    
    if (strlen($deviceName) < 3 || strlen($deviceName) > 100) {
        sendResponse(false, null, 'Device name must be between 3 and 100 characters', 400);
    }
    
    $deviceToken = generateToken(32);
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    $stmt = $pdo->prepare("
        INSERT INTO devices (user_id, device_name, device_token, device_type, description) 
        VALUES (?, ?, ?, ?, ?)
    ");
    
    $stmt->execute([$userId, $deviceName, $deviceToken, $deviceType, $description]);
    
    $deviceId = $pdo->lastInsertId();
    
    sendResponse(true, [
        'device_id' => (int)$deviceId,
        'device_name' => $deviceName,
        'device_token' => $deviceToken,
        'device_type' => $deviceType,
        'description' => $description
    ], 'Device created successfully', 201);
    
} catch (Exception $e) {
    error_log("Create Device Error: " . $e->getMessage());
    sendResponse(false, null, 'Failed to create device', 500);
}
