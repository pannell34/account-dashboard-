/* Native build of the same engine, to compare against the WebAssembly one.
 * Usage: native <mc> <seed> <dim> <bedrock> <type> <x0> <z0> <x1> <z1> */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
int sm_init(int mc, uint32_t lo, uint32_t hi, int dim, int bedrock);
int sm_structures(int type, int x0, int z0, int x1, int z1, int *out, int max);
int sm_strongholds(int *out, int max);
int sm_spawn(int *out);
int sm_biomes(int scale, int x, int z, int w, int h, int *out);
int sm_height(int x, int z);
int main(int argc, char **argv)
{
    int mc = atoi(argv[1]); long long seed = strtoll(argv[2], 0, 10);
    int dim = atoi(argv[3]), be = atoi(argv[4]), type = atoi(argv[5]);
    sm_init(mc, (uint32_t)seed, (uint32_t)((uint64_t)seed >> 32), dim, be);
    static int out[4 * 100000];
    if (type == 100) { int n = sm_strongholds(out, 128); for (int i = 0; i < n; i++) printf("%d,%d\n", out[2*i], out[2*i+1]); return 0; }
    if (type == 101) { sm_spawn(out); printf("%d,%d\n", out[0], out[1]); return 0; }
    if (type == 200) { int w = 64, h = 64; sm_biomes(atoi(argv[6]), atoi(argv[7]), atoi(argv[8]), w, h, out); long s = 0; for (int i = 0; i < w*h; i++) s = s * 31 + out[i]; printf("%ld %d %d\n", s, out[0], out[w*h-1]); return 0; }
    if (type == 201) { printf("%d\n", sm_height(atoi(argv[6]), atoi(argv[7]))); return 0; }
    int n = sm_structures(type, atoi(argv[6]), atoi(argv[7]), atoi(argv[8]), atoi(argv[9]), out, 100000);
    for (int i = 0; i < n; i++) printf("%d,%d,%d,%d\n", out[4*i], out[4*i+1], out[4*i+2], out[4*i+3]);
    return 0;
}
