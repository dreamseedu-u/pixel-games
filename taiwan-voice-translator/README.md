# 대만 번체 번역기

https://dreamseedu-u.github.io/pixel-games/taiwan-voice-translator/

- 말하기(한→중)와 자주 쓰는 말은 키 없이 동작합니다.
- 사진(중→한)은 Gemini로 읽고 번역합니다. 설정하지 않으면 기본 인식(Tesseract.js)을 씁니다.

## 사진 번역 켜기

앱의 사진 탭 → **정확한 AI 번역 켜기**에 다음 중 하나를 넣습니다.

1. **Gemini 키**: [Google AI Studio](https://aistudio.google.com/apikey)에서 만든 키. 그 휴대폰에만 저장되고, 휴대폰에서 Gemini로 바로 보냅니다.
2. **번역 서버 주소**: 일행이 키 없이 쓰게 할 때. 키는 서버에만 있습니다.

## 번역 서버 만들기 (Cloudflare Workers)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/dreamseedu-u/pixel-games/tree/main/taiwan-voice-translator/worker)

1. 버튼을 누르고 Cloudflare와 GitHub에 로그인한 뒤 `GEMINI_API_KEY` 칸에 키를 넣고 배포합니다.
2. 나온 `https://….workers.dev` 주소를 앱 설정에 넣습니다.
3. 일행에게는 `앱 주소#server=서버 주소` 링크를 보내면 설정 화면이 채워진 채로 열립니다.

서버 주소를 아는 사람은 내 키의 사용 한도를 쓸 수 있으니 공개된 곳에 올리지 마세요.
서버에서 지역 오류가 나면 `worker/wrangler.jsonc`의 `placement` 지역을 바꿔 보거나 1번 방법을 씁니다.

모델은 `worker/src/vision.js`의 `DEFAULT_MODELS` 순서로 시도합니다. 서버에서는 `GEMINI_MODELS` 변수(쉼표로 구분)로 바꿀 수 있습니다.

테스트: `cd worker && npm test`
