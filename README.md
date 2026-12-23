# 🔥 일월성신(日月星神) : 현묵 사주 — 초정밀 사주 HARD ROAST

**지름신 스튜디오 (COMMUTE STUDIO)**의 공식 타이틀로, 해·달·별의 천기(일월성신)를 읽는 오차 0분 천문 만세력과 정통 명리학(자평진전·적천수·궁통보감), 현대 실전 명리를 결합한 **초정밀 사주 팩트폭격 모바일·웹 앱**입니다.

## 📲 바로 다운로드 & 실행 (v3.9.0 — 광고제거 1회 결제 Google Play Billing 탑재 · 하이브리드 AdMob · Groq 120B AI)
- **🏪 Google Play 스토어 업로드용(`.aab`) 원클릭 다운로드:** [hyunmuk-saju-roast.aab (v3.9.0)](https://github.com/poloya6875/sajuai/releases/download/v3.9.0/hyunmuk-saju-roast.aab)
- **📦 안드로이드 앱(`.apk`) 원클릭 다운로드:** [hyunmuk-saju-roast.apk (v3.9.0)](https://github.com/poloya6875/sajuai/releases/download/v3.9.0/hyunmuk-saju-roast.apk)
- **🏷️ GitHub 릴리즈 페이지:** https://github.com/poloya6875/sajuai/releases/tag/v3.9.0
- **🌐 모바일·PC 라이브 웹 버전:** https://poloya6875.github.io/sajuai/

## 핵심 특징

1. **오차 0분 한국형 정밀 만세력 엔진 (`src/engine/`)**
   - 천문 24절기 분 단위 산출 (한국표준시 KST 기준 입춘·절입 경계 자동 판별)
   - 대한민국 역대 표준자오선(`127.5°E` / `135.0°E`) 및 **역대 서머타임(1948~1988) 자동 역보정**
   - 전국 20개 주요 권역 동경(경도) 기반 **태양시 보정 & 균시차(진태양시) 산출**
   - **야자시·조자시 학파 차이** 및 시간 경계 변동 자동 감지·브리핑
   - 지장간, 십성, 12운성, 12신살, 특수신살(천을귀인·도화·역마·홍염·귀문·백호·괴강·양인·현침), 합·충·형·파·해·원진, 공망, 대운·세운 완벽 계산

2. **네오 오리엔탈 전용 캐릭터 '현묵(玄墨) 도사' (`assets/characters/`)**
   - `master_hero.jpg` — 메인 히어로 & 스플래시 일러스트
   - `master_analyzing.jpg` — 사주 원국 & 천문 궤도 분석 중 연출 일러스트
   - `master_roast_avatar.jpg` — 선제 스캔 아바타, 요약 부적 카드 & 안드로이드 앱 아이콘

3. **API 키 복붙 없는 하이브리드 AI 연동 (`src/services/aiService.ts`)**
   - **모드 1 (로그인 통합 호출):** OpenRouter 공식 OAuth PKCE 로그인 연결로 앱 내에서 **Gemini 2.5 Pro/Flash, Claude Sonnet 4, GPT-4.1, 무료 DeepSeek V3** 모델 선택 즉시 호출
   - **모드 2 (내 구독 AI 원클릭 브릿지):** 이미 구독 중인 **ChatGPT / Claude / Gemini / Perplexity / 뤼튼**으로 확정 만세력 데이터 + HARD ROAST 프롬프트를 원클릭 복사·실행하고, 답변을 다시 앱의 **8단계 프리미엄 리포트 & 한 줄 뼈 때리기 공유 카드**로 변환

---

## 실행 및 안드로이드 빌드 방법

```powershell
cd c:\agy\sajuai

# 1. 개발 서버 실행 (안드로이드 Expo Go QR 스캔 또는 에뮬레이터 실행)
npm run start

# 2. 웹 브라우저에서 즉시 프리뷰 실행
npm run web

# 3. 안드로이드 네이티브 프로젝트 생성 및 로컬 APK 빌드 (Android Studio/SDK 설치 환경)
npx expo prebuild --platform android
npm run android
```
