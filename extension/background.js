// Background script for API calls and notifications
const API_BASE_URL = 'http://localhost:8000';

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeFrame') {
    analyzeFrame(request.frameData)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
});

async function analyzeFrame(frameDataUrl) {
  try {
    // Convert data URL to blob
    const response = await fetch(frameDataUrl);
    const blob = await response.blob();
    
    // Create form data
    const formData = new FormData();
    formData.append('file', blob, 'frame.jpg');
    
    // Send to API
    const apiResponse = await fetch(`${API_BASE_URL}/predict`, {
      method: 'POST',
      body: formData
    });
    
    if (!apiResponse.ok) {
      throw new Error(`API error: ${apiResponse.status}`);
    }
    
    const result = await apiResponse.json();
    
    // Store result
    await storeResult(result);
    
    return result;
  } catch (error) {
    console.error('Frame analysis error:', error);
    throw error;
  }
}

async function storeResult(result) {
  try {
    const { scanHistory = [] } = await chrome.storage.local.get(['scanHistory']);
    
    const newResult = {
      timestamp: Date.now(),
      prediction: result.prediction,
      confidence: result.confidence,
      url: await getCurrentTabUrl()
    };
    
    scanHistory.unshift(newResult);
    
    // Keep only last 100 results
    if (scanHistory.length > 100) {
      scanHistory.splice(100);
    }
    
    await chrome.storage.local.set({ scanHistory });
  } catch (error) {
    console.error('Error storing result:', error);
  }
}

async function getCurrentTabUrl() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab?.url || 'unknown';
  } catch {
    return 'unknown';
  }
}

// Show notification for high-confidence deepfakes
function showDeepfakeNotification(confidence) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: 'Deepfake Detected!',
    message: `⚠️ Potential deepfake content detected (${Math.round(confidence * 100)}% confidence)`
  });
}