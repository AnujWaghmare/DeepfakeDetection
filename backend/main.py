from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
import tensorflow as tf
import os
import random

app = FastAPI(title="Deepfake Detection API", version="1.0.0")

# Enable CORS for browser extension and frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model variable
model = None
face_cascade = None

def load_model():
    """Load the trained model from a .h5 file"""
    global model
    model_path = 'deepfake_model.h5'
    if not os.path.exists(model_path):
        print("--- WARNING: Model file not found. The API will use mock predictions. ---")
        print(f"--- To enable real predictions, place your model at '{os.path.abspath(model_path)}' ---")
        return False
    try:
        model = tf.keras.models.load_model(model_path)
        print(f"Successfully loaded model from '{model_path}'")
        return True
    except Exception as e:
        print(f"--- ERROR: Failed to load model. The API will use mock predictions. Error: {e} ---")
        return False

def load_face_detector():

    global face_cascade
    try:
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        return True
    except Exception as e:
        print(f"Error loading face detector: {e}")
        return False

def preprocess_image(image_array, target_size=(224, 224)):
    """Preprocess image for model prediction"""
    image = cv2.resize(image_array, target_size)
    image = image.astype(np.float32) / 255.0
    image = np.expand_dims(image, axis=0)
    return image

def detect_face(image_array):
    """Detect and crop face from image"""
    if face_cascade is None:
        return image_array
    gray = cv2.cvtColor(image_array, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.1, 4)
    if len(faces) > 0:
        face = max(faces, key=lambda x: x[2] * x[3])
        x, y, w, h = face
        face_crop = image_array[y:y+h, x:x+w]
        return face_crop
    return image_array

@app.on_event("startup")
async def startup_event():
    """Initialize model and face detector on startup"""
    load_model()
    load_face_detector()

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    if model is None:
        return {"status": "healthy_mock_mode", "message": "API is running in mock mode. No model loaded."}
    return {"status": "healthy_model_loaded", "message": "API is running and model is loaded."}

@app.post("/predict")
async def predict_deepfake(file: UploadFile = File(...)):
    """Predict if uploaded image/video contains deepfake"""
    try:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        
        if file.content_type.startswith('image/'):
            image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if image is None:
                raise HTTPException(status_code=400, detail="Invalid image file")
            face_image = detect_face(image)
            processed_image = preprocess_image(face_image)
            
        elif file.content_type.startswith('video/'):
            temp_file = f"temp_{file.filename}"
            with open(temp_file, "wb") as f:
                f.write(contents)
            
            cap = cv2.VideoCapture(temp_file)
            ret, frame = cap.read()
            cap.release()
            os.remove(temp_file)
            
            if not ret:
                raise HTTPException(status_code=400, detail="Could not read video frame")
            
            face_image = detect_face(frame)
            processed_image = preprocess_image(face_image)
            
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.content_type}")

        if model is None:
            print("--- Returning a mock prediction because no model is loaded. ---")
            confidence = random.uniform(0.1, 0.99)
            prediction = "Deepfake" if confidence > 0.5 else "Real"
        else:
            prediction_prob = model.predict(processed_image)[0][0]
            confidence = float(prediction_prob)
            prediction = "Deepfake" if confidence > 0.5 else "Real"
        
        return {
            "prediction": prediction,
            "confidence": round(confidence, 2),
            "message": f"Analysis complete. Content appears to be {prediction.lower()}."
        }
            
    except Exception as e:
        print(f"--- An error occurred during prediction: {e} ---")
        raise HTTPException(status_code=500, detail=f"An error occurred during prediction: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)