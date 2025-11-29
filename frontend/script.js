// Global variables
const API_BASE_URL = 'http://localhost:8000';
let detectionHistory = JSON.parse(localStorage.getItem('detectionHistory')) || [];

// Navigation
document.addEventListener('DOMContentLoaded', function() {
    // Navigation click handlers
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const targetId = this.getAttribute('data-section');
            showSection(targetId);
            
            // Update active state
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // File input handler
    document.getElementById('fileInput').addEventListener('change', handleFileSelect);

    // Modal close handler
    document.getElementById('modalClose').addEventListener('click', closeModal);
    window.addEventListener('click', function(e) {
        const modal = document.getElementById('alertModal');
        if (e.target === modal) {
            closeModal();
        }
    });
    
    // Initialize empty analysis state
    document.getElementById('emptyAnalysis').style.display = 'block';

    // Initialize dashboard
    updateDashboard();
});

function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show target section
    document.getElementById(sectionId).classList.add('active');
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        showSection('detection');
        displayMediaPreview(file);
        analyzeMedia(file);
    }
}

function displayMediaPreview(file) {
    const preview = document.getElementById('mediaPreview');
    const fileType = file.type;

    if (fileType.startsWith('image/')) {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.onload = () => URL.revokeObjectURL(img.src);
        preview.innerHTML = '';
        preview.appendChild(img);
    } else if (fileType.startsWith('video/')) {
        const video = document.createElement('video');
        video.src = URL.createObjectURL(file);
        video.controls = true;
        video.onload = () => URL.revokeObjectURL(video.src);
        preview.innerHTML = '';
        preview.appendChild(video);
    }
    
    // Hide empty analysis state
    document.getElementById('emptyAnalysis').style.display = 'none';
}

