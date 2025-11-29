// Popup script for displaying scan results and history
let isScanning = false;

document.addEventListener('DOMContentLoaded', async function() {
    await loadStats();
    await loadHistory();
    setupEventListeners();
    checkPermissions();
});

async function loadStats() {
    try {
        const { scanHistory = [] } = await chrome.storage.local.get(['scanHistory']);
        
        const totalScans = scanHistory.length;
        const deepfakesFound = scanHistory.filter(item => item.prediction === 'Deepfake').length;
        
        document.getElementById('totalScans').textContent = totalScans;
        document.getElementById('deepfakesFound').textContent = deepfakesFound;
        
        // Update status
        const statusDot = document.getElementById('statusDot');
        const statusText = document.getElementById('statusText');
        
        // Update status based on scanning state
        if (!isScanning) {
            updateStatus('Ready to Scan', 'check', '');
        }
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadHistory() {
    try {
        const { scanHistory = [] } = await chrome.storage.local.get(['scanHistory']);
        const historyContainer = document.getElementById('historyContainer');
        
        if (scanHistory.length === 0) {
            historyContainer.innerHTML = `
                <div class="no-history">
                    <div class="material-icons">pending</div>
                    No scans yet
                </div>
            `;
            return;
        }
        
        // Show last 5 scans
        const recentScans = scanHistory.slice(0, 5);
        
        historyContainer.innerHTML = recentScans.map(item => {
            const date = new Date(item.timestamp);
            const timeStr = date.toLocaleTimeString();
            const confidence = Math.round(item.confidence * 100);
            const domain = extractDomain(item.url);
            const resultIcon = item.prediction === 'Deepfake' ? 'warning' : 'check_circle';
            
            return `
                <div class="history-item">
                    <div class="result ${item.prediction.toLowerCase()}">
                        <span class="material-icons">${resultIcon}</span>
                        ${item.prediction}
                    </div>
                    <div class="details">
                        ${confidence}% confidence • ${domain} • ${timeStr}
                    </div>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

function extractDomain(url) {
    try {
        const domain = new URL(url).hostname;
        return domain.replace('www.', '');
    } catch {
        return 'Unknown';
    }
}

async function checkPermissions() {
    try {
        const hasPermission = await chrome.permissions.contains({
            permissions: ['desktopCapture']
        });
        
        if (!hasPermission) {
            await requestScreenPermission();
        }
    } catch (error) {
        console.error('Permission check failed:', error);
    }
}

async function requestScreenPermission() {
    try {
        const granted = await chrome.permissions.request({
            permissions: ['desktopCapture']
        });
        
        if (!granted) {
            updateStatus('Permission Required', 'close', 'inactive');
        }
    } catch (error) {
        console.error('Permission request failed:', error);
    }
}

function updateStatus(text, icon, className = '') {
    const statusText = document.getElementById('statusText');
    const statusDot = document.getElementById('statusDot');
    const statusIcon = statusDot.querySelector('.material-icons');
    
    statusText.textContent = text;
    statusIcon.textContent = icon;
    statusDot.className = `status-icon ${className}`;
}

function setupEventListeners() {
    // Start scanning button
    document.getElementById('startScanning').addEventListener('click', async function() {
        if (isScanning) {
            stopScanning();
        } else {
            await startScanning();
        }
    });
    
    // Settings button
    document.getElementById('settingsBtn').addEventListener('click', function() {
        chrome.runtime.openOptionsPage();
    });
    
    // Clear history button
    document.getElementById('clearHistory').addEventListener('click', async function() {
        try {
            await chrome.storage.local.set({ scanHistory: [] });
            await loadStats();
            await loadHistory();
        } catch (error) {
            console.error('Error clearing history:', error);
        }
    });
    
    // Open dashboard button
    document.getElementById('openDashboard').addEventListener('click', async function() {
        const settings = await chrome.storage.sync.get({
            frontendUrl: 'http://localhost:3000'
        });
        chrome.tabs.create({ url: settings.frontendUrl });
    });
}

async function startScanning() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (tab.url.startsWith('chrome://') || tab.url.startsWith('about:')) {
            updateStatus('Cannot scan this page', 'error', 'inactive');
            return;
        }
        
        // Inject content script
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
        });
        
        isScanning = true;
        updateScanButton();
        updateStatus('Scanning Active', 'visibility', '');
        
    } catch (error) {
        console.error('Failed to start scanning:', error);
        updateStatus('Scan Failed', 'error', 'inactive');
    }
}

function stopScanning() {
    isScanning = false;
    updateScanButton();
    updateStatus('Ready to Scan', 'check', '');
}

function updateScanButton() {
    const button = document.getElementById('startScanning');
    const icon = button.querySelector('.material-icons');
    
    if (isScanning) {
        button.innerHTML = '<span class="material-icons">stop</span>Stop Scanning';
        button.classList.add('scanning');
    } else {
        button.innerHTML = '<span class="material-icons">play_arrow</span>Start Scanning';
        button.classList.remove('scanning');
    }
}

// Refresh data every few seconds when popup is open
setInterval(async function() {
    await loadStats();
    await loadHistory();
}, 3000);