# What reads the text in photos

`worker.js` is Kerno's. The rest comes from two open-source projects and is used as it is, on the device and with no internet:

| File | What it is | From | Licence |
| --- | --- | --- | --- |
| `read.bin` | Two models: where there is text and what it says (PP-OCRv6 small). Weights stored in 8 bits to take four times less space | [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR), ONNX files as published by [RapidOCR](https://github.com/RapidAI/RapidOCR) | Apache 2.0 |
| `ort.js`, `ort-wasm.js`, `ort-wasm.wasm` | What runs the models (1.31.1) | [ONNX Runtime](https://github.com/microsoft/onnxruntime) | MIT |
