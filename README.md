# 합격하나 - ESG 행동 기반 통합 혜택 플랫폼

대중교통 이용, 봉사, 절전 같은 ESG 실천을 점수로 바꿔 은행, 카드, 증권 혜택으로 돌려주는 서비스의 프로토타입입니다.
**하나 청년 금융인재 양성 프로젝트 본선**에 진출했습니다. (2026.03 - 2026.04, 5인 팀, 팀장 · 백엔드 담당)

![서비스 화면](docs/screens.png)

## 주요 기능
- **ESG 점수와 등급**: 활동 데이터를 AI 서버로 보내 등급을 받고 화면에 반영
- **이상 행동 감지**: 비정상적인 활동 패턴을 먼저 걸러 혜택을 제한 (Isolation Forest)
- **등급 예측**: 정상 사용자의 ESG 등급을 분류 (XGBoost)
- **활동 기록과 혜택 조회**: 활동을 저장하고 등급별 은행, 카드, 증권 혜택을 제공
- **대체 계산**: AI 서버가 응답하지 않으면 백엔드의 기본 계산식으로 점수를 산출

## 시스템 구성
```
[화면: HTML/JS] ── [백엔드: Express :8000] ── [MongoDB]
                            │
                   [AI 서버: FastAPI :8001]
```

| 폴더 | 내용 | 기술 |
|---|---|---|
| `frontend/` | 모바일 화면 프로토타입 | HTML, CSS, JavaScript |
| `backend/` | 회원, ESG 분석, 활동, 혜택 API | Node.js 20, Express, Mongoose, Docker |
| `ai-server/` | 이상 행동 감지와 등급 예측 API, 학습된 모델 | Python, FastAPI, scikit-learn, XGBoost |

## 실행 방법
```bash
# 1. AI 서버 (포트 8001)
cd ai-server
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001

# 2. 백엔드와 MongoDB (포트 8000)
cd backend
cp .env.example .env
docker compose up --build
docker compose exec backend npm run seed    # 등급별 혜택 데이터 저장

# 3. 화면: frontend/index.html 을 브라우저로 열기
```
`backend/api-test.http`의 3번(피처 저장)과 9~11번(활동 추가) 요청을 보낸 뒤 화면의 "내 ESG 등급 조회하기" 버튼을 누르면 결과가 바뀝니다.

## API
| 메서드 | 경로 | 내용 |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | 회원가입, 로그인 |
| POST | `/esg/features` | 사용자 ESG 데이터 저장 |
| POST | `/esg/analyze/:user_id` | AI 분석 실행 |
| GET | `/esg/result/:user_id` | 분석 결과 조회 |
| POST | `/esg/activities` | 활동 추가 |
| GET | `/esg/activities/:user_id` | 활동 조회 |
| GET | `/benefits/:grade`, `/benefits/user/:user_id` | 혜택 조회 |

## 알아둘 점
- 공모전용 프로토타입이며 하나금융그룹의 공식 서비스가 아닙니다. 화면의 이름, 점수, 혜택은 모두 가상입니다.
- AI 서버는 등급만 예측합니다. 분석에 성공했을 때 화면에 나오는 세부 점수(95, 90, 90, 100)는 시연용 고정값입니다.
- 로그인은 비밀번호 확인까지만 구현했고, 토큰 인증은 없습니다.
