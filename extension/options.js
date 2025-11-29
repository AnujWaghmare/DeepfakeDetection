// Options page script
document.addEventListener('DOMContentLoaded', async function() {
    await loadSettings();
    setupEventListeners();
});

async function loadSettings() {
    const settings = await chrome.storage.sync.get({
        apiEndpoint: 'http://localhost:8000',
        scanInterval: 5,
        frontendUrl: 'http://localhost:3000'
    });
    
    document.getElementById('apiEndpoint').value = settings.apiEndpoint;
    document.getElementById('scanInterval').value = settings.scanInterval;
    document.getElementById('frontendUrl').value = settings.frontendUrl;
}

function setupEventListeners() {
    document.getElementById('saveSettings').addEventListener('click', async function() {
        const apiEndpoint = document.getElementById('apiEndpoint').value;
        const scanInterval = parseInt(document.getElementById('scanInterval').value);
        const frontendUrl = document.getElementById('frontendUrl').value;
        
        await chrome.storage.sync.set({
            apiEndpoint: apiEndpoint,
            scanInterval: scanInterval,
            frontendUrl: frontendUrl
        });
        
        // Show success message
        const button = this;
        const originalText = button.textContent;
        button.textContent = 'Saved!';
        button.style.background = '#16A085';
        
        setTimeout(() => {
            button.textContent = originalText;
            button.style.background = '';
        }, 2000);
    });
}