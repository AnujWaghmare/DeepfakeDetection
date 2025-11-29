# 🔍 Deepfake Detection Platform

A complete AI-powered deepfake detection platform with web interface, REST API, and browser extension for real-time media analysis.

## 🌟 Features

- **Web Interface**: Upload and analyze images/videos with confidence scores
- **REST API**: FastAPI backend with EfficientNetB0 model integration
- **Browser Extension**: Real-time deepfake detection on web pages
- **Cloud Ready**: Docker containerization for Azure/AWS deployment
- **Real-time Analysis**: Face detection and preprocessing pipeline

## 🏗️ Architecture

```
├── frontend/          # HTML5/CSS3/JS web interface
├── backend/           # FastAPI Python application
├── extension/         # Chrome/Edge browser extension
├── deployment/        # Docker and cloud deployment configs
└── models/           # AI model files (add your trained model here)
```

## 🚀 Quick Start

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

### 2. Frontend Setup

Open `frontend/index.html` in your browser or serve with a local server:

```bash
cd frontend
python -m http.server 3000
```

### 3. Browser Extension Setup

1. Open Chrome/Edge and go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" and select the `extension/` folder
4. The extension will appear in your toolbar

## 📡 API Endpoints

### POST /predict
Analyze uploaded image or video for deepfake content.

**Request:**
```bash
curl -X POST "http://localhost:8000/predict" \
     -H "Content-Type: multipart/form-data" \
     -F "file=@your_image.jpg"
```

**Response:**
```json
{
  "prediction": "Deepfake",
  "confidence": 0.92,
  "message": "Analysis complete. Content appears to be deepfake."
}
```

### GET /health
Check API health status.

**Response:**
```json
{
  "status": "healthy",
  "message": "Deepfake Detection API is running"
}
```

## 🤖 Model Integration

### Adding Your Trained Model

1. Train your EfficientNetB0 model on Forensic++ dataset
2. Save the model as `.h5` or `.pkl` file
3. Place the model file in `backend/models/` directory
4. Update the model loading code in `backend/main.py`:

```python
def load_model():
    global model
    try:
        model = tf.keras.models.load_model('models/your_model.h5')
        # or for pickle files:
        # with open('models/your_model.pkl', 'rb') as f:
        #     model = pickle.load(f)
        return True
    except Exception as e:
        print(f"Error loading model: {e}")
        return False
```

### Model Requirements

- **Architecture**: EfficientNetB0
- **Input Size**: 224x224 RGB images
- **Output**: Binary classification (0=Real, 1=Deepfake)
- **Training Data**: Forensic++ dataset recommended
- **Format**: TensorFlow/Keras (.h5) or Pickle (.pkl)

## 🌐 Cloud Deployment

### Azure App Service

1. Create an Azure App Service instance
2. Set up GitHub Actions with the provided workflow:
   ```bash
   cp deployment/azure-deploy.yml .github/workflows/
   ```
3. Configure secrets in GitHub repository settings
4. Push to main branch to trigger deployment

### AWS EC2

1. Launch an EC2 instance with GPU support (optional)
2. Install Docker and clone the repository
3. Run the deployment script:
   ```bash
   chmod +x deployment/aws-deploy.sh
   ./deployment/aws-deploy.sh
   ```

### Docker Deployment

```bash
# Build image
docker build -t deepfake-detector -f deployment/Dockerfile .

# Run container
docker run -d -p 8000:8000 --name deepfake-api deepfake-detector
```

## 🔧 Configuration

### Frontend Configuration

Update API endpoint in `frontend/script.js`:
```javascript
const API_BASE_URL = 'https://your-api-domain.com';
```

### Extension Configuration

Update API endpoint in `extension/background.js`:
```javascript
const API_BASE_URL = 'https://your-api-domain.com';
```

### CORS Configuration

The backend is configured to allow all origins for development. For production, update CORS settings in `backend/main.py`:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend-domain.com"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
```

## 🧪 Testing

### Backend Testing

```bash
cd backend
python -m pytest tests/
```

### Frontend Testing

Open `frontend/index.html` and test:
1. File upload functionality
2. API communication
3. Result display
4. Responsive design

### Extension Testing

1. Load extension in developer mode
2. Visit YouTube or other video sites
3. Play videos and check for notifications
4. Verify popup shows scan history

## 📊 Performance Optimization

### Model Optimization

- Use TensorFlow Lite for faster inference
- Implement model quantization
- Consider ONNX Runtime for cross-platform deployment

### API Optimization

- Implement request caching
- Add rate limiting
- Use async processing for large files
- Implement batch processing

### Extension Optimization

- Limit scan frequency to reduce CPU usage
- Implement frame sampling for videos
- Use Web Workers for heavy processing

## 🔒 Security Considerations

- Validate all file uploads
- Implement rate limiting
- Use HTTPS in production
- Sanitize user inputs
- Implement proper error handling

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Forensic++ dataset creators
- EfficientNet paper authors
- FastAPI and TensorFlow communities

## 📞 Support

For issues and questions:
1. Check the GitHub Issues page
2. Review the documentation
3. Contact the development team

---

**⚠️ Important Notes:**
- This is a detection tool, not a prevention system
- Results should be interpreted with human judgment
- Regular model updates are recommended
- Consider ethical implications of deepfake detection