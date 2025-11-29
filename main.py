# Main entry point - redirects to backend implementation
# Run the backend server with: python backend/main.py
# Or use: uvicorn backend.main:app --reload

from fastapi import FastAPI
from fastapi.responses import RedirectResponse

app = FastAPI(title="Deepfake Detection Platform")

@app.get("/")
async def root():
    return {
        "message": "Deepfake Detection Platform",
        "status": "Please use the backend server at /backend/main.py",
        "frontend": "Open frontend/index.html for the web interface",
        "api_docs": "/docs for API documentation"
    }

@app.get("/docs-redirect")
async def docs_redirect():
    return RedirectResponse(url="/docs")

if __name__ == "__main__":
    import uvicorn
    print("🔍 Deepfake Detection Platform")
    print("📁 Frontend: Open frontend/index.html")
    print("🚀 Backend: Run 'python backend/main.py'")
    print("🧩 Extension: Load extension/ folder in Chrome")
    uvicorn.run(app, host="0.0.0.0", port=8000)
