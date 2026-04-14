<?php
/**
 * SmartSense Home - ESP32 Update Command Status API
 * 
 * Endpoint: POST /api/device/update_command
 * 
 * Request Headers:
 *   Device-Token: {device_token}
 * 
 * Request Body:
 * {
 *   "command_id": 1,
 *   "status": "executed",
 *   "error_message": "optional"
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
    
    $missing = validateRequiredFields($input, ['command_id', 'status']);
    if (!empty($missing)) {
        sendResponse(false, null, 'Missing required fields', 400);
    }
    
    $commandId = (int)$input['command_id'];
    $status = sanitizeInput($input['status']);
    $errorMessage = isset($input['error_message']) ? sanitizeInput($input['error_message']) : null;
    
    $validStatuses = ['sent', 'executed', 'failed'];
    if (!in_array($status, $validStatuses)) {
        sendResponse(false, null, 'Invalid status', 400);
    }
    
    $stmt = $pdo->prepare("
        SELECT id FROM commands 
        WHERE id = ? AND device_id = ?
    ");
    $stmt->execute([$commandId, $device['id']]);
    
    if (!$stmt->fetch()) {
        sendResponse(false, null, 'Command not found', 404);
    }
    
    $updateFields = ["status = ?"];
    $params = [$status];
    
    if ($status === 'sent') {
        $updateFields[] = "sent_at = NOW()";
    } elseif ($status === 'executed') {
        $updateFields[] = "executed_at = NOW()";
    }
    
    if ($errorMessage) {
        $updateFields[] = "error_message = ?";
        $params[] = $errorMessage;
    }
    
    $params[] = $commandId;
    
    $stmt = $pdo->prepare("
        UPDATE commands 
        SET " . implode(", ", $updateFields) . "
        WHERE id = ?
    ");
    
    $stmt->execute($params);
    
    updateDeviceLastSeen($pdo, $device['id']);
    
    sendResponse(true, [
        'command_id' => $commandId,
        'status' => $status
    ], 'Command status updated', 200);
    
} catch (Exception $e) {
    error_log("ESP32 Update Command Error: " . $e->getMessage());
    sendResponse(false, null, 'Failed to update command', 500);
}