async function analyzeMedia(file) {
    const progressContainer = document.getElementById('progressContainer');
    const resultContainer = document.getElementById('resultContainer');
    const progressFill = document.getElementById('progressFill');

    // Show progress
    progressContainer.style.display = 'block';
    resultContainer.style.display = 'none';

    // Animate progress bar
    let progress = 0;
    const progressInterval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 90) progress = 90;
        progressFill.style.width = progress + '%';
    }, 200);

    try {
        const startTime = Date.now();
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${API_BASE_URL}/predict`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        const endTime = Date.now();
        const analysisTime = (endTime - startTime) / 1000;

        // Complete progress
        clearInterval(progressInterval);
        progressFill.style.width = '100%';

        setTimeout(() => {
            displayResult(result, analysisTime);
            saveToHistory(result, file.name, analysisTime);
        }, 500);

    } catch (error) {
        clearInterval(progressInterval);
        showAlert('Error analyzing media: ' + error.message, 'error');
        progressContainer.style.display = 'none';
    }
}

function displayResult(result, analysisTime) {
    const progressContainer = document.getElementById('progressContainer');
    const resultContainer = document.getElementById('resultContainer');
    const resultTitle = document.getElementById('resultTitle');
    const resultIcon = document.getElementById('resultIcon');
    const confidenceFill = document.getElementById('confidenceFill');
    const confidenceText = document.getElementById('confidenceText');
    const resultMessage = document.getElementById('resultMessage');

    progressContainer.style.display = 'none';
    resultContainer.style.display = 'block';

    const isDeepfake = result.prediction === 'Deepfake';
    const confidence = result.confidence * 100;

    if (isDeepfake) {
        resultTitle.textContent = 'Deepfake Detected';
        resultIcon.textContent = 'warning';
        resultIcon.className = 'material-icons result-icon warning';
    } else {
        resultTitle.textContent = 'Content Appears Authentic';
        resultIcon.textContent = 'check_circle';
        resultIcon.className = 'material-icons result-icon success';
    }

    confidenceFill.style.width = confidence + '%';
    confidenceFill.className = `confidence-fill ${confidence > 70 && isDeepfake ? 'high' : ''}`;
    confidenceText.textContent = Math.round(confidence) + '%';

    resultMessage.textContent = `${result.message} Analysis completed in ${analysisTime.toFixed(1)}s`;

    // Show alert popup
    const alertType = isDeepfake && confidence > 70 ? 'warning' : 'success';
    const alertMessage = isDeepfake 
        ? `Potential deepfake content detected with ${Math.round(confidence)}% confidence`
        : `Content appears authentic with ${Math.round(confidence)}% confidence`;
    
    showAlert(alertMessage, alertType);
}

function saveToHistory(result, filename, analysisTime) {
    const historyItem = {
        timestamp: new Date().toISOString(),
        filename: filename,
        prediction: result.prediction,
        confidence: result.confidence,
        analysisTime: analysisTime
    };

    detectionHistory.unshift(historyItem);
    if (detectionHistory.length > 50) {
        detectionHistory = detectionHistory.slice(0, 50);
    }

    localStorage.setItem('detectionHistory', JSON.stringify(detectionHistory));
    updateDashboard();
}

function updateDashboard() {
    const recentDetections = document.getElementById('recentDetections');
    const avgTime = document.getElementById('avgTime');

    recentDetections.textContent = detectionHistory.length;

    if (detectionHistory.length > 0) {
        const totalTime = detectionHistory.reduce((sum, item) => sum + item.analysisTime, 0);
        avgTime.textContent = (totalTime / detectionHistory.length).toFixed(1) + 's';
    }

    // Simple chart using canvas
    drawChart();
}

function drawChart() {
    const canvas = document.getElementById('detectionChart');
    const ctx = canvas.getContext('2d');
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (detectionHistory.length === 0) {
        ctx.fillStyle = '#666';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No detection data yet', canvas.width / 2, canvas.height / 2);
        return;
    }

    // Simple bar chart of recent detections
    const recentData = detectionHistory.slice(0, 10).reverse();
    const barWidth = canvas.width / recentData.length;
    const maxHeight = canvas.height - 40;

    recentData.forEach((item, index) => {
        const barHeight = (item.confidence * maxHeight);
        const x = index * barWidth;
        const y = canvas.height - barHeight - 20;

        // Bar color based on prediction
        ctx.fillStyle = item.prediction === 'Deepfake' ? '#dc3545' : '#28a745';
        ctx.fillRect(x + 5, y, barWidth - 10, barHeight);

        // Label
        ctx.fillStyle = '#333';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(
            Math.round(item.confidence * 100) + '%',
            x + barWidth / 2,
            canvas.height - 5
        );
    });
}

async function analyzeFromUrl() {
    const urlInput = document.getElementById('urlInput');
    const url = urlInput.value.trim();

    if (!url) {
        showAlert('Please enter a valid URL', 'error');
        return;
    }

    try {
        // For demo purposes, we'll show a placeholder
        showAlert('URL analysis feature coming soon!', 'info');
    } catch (error) {
        showAlert('Error analyzing URL: ' + error.message, 'error');
    }
}

function showAlert(message, type = 'info') {
    const modal = document.getElementById('alertModal');
    const modalIcon = document.getElementById('modalIcon');
    const alertContent = document.getElementById('alertContent');

    // Update modal icon
    modalIcon.className = `material-icons modal-icon ${type}`;
    
    const iconMap = {
        'success': 'check_circle',
        'warning': 'warning',
        'error': 'error',
        'info': 'info'
    };
    
    modalIcon.textContent = iconMap[type] || 'info';
    
    alertContent.innerHTML = `<p style="font-size: 16px; margin: 0; color: var(--aws-gray-700);">${message}</p>`;

    modal.style.display = 'block';

    // Auto close after 4 seconds for success/info
    if (type === 'success' || type === 'info') {
        setTimeout(closeModal, 4000);
    }
}

function closeModal() {
    document.getElementById('alertModal').style.display = 'none';
}