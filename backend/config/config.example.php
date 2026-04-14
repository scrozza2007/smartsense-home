/**
 * SmartSense Home - Example Configuration
 * 
 * This file shows example configurations that can be customized.
 * Copy and rename to config.local.php to override defaults.
 * 
 * IMPORTANT: config.local.php is in .gitignore - never commit it!
 */

<?php

// Example custom database configuration
// Uncomment and modify as needed

/*
return [
    'database' => [
        'host' => 'localhost',
        'db_name' => 'smartsense_home',
        'username' => 'root',
        'password' => 'your_secure_password',
        'charset' => 'utf8mb4',
    ],
    
    'app' => [
        'name' => 'SmartSense Home',
        'version' => '1.0.0',
        'debug' => false,  // Set to true for development
        'timezone' => 'Europe/Rome',
    ],
    
    'security' => [
        'password_cost' => 10,  // Bcrypt cost factor
        'session_lifetime' => 3600,  // 1 hour in seconds
        'token_length' => 32,
    ],
    
    'api' => [
        'rate_limit' => [
            'enabled' => false,
            'max_requests' => 100,  // per minute
        ],
        'cors' => [
            'enabled' => true,
            'allowed_origins' => ['*'],
        ],
    ],
    
    'email' => [
        'enabled' => false,
        'smtp_host' => 'smtp.gmail.com',
        'smtp_port' => 587,
        'smtp_user' => 'your-email@gmail.com',
        'smtp_password' => 'your-app-password',
        'from_name' => 'SmartSense Home',
        'from_email' => 'noreply@smartsense.local',
    ],
    
    'notifications' => [
        'email_alerts' => false,
        'telegram_bot' => [
            'enabled' => false,
            'token' => 'YOUR_BOT_TOKEN',
        ],
    ],
    
    'data' => [
        'retention_days' => 30,  // Auto-delete data older than X days
        'max_records_per_device' => 10000,
    ],
];
*/
