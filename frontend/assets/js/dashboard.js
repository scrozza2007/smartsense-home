/**
 * SmartSense Home - Dashboard JavaScript
 * 
 * Handles device management and data visualization
 * 
 * @version 1.0.0
 */

let currentDeviceId = null;
let dataRefreshInterval = null;

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

const emptyIcons = {
    device: '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="6" y="3.5" width="12" height="17" rx="3" stroke-width="1.7"/><path d="M10 17.2h4" stroke-linecap="round" stroke-width="1.7"/></svg>',
    data: '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4.5 19.5h15M7 16V9m5 7V5m5 11v-4" stroke-linecap="round" stroke-width="1.7"/></svg>'
};

async function loadDevices() {
    try {
        const response = await API.devices.list();

        if (response.success) {
            displayDevices(response.data);
        }
    } catch (error) {
        console.error('Failed to load devices:', error);
    }
}

function displayDevices(devices) {
    const container = document.getElementById('devicesContainer');

    if (devices.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon" aria-hidden="true">${emptyIcons.device}</div>
                <h3>No devices yet</h3>
                <p>Add your first ESP32 device to get started</p>
            </div>
        `;
        return;
    }

    container.innerHTML = devices.map(device => `
        <div class="device-card ${currentDeviceId === device.id ? 'active' : ''}" data-device-id="${Number(device.id)}"
             role="button" tabindex="0" aria-pressed="${currentDeviceId === device.id}"
             aria-label="View ${escapeHTML(device.device_name)} sensor data">
            <div class="device-header">
                <div class="device-name">${escapeHTML(device.device_name)}</div>
                <span class="device-status ${device.is_online ? 'status-online' : 'status-offline'}">
                    ${device.is_online ? 'Online' : 'Offline'}
                </span>
            </div>
            <div class="device-type">${escapeHTML(device.device_type)}</div>
            <div class="device-description">${escapeHTML(device.description || 'No description')}</div>
            <div class="device-meta">
                ${device.last_seen ? 'Last seen: ' + getTimeSince(device.last_seen) : 'Never connected'}
            </div>
        </div>
    `).join('');
}

function selectDevice(deviceId, selectedCard) {
    currentDeviceId = deviceId;

    document.querySelectorAll('.device-card').forEach(card => {
        card.classList.remove('active');
        card.setAttribute('aria-pressed', 'false');
    });

    if (selectedCard) {
        selectedCard.classList.add('active');
        selectedCard.setAttribute('aria-pressed', 'true');
    }

    loadDeviceData(deviceId);

    if (dataRefreshInterval) {
        clearInterval(dataRefreshInterval);
    }
    dataRefreshInterval = setInterval(() => loadDeviceData(deviceId), 10000);
}

async function loadDeviceData(deviceId) {
    const container = document.getElementById('deviceDataContainer');

    if (!container) return;

    showLoading(container);

    try {
        const response = await API.devices.getData(deviceId);

        if (response.success) {
            displayDeviceData(response.data);
        }
    } catch (error) {
        container.innerHTML = `<div class="alert alert-error">Failed to load device data</div>`;
    }
}

function displayDeviceData(data) {
    const container = document.getElementById('deviceDataContainer');

    if (data.data.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon" aria-hidden="true">${emptyIcons.data}</div>
                <h3>No data yet</h3>
                <p>Waiting for data from device...</p>
            </div>
        `;
        return;
    }

    const latestValues = {};
    data.data.forEach(item => {
        if (!latestValues[item.sensor_type]) {
            latestValues[item.sensor_type] = item;
        }
    });

    let html = `
        <div class="card">
            <div class="card-title section-title-centered">Latest readings</div>
            <div class="readings-grid">
                ${Object.values(latestValues).map(item => `
                    <div class="value-card">
                        <div class="value-text">
                            ${escapeHTML(item.sensor_value)}${item.unit ? '<span class="value-unit">' + escapeHTML(item.unit) + '</span>' : ''}
                        </div>
                        <div class="value-label">
                            ${escapeHTML(item.sensor_type.toUpperCase())}
                        </div>
                        <div class="value-updated">
                            Updated ${getTimeSince(item.timestamp)}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div class="charts-grid">
            <div class="card">
                <div class="card-title">
                    <span>Temperature History (°C)</span>
                    <button class="btn btn-secondary btn-sm icon-button refresh-data" aria-label="Refresh temperature data">
                        <span aria-hidden="true">↻</span>
                    </button>
                </div>
                <div class="chart-frame">
                    <canvas id="tempChart"></canvas>
                </div>
            </div>
            <div class="card">
                <div class="card-title">
                    <span>Humidity History (%)</span>
                    <button class="btn btn-secondary btn-sm icon-button refresh-data" aria-label="Refresh humidity data">
                        <span aria-hidden="true">↻</span>
                    </button>
                </div>
                <div class="chart-frame">
                    <canvas id="humidityChart"></canvas>
                </div>
            </div>
        </div>
    `;

    container.innerHTML = html;
    initCharts(data.data);
}

let tempChartInstance = null;
let humidityChartInstance = null;

function formatTimeLabel(dateString) {
    const d = new Date(dateString);
    return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function initCharts(sensorData) {
    const theme = getComputedStyle(document.documentElement);
    const accent = theme.getPropertyValue('--accent').trim();
    const textMuted = theme.getPropertyValue('--text-muted').trim();
    const border = theme.getPropertyValue('--border').trim();
    const surface = theme.getPropertyValue('--surface-strong').trim();
    const textMain = theme.getPropertyValue('--text-main').trim();

    // Reverse the data to show it chronologically (oldest to newest)
    const tempData = sensorData
        .filter(item => item.sensor_type.toLowerCase().includes('temp'))
        .reverse();

    const humidityData = sensorData
        .filter(item => item.sensor_type.toLowerCase().includes('umid') || item.sensor_type.toLowerCase().includes('humid'))
        .reverse();

    if (tempChartInstance) tempChartInstance.destroy();
    if (humidityChartInstance) humidityChartInstance.destroy();

    const tempCanvas = document.getElementById('tempChart');
    if (tempCanvas && tempData.length > 0) {
        const tempCtx = tempCanvas.getContext('2d');
        tempChartInstance = new Chart(tempCtx, {
            type: 'line',
            data: {
                labels: tempData.map(item => formatTimeLabel(item.timestamp)),
                datasets: [{
                    label: 'Temperature (°C)',
                    data: tempData.map(item => parseFloat(item.sensor_value)),
                    borderColor: accent,
                    backgroundColor: 'rgba(86, 105, 216, 0.08)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    pointBackgroundColor: accent,
                    pointBorderColor: surface,
                    pointHoverRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: surface,
                        titleColor: textMain,
                        bodyColor: textMain,
                        borderColor: border,
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 10
                    }
                },
                scales: {
                    x: {
                        grid: { color: border },
                        ticks: { color: textMuted, font: { family: "'Inter', sans-serif", size: 11, weight: '500' } }
                    },
                    y: {
                        grid: { color: border },
                        ticks: { color: textMuted, font: { family: "'Inter', sans-serif", size: 11, weight: '500' } }
                    }
                }
            }
        });
    }

    const humidityCanvas = document.getElementById('humidityChart');
    if (humidityCanvas && humidityData.length > 0) {
        const humidityCtx = humidityCanvas.getContext('2d');
        humidityChartInstance = new Chart(humidityCtx, {
            type: 'line',
            data: {
                labels: humidityData.map(item => formatTimeLabel(item.timestamp)),
                datasets: [{
                    label: 'Humidity (%)',
                    data: humidityData.map(item => parseFloat(item.sensor_value)),
                    borderColor: accent,
                    backgroundColor: 'rgba(86, 105, 216, 0.08)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3,
                    pointBackgroundColor: accent,
                    pointBorderColor: surface,
                    pointHoverRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: surface,
                        titleColor: textMain,
                        bodyColor: textMain,
                        borderColor: border,
                        borderWidth: 1,
                        padding: 10,
                        cornerRadius: 10
                    }
                },
                scales: {
                    x: {
                        grid: { color: border },
                        ticks: { color: textMuted, font: { family: "'Inter', sans-serif", size: 11, weight: '500' } }
                    },
                    y: {
                        grid: { color: border },
                        ticks: { 
                            color: textMuted,
                            stepSize: 0.5,
                            font: { family: "'Inter', sans-serif", size: 11, weight: '500' } 
                        }
                    }
                }
            }
        });
    }
}



function openAddDeviceModal() {
    const modal = document.getElementById('addDeviceModal');
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    // Focus on first input
    setTimeout(() => {
        document.getElementById('newDeviceName').focus();
    }, 100);
}

function closeAddDeviceModal() {
    const modal = document.getElementById('addDeviceModal');
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.getElementById('addDeviceForm').reset();
}

// Close modal when clicking outside
document.addEventListener('DOMContentLoaded', function () {
    loadDevices();

    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('addDeviceBtn').addEventListener('click', openAddDeviceModal);
    document.getElementById('closeModal').addEventListener('click', closeAddDeviceModal);
    document.getElementById('addDeviceForm').addEventListener('submit', handleAddDevice);

    document.getElementById('devicesContainer').addEventListener('click', function (e) {
        const card = e.target.closest('.device-card');
        if (card) {
            selectDevice(Number(card.dataset.deviceId), card);
        }
    });

    document.getElementById('devicesContainer').addEventListener('keydown', function (e) {
        const card = e.target.closest('.device-card');
        if (card && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            selectDevice(Number(card.dataset.deviceId), card);
        }
    });

    document.getElementById('deviceDataContainer').addEventListener('click', function (e) {
        if (e.target.closest('.refresh-data') && currentDeviceId) {
            loadDeviceData(currentDeviceId);
        }
    });

    // Close modal on backdrop click
    document.getElementById('addDeviceModal').addEventListener('click', function (e) {
        if (e.target === this) {
            closeAddDeviceModal();
        }
    });

    // Close modal with ESC key
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            const modal = document.getElementById('addDeviceModal');
            if (modal.classList.contains('active')) {
                closeAddDeviceModal();
            }
        }
    });

    setInterval(loadDevices, 30000);
});

async function handleAddDevice(e) {
    e.preventDefault();

    const deviceName = document.getElementById('newDeviceName').value.trim();
    const deviceType = document.getElementById('newDeviceType').value;
    const description = document.getElementById('newDeviceDescription').value.trim();

    if (!deviceName) {
        showAlert('Please enter a device name', 'error');
        return;
    }

    // Disable form and show loading
    const button = e.target.querySelector('button[type="submit"]');
    const originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span>Creating...</span>';

    try {
        const response = await API.devices.create(deviceName, deviceType, description);

        if (response.success) {
            // Show success with custom styled modal
            showTokenModal(response.data.device_token, deviceName);
            closeAddDeviceModal();
            loadDevices();
        }
    } catch (error) {
        showAlert(error.message || 'Failed to add device', 'error');
        button.disabled = false;
        button.innerHTML = originalText;
    }
}

// Custom token display modal
function showTokenModal(token, deviceName) {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'tokenModalTitle');
    modal.innerHTML = `
        <div class="modal-content modal-wide">
            <div class="modal-header">
                <h2 id="tokenModalTitle" class="modal-title">Device added successfully</h2>
                <button type="button" class="close-modal token-close" aria-label="Close modal">&times;</button>
            </div>
            <div class="token-body">
                <div class="alert alert-success">
                    "${escapeHTML(deviceName)}" has been added to your devices
                </div>
                <p class="token-description">
                    Save this device token for your ESP32 configuration. You won't be able to see it again!
                </p>
                <div class="token-code">
                    ${escapeHTML(token)}
                </div>
            </div>
            <div class="modal-actions">
                <button type="button" class="btn btn-primary token-copy">
                    Copy Token
                </button>
                <button type="button" class="btn btn-secondary token-close">
                    Close
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    modal.querySelectorAll('.token-close').forEach(button => {
        button.addEventListener('click', () => modal.remove());
    });
    modal.querySelector('.token-copy').addEventListener('click', () => {
        navigator.clipboard.writeText(token).then(() => showAlert('Token copied to clipboard!', 'success'));
    });
    modal.querySelector('.token-copy').focus();
}

async function handleLogout() {
    try {
        await API.auth.logout();
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Logout error:', error);
        window.location.href = 'index.html';
    }
}
