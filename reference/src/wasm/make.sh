cd "$(dirname "$0")"
STRIP=${STRIP--Wl,--strip-all}
F="-target wasm32-freestanding -Oz -O3 -ffast-math -fno-builtin-memcpy -mbulk-memory -nostdlib -Wl,--no-entry -Wl,-z,stack-size=65536 $STRIP"
python3 -m ziglang cc $F -msimd128 -o s.wasm flame.c && python3 -m ziglang cc $F -o p.wasm flame.c && ls -l *.wasm
