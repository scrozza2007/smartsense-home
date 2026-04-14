/**
 * SmartSense Home - API Client Module
 * 
 * Handles all HTTP requests to the backend API
 * 
 * @version 1.0.0
 */

const API = {
    baseURL: window.location.origin + '/smartsense-home/backend/api',
    
    async request(endpoint, method = 'GET', data = null, headers = {}) {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            },
            credentials: 'include'
        };
        
        if (data && (method === 'POST' || method === 'PUT')) {
            options.body = JSON.stringify(data);
        }
        
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, options);
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.message || 'Request failed');
            }
            
            return result;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },
    
    auth: {
        async register(username, email, password) {
            return API.request('/auth/register.php', 'POST', {
                username,
                email,
                password
            });
        },
        
        async login(username, password) {
            return API.request('/auth/login.php', 'POST', {
                username,
                password
            });
        },
        
        async logout() {
            return API.request('/auth/logout.php', 'POST');
        }
    },
    
    devices: {
        async list() {
            return API.request('/devices/list.php', 'GET');
        },
        
        async create(deviceName, deviceType = 'ESP32-C3', description = '') {
            return API.request('/devices/create.php', 'POST', {
                device_name: deviceName,
                device_type: deviceType,
                description
            });
        },
        
        async getData(deviceId, limit = 50) {
            return API.request(`/devices/data.php?device_id=${deviceId}&limit=${limit}`, 'GET');
        },
        
        async sendCommand(deviceId, commandType, commandValue) {
            return API.request('/devices/command.php', 'POST', {
                device_id: deviceId,
                command_type: commandType,
                command_value: commandValue
            });
        }
    }
};

function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    
    const container = document.querySelector('.container');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
        
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }
}

function showLoading(element) {
    element.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('it-IT', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function getTimeSince(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
}
