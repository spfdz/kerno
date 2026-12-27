#!/usr/bin/env bash
# The local engines of KernoAI, for Linux and Android: llama.cpp's own build of its server, and whisper.cpp's server
# compiled against the very same libraries, so that both share them. Windows has its own steps in the workflow.
#
#   scripts/engines.sh linux           -> src-tauri/resources/llama
#   scripts/engines.sh android         -> src-tauri/gen/android/app/src/main/jniLibs/arm64-v8a   (needs NDK_HOME)
#   scripts/engines.sh test            tries the ones for Linux with a small model of each kind
#
# The versions are fixed here, with the checksum of what is downloaded: nothing changes until somebody changes it.
set -euo pipefail
cd "$(dirname "$0")/.."

LLAMA=b13723
WHISPER=1.9.6
SUM_LINUX=3aacac48c85a45077219cf5ec8b9b43535c8b0e9257c6d3fb2aa1c512cae65e8
SUM_ANDROID=6847de4d0acd0a1f258879e99e3eaf6e299478360b0abc6ff1071e5b4c393104

W=${ENGINES_DIR:-$(mktemp -d)}
mkdir -p "$W"

get() { # url file
  [ -s "$2" ] || curl -fsSL --retry 5 --retry-all-errors -o "$2" "$1"
}

llama() { # name checksum folder
  get "https://github.com/ggml-org/llama.cpp/releases/download/$LLAMA/llama-$LLAMA-bin-$1.tar.gz" "$W/$1.tar.gz"
  echo "$2  $W/$1.tar.gz" | sha256sum -c -
  rm -rf "$3" && mkdir -p "$3"
  tar xzf "$W/$1.tar.gz" -C "$3" --strip-components 1
}

sources() {
  [ -d "$W/whisper" ] || git clone -q --depth 1 -b "v$WHISPER" https://github.com/ggml-org/whisper.cpp "$W/whisper"
  if [ ! -d "$W/llama" ]; then
    git clone -q --depth 1 --filter=blob:none --sparse -b "$LLAMA" https://github.com/ggml-org/llama.cpp "$W/llama"
    git -C "$W/llama" sparse-checkout set ggml/include
  fi
}

whisper() { # compiler, folder with the libraries of llama.cpp, output, more options
  local cc=$1 lib=$2 out=$3 w="$W/whisper"
  shift 3
  "$cc" -O2 -std=c++17 -DGGML_BACKEND_DL -DGGML_SHARED -DGGML_BACKEND_SHARED "-DWHISPER_VERSION=\"$WHISPER\"" \
    -I"$w/include" -I"$W/llama/ggml/include" -I"$w/src" -I"$w/examples" -I"$w/examples/server" \
    "$w/src/whisper.cpp" $(find "$w/src/aneforge" -name '*.cpp' 2>/dev/null) \
    "$w/examples/server/server.cpp" "$w/examples/common.cpp" "$w/examples/common-ggml.cpp" "$w/examples/common-whisper.cpp" \
    -L"$lib" -lggml -lggml-base "$@" -o "$out"
}

