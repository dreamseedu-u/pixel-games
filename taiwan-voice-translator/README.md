# 대만 번체 번역기

https://dreamseedu-u.github.io/pixel-games/taiwan-voice-translator/

로그인도 API 키도 필요 없는 정적 웹앱입니다.

- **말하기(한→중)**: 무료 번역 주소를 차례로 씁니다.
- **사진(중→한)**: 글자는 휴대폰 안에서 읽고(`ocr/`), 메뉴·안내문 사전(`menu.js`)으로 먼저 번역합니다. 사전에 없는 말만 무료 번역으로 보냅니다.

메뉴나 안내문을 더하려면 `menu.js`의 `DISH`, `PART`, `SIGN`에 `원문|한국어|설명` 한 줄을 넣습니다. 앱 파일을 고치면 `sw.js`의 `CACHE` 숫자도 올립니다.

테스트: `node --test test/*.mjs`

## `ocr/` 파일 출처

- `det.onnx`, `rec.onnx`, `keys.txt`: [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) PP-OCRv6 small 모델 (Apache-2.0). [RapidOCR](https://github.com/RapidAI/RapidOCR) 3.10.1에 든 ONNX 파일에서 가중치만 16비트로 저장해 크기를 절반으로 줄였습니다.
- `ort*`: [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.24.3 (MIT)
