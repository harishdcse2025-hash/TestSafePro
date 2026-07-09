from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import os
import requests
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="CodeGuardian AI Vision Engine")

NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
NVIDIA_API_URL = "https://ai.api.nvidia.com/v1/chat/completions" # Adjust based on specific NIM model

class FrameData(BaseModel):
    candidate_id: str
    base64_image: str
    timestamp: str

@app.get("/")
def health_check():
    return {"status": "ok", "service": "CodeGuardian AI Engine"}

@app.post("/analyze_frame")
async def analyze_frame(data: FrameData):
    if not NVIDIA_API_KEY:
        raise HTTPException(status_code=500, detail="NVIDIA_API_KEY is not configured")

    # In a real implementation, we'd send the base64 image to an NVIDIA Vision model
    # (e.g., nvail-nemotron-vision) to detect anomalies (phones, multiple people, looking away).
    
    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Content-Type": "application/json"
    }

    # Dummy prompt for vision model
    payload = {
        "model": "nvidia/nemotron-4-340b-instruct", # Hypothetical or actual vision model name
        "messages": [
            {
                "role": "user",
                "content": "Analyze this webcam frame of an exam candidate. Do you see a phone? Are there multiple people?"
                # + base64 image attachment logic
            }
        ],
        "max_tokens": 100
    }

    try:
        # response = requests.post(NVIDIA_API_URL, headers=headers, json=payload)
        # result = response.json()
        
        # Mocking the AI result to save your API credits during development:
        mock_analysis = {
            "candidate_id": data.candidate_id,
            "timestamp": data.timestamp,
            "risk_score": 15, # 0-100
            "flags": ["Looking at screen"],
            "raw_analysis": "The candidate appears to be focusing normally."
        }
        
        return mock_analysis
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