case "${1:-}" in
  linux)
    OUT=src-tauri/resources/llama
    # the build with Vulkan brings the processor ones too, and works the same without a graphics card
    llama ubuntu-vulkan-x64 "$SUM_LINUX" "$W/linux"
    sources
    find "$OUT" -type f ! -name README.txt -delete
    whisper "${CXX:-g++}" "$W/linux" "$W/whisper-server" -s -pthread '-Wl,-rpath,$ORIGIN'
    install -m 755 "$W/linux/llama-server" "$W/whisper-server" "$OUT/"
    # each library once, with the name it is asked for
    for f in "$W"/linux/libggml*.so* "$W"/linux/libllama.so.? "$W"/linux/libllama-common.so.? "$W"/linux/libmtmd.so.? "$W"/linux/libllama-server-impl.so; do
      n=$(basename "$f")
      case "$n" in libggml-rpc*) continue ;; libggml.so | libggml-base.so | *.so.?.*) continue ;; esac
      install -m 644 "$(readlink -f "$f")" "$OUT/$n"
    done
    cp "$W/linux/LICENSE" "$OUT/LICENSE-llama.cpp.txt"
    cp "$W/whisper/LICENSE" "$OUT/LICENSE-whisper.cpp.txt"
    du -sh "$OUT"
    ;;
  android)
    BIN=$(echo "${NDK_HOME:?The Android NDK is needed}"/toolchains/llvm/prebuilt/*/bin)
    OUT=src-tauri/gen/android/app/src/main/jniLibs/arm64-v8a
    llama android-arm64 "$SUM_ANDROID" "$W/android"
    sources
    mkdir -p "$OUT"
    # libkerno_lib.so is ours, and Tauri puts it there
    find "$OUT" -type f -name '*.so' ! -name libkerno_lib.so -delete
    whisper "$BIN/aarch64-linux-android28-clang++" "$W/android" "$W/whisper-server.so" -static-libstdc++ -llog -Wl,-z,max-page-size=16384
    # programs and libraries alike: Android only takes lib*.so files out of the package
    "$BIN/llvm-strip" --strip-unneeded -o "$OUT/libllama-server.so" "$W/android/llama-server"
    "$BIN/llvm-strip" --strip-unneeded -o "$OUT/libwhisper-server.so" "$W/whisper-server.so"
    for f in "$W"/android/libggml*.so "$W"/android/lib{llama,llama-common,mtmd,llama-server-impl}.so; do
      n=$(basename "$f")
      [ "$n" = libggml-rpc.so ] || "$BIN/llvm-strip" --strip-unneeded -o "$OUT/$n" "$f"
    done
    ls -la "$OUT"
    ;;
  test)
    D=$(realpath src-tauri/resources/llama)
    [ -n "${LLAMA_MODEL:-}" ] || { LLAMA_MODEL=$W/tiny.gguf; get https://huggingface.co/ggml-org/models/resolve/main/tinyllamas/stories15M-q4_0.gguf "$LLAMA_MODEL"; }
    [ -n "${WHISPER_MODEL:-}" ] || { WHISPER_MODEL=$W/tiny.bin; get https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny-q5_1.bin "$WHISPER_MODEL"; }
    sources
    wait_for() { for _ in $(seq 90); do curl -fs -m 2 "$1" >/dev/null 2>&1 && return 0; kill -0 "$2" 2>/dev/null || break; sleep 1; done; tail -20 "$W/log"; return 1; }
    # the options are the ones Kerno uses (src-tauri/src/ai.rs and voice.rs)
    "$D/llama-server" -m "$LLAMA_MODEL" --host 127.0.0.1 --port 18555 -c 2048 -t 2 -tb 2 -ngl auto --no-webui --jinja --reasoning off --parallel 1 --cache-reuse 256 --spec-type ngram-simple >"$W/log" 2>&1 &
    P=$!
    wait_for http://127.0.0.1:18555/health $P
    curl -fsS -m 60 http://127.0.0.1:18555/completion -d '{"prompt":"Once upon a time","n_predict":8}' | grep -o '"content":"[^"]*"'
    kill $P; wait $P 2>/dev/null || true
    "$D/whisper-server" -m "$WHISPER_MODEL" --host 127.0.0.1 --port 18666 --request-path /k -t 2 -nt -nlp -sns -l auto -ng >"$W/log" 2>&1 &
    P=$!
    wait_for http://127.0.0.1:18666/k/health $P
    curl -fsS -m 170 -F "file=@$W/whisper/samples/jfk.wav" -F response_format=verbose_json -F temperature=0 http://127.0.0.1:18666/k/inference | grep -io 'ask not what your country' | head -1
    kill $P; wait $P 2>/dev/null || true
    echo "Both engines work"
    ;;
  *) echo "linux, android or test"; exit 2 ;;
esac
