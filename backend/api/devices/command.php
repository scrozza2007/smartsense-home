<?php
/**
 * SmartSense Home - Send Command to Device API
 * 
 * Endpoint: POST /api/devices/command
 * 
 * Request Body:
 * {
 *   "device_id": 1,
 *   "command_type": "LED",
 *   "command_value": "ON"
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
    
    $missing = validateRequiredFields($input, ['device_id', 'command_type', 'command_value']);
    if (!empty($missing)) {
        sendResponse(false, null, 'Missing required fields: ' . implode(', ', $missing), 400);
    }
    
    $deviceId = (int)$input['device_id'];
    $commandType = sanitizeInput($input['command_type']);
    $commandValue = sanitizeInput($input['command_value']);
    
    if ($deviceId <= 0) {
        sendResponse(false, null, 'Invalid device_id', 400);
    }
    
    $userId = getCurrentUserId();
    
    $database = new Database();
    $pdo = $database->getConnection();
    
    if (!verifyDeviceOwnership($pdo, $deviceId, $userId)) {
        sendResponse(false, null, 'Access denied', 403);
    }
    
    $stmt = $pdo->prepare("
        INSERT INTO commands (device_id, command_type, command_value, status) 
        VALUES (?, ?, ?, 'pending')
    ");
    
    $stmt->execute([$deviceId, $commandType, $commandValue]);
    
    $commandId = $pdo->lastInsertId();
    
    sendResponse(true, [
        'command_id' => (int)$commandId,
        'device_id' => $deviceId,
        'command_type' => $commandType,
        'command_value' => $commandValue,
        'status' => 'pending'
    ], 'Command sent successfully', 201);
    
} catch (Exception $e) {
    error_log("Send Command Error: " . $e->getMessage());
    sendResponse(false, null, 'Failed to send command', 500);
}
