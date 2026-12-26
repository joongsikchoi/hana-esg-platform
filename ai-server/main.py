from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path

import joblib
import pandas as pd

BASE = Path(__file__).resolve().parent

app = FastAPI(title="하나 ESG AI 분석 서버")

# HTML, Node.js 연결
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. 학습시켜둔 AI 모델 불러오기 
# (주의: .joblib 파일 3개가 main.py와 같은 폴더에 있어야 됨!)
try:
    iso_forest = joblib.load(BASE / 'esg_abuser_detector.joblib')
    xgb_model = joblib.load(BASE / 'esg_tier_classifier.joblib')
    le = joblib.load(BASE / 'esg_label_encoder.joblib')
    print("AI 모델 로딩 완료")
except Exception as e:
    print(f"모델을 불러올 수 없습니다. 파일 위치를 확인해주세요: {e}")

# 2. Node.js에서 날아올 데이터 형식 정의 (어떤 데이터를 받을지 규칙 정하기)
class UserData(BaseModel):
    continuous_months: int
    eco_purchase_amt: int
    transit_usage_cnt: int
    volunteer_hours: int
    micro_payment_cnt: int
    refund_abuse_cnt: int

# 3. 데이터 분석을 수행하는 API 창구 만들기 (/analyze_esg_tier)
@app.post("/analyze_esg_tier")
def analyze_tier(data: UserData):
    # 받은 데이터를 AI가 읽을 수 있는 표(DataFrame)로 변환
    df = pd.DataFrame([data.model_dump()])
    
    # [1단계] 
    anomaly_score = iso_forest.predict(df)[0]
    if anomaly_score == -1:
        return {
            "status": "Abuse", 
            "message": "비정상적인 활동 패턴이 감지되었습니다.", 
            "predicted_tier": "Bronze",
            "financial_benefit": "혜택 적용 불가 (어뷰징 감지)"
        }
    
    # [2단계] 정상 유저 ESG 등급 판정
    pred_idx = xgb_model.predict(df)[0]
    pred_tier = le.inverse_transform([pred_idx])[0] # 숫자를 다시 Gold, Silver 등으로 변환
    
    # 등급별 혜택 텍스트 매칭 (임시 텍스트)
    benefit_text = "기본 혜택이 적용됩니다."
    if pred_tier == 'Gold':
        benefit_text = "금리 0.5%p 우대 및 모든 수수료 면제 혜택!"
    elif pred_tier == 'Silver':
        benefit_text = "금리 0.3%p 우대 및 3% 캐시백 적용 중!"
        
    # 결과 보내주기
    return {
        "status": "Success", 
        "predicted_tier": pred_tier,
        "financial_benefit": benefit_text
    }
