/* Prints the version numbers and biome table the app needs (as JS). Native build only. */
#include "../cubiomes/generator.h"
#include "../cubiomes/finders.h"
#include "../cubiomes/util.h"
#include <stdio.h>
int main(void)
{
    unsigned char col[256][3];
    initBiomeColors(col);
    printf("// Made by engine/tools/dump.c from cubiomes. Do not edit by hand.\n");
    printf("window.SM_DATA = {\n  mc: {");
    const struct { const char *k; int v; } vs[] = {
        {"1.12", MC_1_12}, {"1.13", MC_1_13}, {"1.14", MC_1_14}, {"1.15", MC_1_15},
        {"1.16", MC_1_16}, {"1.17", MC_1_17}, {"1.18", MC_1_18}, {"1.19.2", MC_1_19_2},
        {"1.19", MC_1_19}, {"1.20", MC_1_20}, {"1.21.1", MC_1_21_1}, {"1.21.3", MC_1_21_3},
        {"1.21.4", MC_1_21_WD}};
    for (unsigned i = 0; i < sizeof vs / sizeof *vs; i++) printf("%s'%s': %d", i ? ", " : "", vs[i].k, vs[i].v);
    printf("},\n  st: {");
    for (int t = 0, k = 0; t < FEATURE_NUM; t++)
        if (struct2str(t)) printf("%s%s: %d", k++ ? ", " : "", struct2str(t), t);
    printf("},\n  biomes: {\n");
    for (int id = 0; id < 256; id++)
    {
        const char *n = biome2str(MC_NEWEST, id);
        const char *o = biome2str(MC_1_17, id);
        if (!n && !o) continue;
        printf("    %d: ['%s', '%s', '#%02x%02x%02x'],\n", id, n ? n : "", o ? o : "", col[id][0], col[id][1], col[id][2]);
    }
    printf("  }\n};\n");
    return 0;
}
