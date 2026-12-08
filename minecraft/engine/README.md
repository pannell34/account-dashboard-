# Seed Scout engine

`../engine.wasm` is built from the C code in this folder. It runs on the
phone, inside the app, so nothing is sent anywhere and nothing costs money.

## What's here

| Path | What it is |
|---|---|
| `cubiomes/` | [cubiomes](https://github.com/Cubitect/cubiomes) by Cubitect, MIT licence (see `cubiomes/LICENSE`). `cubiomes/VERSION` is the commit it was copied from. Only `quadbase.c` and `tests.c` were left out. Nothing in it was changed. |
| `libc/` | A tiny C library written for this app: memory, a few string and maths functions. Sine, cosine and power come from the browser's JavaScript `Math`. |
| `seedmap.c` | What the app calls: biome tiles (at the surface, or underground for cave biomes), structures, strongholds, spawn, slime chunks (Java, and Bedrock's own rule), End islands, heights. |
| `ores.c` | Java 1.18+ ore veins and ore spots for diamond, gold, iron, copper, coal, redstone and lapis (predictions: see the notes at the top of the file). |
| `tools/dump.c` | Writes `../data.js` (version numbers, structure numbers, biome names and colours) from cubiomes. |
| `tools/native.c`, `tools/wasm.mjs` | Run the same question on a normal build and on `engine.wasm`, to check they agree. |

## Bedrock Edition

cubiomes covers Java Edition. For Bedrock, `seedmap.c` uses the same biome
map (Bedrock 1.18+ shares Java's biome generation) with Bedrock's own
structure spacing, salts and random number generator (Mersenne Twister),
written from the publicly documented rules. Each rule was checked against
lists of structure positions published from the game. Bedrock strongholds
are not included because their rules couldn't be confirmed.

## Build

Needs only `clang` 15 or newer (with the `wasm32` target and `wasm-ld`). No
Emscripten.

```
./build.sh                 # writes ../engine.wasm
gcc -O2 -o /tmp/dump tools/dump.c cubiomes/*.c -lm && /tmp/dump > ../data.js
```

Check the WebAssembly build against a normal build:

```
clang -O2 -fwrapv -w -o /tmp/native tools/native.c seedmap.c ores.c cubiomes/*.c -lm
/tmp/native 28 12345 0 0 5 -5000 -5000 5000 5000    # Java 1.21.4, villages
node tools/wasm.mjs 28 12345 0 0 5 -5000 -5000 5000 5000
```
