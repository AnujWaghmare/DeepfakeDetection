// Injected when the user clicks "Find Videos on Page"
if (!window.deepfakeFinderInitialized) {
    window.deepfakeFinderInitialized = true;

    class DeepfakeVideoFinder {
        constructor() {
            this.injectStyles();
            this.discoverVideos();

            // Watch for new videos being added to the page later
            const observer = new MutationObserver((mutations) => {
                for (const mutation of mutations) {
                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === 1) { // Element node
                            if (node.tagName === 'VIDEO') {
                                this.wrapAndAddButton(node);
                            } else {
                                node.querySelectorAll('video').forEach(video => this.wrapAndAddButton(video));
                            }
                        }
                    }
                }
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }

        discoverVideos() {
            const videos = document.querySelectorAll('video');
            if (videos.length === 0) {
                this.showTemporaryMessage('No videos found on this page.');
                return;
            }
            videos.forEach(video => this.wrapAndAddButton(video));
        }

        wrapAndAddButton(video) {
            // Avoid adding a button if one already exists
            if (video.closest('.deepfake-video-wrapper')) {
                return;
            }

            const wrapper = document.createElement('div');
            wrapper.className = 'deepfake-video-wrapper';
            
            // Wrap the video
            video.parentNode.insertBefore(wrapper, video);
            wrapper.appendChild(video);

            const scanButton = document.createElement('button');
            scanButton.className = 'deepfake-scan-btn';
            scanButton.innerHTML = '<span>🔍</span> Scan Video';
            wrapper.appendChild(scanButton);

            scanButton.addEventListener('click', () => this.handleScanClick(video, scanButton));
        }

        async handleScanClick(video, button) {
            if (button.classList.contains('scanning') || button.classList.contains('result')) {
                return; // Already scanning or showing a result
            }

            button.classList.add('scanning');
            button.innerHTML = '<div class="deepfake-spinner"></div>Scanning...';

            try {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const frameData = canvas.toDataURL('image/jpeg', 0.8);

                const response = await chrome.runtime.sendMessage({ action: 'analyzeFrame', frameData });

                if (response && response.success) {
                    this.showResult(button, response.result);
                } else {
                    throw new Error(response.error || 'Analysis failed');
                }

            } catch (error) {
                console.error('Deepfake Detector: Scan error:', error);
                this.showResult(button, { error: 'Scan Failed' });
            }
        }

        showResult(button, result) {
            button.classList.remove('scanning');
            button.classList.add('result');

            let message = '';
            if (result.error) {
                button.classList.add('error');
                message = `❌ ${result.error}`;
            } else {
                const isDeepfake = result.prediction === 'Deepfake';
                const confidence = Math.round(result.confidence * 100);
                if (isDeepfake) {
                    button.classList.add('fake');
                    message = `⚠️ Deepfake (${confidence}%)`;
                } else {
                    button.classList.add('real');
                    // Use 100-confidence for "real" score
                    const realConfidence = 100 - confidence;
                    message = `✅ Real (${realConfidence}%)`;
                }
            }
            button.innerHTML = message;
            
            // Notify popup to refresh its data
            chrome.runtime.sendMessage({ action: 'refreshPopup' });

            // Revert button to original state after a delay
            setTimeout(() => {
                button.className = 'deepfake-scan-btn';
                button.innerHTML = '<span>🔍</span> Scan Video';
            }, 7000);
        }
        
        showTemporaryMessage(text) {
            const msg = document.createElement('div');
            msg.className = 'deepfake-temp-message';
            msg.textContent = text;
            document.body.appendChild(msg);
            setTimeout(() => msg.remove(), 3000);
        }

        injectStyles() {
            const styleId = 'deepfake-detector-styles';
            if (document.getElementById(styleId)) return;

            const style = document.createElement('style');
            style.id = styleId;
            style.textContent = `
                .deepfake-video-wrapper {
                    position: relative;
                    display: inline-block; /* Or block, depending on video's display */
                    line-height: 0; /* Fixes extra space under video */
                }
                .deepfake-scan-btn {
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    z-index: 9999;
                    background: rgba(0, 0, 0, 0.7);
                    color: white;
                    border: 1px solid rgba(255, 255, 255, 0.5);
                    border-radius: 6px;
                    padding: 6px 12px;
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    opacity: 0;
                    transition: opacity 0.2s ease-in-out;
                    backdrop-filter: blur(5px);
                }
                .deepfake-video-wrapper:hover .deepfake-scan-btn {
                    opacity: 1;
                }
                .deepfake-scan-btn.scanning, .deepfake-scan-btn.result {
                    opacity: 1 !important;
                }
                .deepfake-scan-btn.real {
                    background: #28a745;
                    border-color: #28a745;
                }
                .deepfake-scan-btn.fake {
                    background: #dc3545;
                    border-color: #dc3545;
                }
                .deepfake-scan-btn.error {
                    background: #ffc107;
                    color: black;
                    border-color: #ffc107;
                }
                .deepfake-spinner {
                    width: 14px;
                    height: 14px;
                    border: 2px solid rgba(255,255,255,0.3);
                    border-top-color: white;
                    border-radius: 50%;
                    animation: deepfake-spin 0.8s linear infinite;
                }
                @keyframes deepfake-spin {
                    to { transform: rotate(360deg); }
                }
                .deepfake-temp-message {
                    position: fixed;
                    top: 20px;
                    left: 50%;
                    transform: translateX(-50%);
                    background: rgba(0,0,0,0.8);
                    color: white;
                    padding: 10px 20px;
                    border-radius: 8px;
                    z-index: 10001;
                    font-family: sans-serif;
                    font-size: 14px;
                }
            `;
            document.head.appendChild(style);
        }
    }

    new DeepfakeVideoFinder();
}
