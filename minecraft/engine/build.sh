#!/bin/sh
# Builds ../engine.wasm from cubiomes + seedmap.c + ores.c with plain clang
# (no Emscripten or WASI SDK needed: libc/ holds the few C library pieces used).
set -e
cd "$(dirname "$0")"
SRC="cubiomes/biomenoise.c cubiomes/biomes.c cubiomes/finders.c cubiomes/generator.c
     cubiomes/layers.c cubiomes/noise.c cubiomes/util.c libc/libc.c seedmap.c ores.c"
clang --target=wasm32 -O2 -ffreestanding -nostdlib -fno-math-errno \
  -mbulk-memory -mnontrapping-fptoint -msign-ext \
  -isystem libc -I. -Wall -Wno-unused-function -Wno-unused-variable -Wno-unused-but-set-variable \
  -Wno-strict-prototypes -Wno-missing-braces \
  -Wl,--no-entry -Wl,--export=__heap_base -Wl,-z,stack-size=2097152 \
  -Wl,--initial-memory=16777216 -Wl,--max-memory=1073741824 -Wl,--strip-all \
  -o ../engine.wasm $SRC
ls -l ../engine.wasm
