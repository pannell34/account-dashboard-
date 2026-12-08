/* Ore spots for Java Edition 1.18 and newer (Overworld only).
 *
 * THESE ARE PREDICTIONS THAT HAVE NOT BEEN CHECKED IN THE GAME. They follow
 * how the game's code is understood to place ores; the app says so and asks
 * the player to dig at one spot first.
 *
 * Two kinds of ore are worked out here:
 *
 * 1. Big ore veins (iron and copper). Since 1.18 these come from four noise
 *    fields while the land is built: "ore_veininess" picks copper (above 0)
 *    or iron (below 0) and how strong, "ore_vein_a" and "ore_vein_b" make
 *    thin ribbons where both are near zero, and "ore_gap" leaves holes. Each
 *    block also rolls its own random number. Copper veins sit at Y 0 to 50
 *    (in granite), iron veins at Y -60 to -8 (in tuff).
 *
 * 2. Ore blobs (diamond, gold, iron, copper, coal, redstone, lapis). These are "features" placed
 *    after the land, with a random number generator seeded per chunk and per
 *    feature. The feature's number in the list depends on the game version.
 *    Only the FIRST blob of each feature in a chunk is predictable: after it,
 *    the random numbers used depend on which blocks are stone or air, which
 *    this app can't know. So each spot is one blob, not every ore.
 *
 * A blob or vein block only turns into ore where there was stone or deepslate,
 * so a cave or lake can remove it.
 */
#include "cubiomes/noise.h"
#include "cubiomes/rng.h"
#include "cubiomes/biomes.h"
#include <stdlib.h>
#include <string.h>
#include <math.h>

#define EXPORT(name) __attribute__((export_name(name)))

/* From seedmap.c */
int sm_height(int x, int z);
int sm_biome3d(int x, int y, int z);

enum { ORE_DIAMOND = 1, ORE_GOLD = 2, ORE_IRON = 3, ORE_COPPER = 4, ORE_COAL = 5, ORE_REDSTONE = 6, ORE_LAPIS = 7 };
/* What made a spot (the "src" number given back to the app). */
enum {
    SRC_DIAMOND = 1, SRC_DIAMOND_MEDIUM, SRC_DIAMOND_LARGE, SRC_DIAMOND_BURIED,
    SRC_GOLD, SRC_GOLD_LOWER, SRC_IRON_MIDDLE, SRC_IRON_SMALL, SRC_COPPER, SRC_COPPER_LARGE,
    SRC_IRON_UPPER, SRC_COAL_UPPER, SRC_COAL_LOWER, SRC_REDSTONE, SRC_REDSTONE_LOWER, SRC_LAPIS, SRC_LAPIS_BURIED,
    SRC_VEIN = 20, SRC_VEIN_RAW = 21,
};

static int o_ok, o_mc;
static uint64_t o_seed;
static DoublePerlinNoise n_tog, n_a, n_b, n_gap;
static PerlinNoise o_oct[8];
static uint64_t ore_lo, ore_hi; /* positional random factory "minecraft:ore" */

static void dp_init(DoublePerlinNoise *d, PerlinNoise *oct, uint64_t xlo, uint64_t xhi,
                    uint64_t mlo, uint64_t mhi, int omin)
{
    static const double amp[] = { 1 };
    Xoroshiro pxr;
    pxr.lo = xlo ^ mlo;
    pxr.hi = xhi ^ mhi;
    xDoublePerlinInit(d, &pxr, oct, amp, omin, 1, -1);
}

/* Returns 1 when ore spots can be worked out for this world. */
EXPORT("sm_ore_init")
int sm_ore_init(int mc, uint32_t lo, uint32_t hi)
{
    o_mc = mc;
    o_seed = ((uint64_t)hi << 32) | lo;
    o_ok = mc >= MC_1_18;
    if (!o_ok) return 0;
    Xoroshiro xr;
    xSetSeed(&xr, o_seed);
    uint64_t xlo = xNextLong(&xr), xhi = xNextLong(&xr);
    /* md5 of each noise's name, as cubiomes does for the climate noises */
    dp_init(&n_tog, o_oct + 0, xlo, xhi, 0x6b86c7820a307171ULL, 0xd87fb0fefd9c1624ULL, -8); /* ore_veininess */
    dp_init(&n_a,   o_oct + 2, xlo, xhi, 0x4cd8d69b9a841649ULL, 0xcdd63f17bfe8f5edULL, -7); /* ore_vein_a */
    dp_init(&n_b,   o_oct + 4, xlo, xhi, 0x6b26220b31f7c6c9ULL, 0xae077edebf6aaec1ULL, -7); /* ore_vein_b */
    dp_init(&n_gap, o_oct + 6, xlo, xhi, 0x9c4cc6b2fb0be4bbULL, 0xbd5964705573bb5eULL, -5); /* ore_gap */
    Xoroshiro r;
    r.lo = xlo ^ 0x9b88124de600116dULL; /* md5 "minecraft:ore" */
    r.hi = xhi ^ 0x2ae68055aa4a7761ULL;
    ore_lo = xNextLong(&r);
    ore_hi = xNextLong(&r);
    return 1;
}

/* ---------- small maths helpers (as the game does them) ---------- */

static double clamped_map(double v, double a, double b, double c, double d)
{
    double t = (v - a) / (b - a);
    if (t < 0) return c;
    if (t > 1) return d;
    return c + t * (d - c);
}

static float sin_table(float f)
{
    /* The game's lookup-table sine: 65536 steps per turn. */
    int i = (int)(f * 10430.378f) & 0xffff;
    return (float)sin((double)i * 3.141592653589793 * 2.0 / 65536.0);
}

static int64_t pos_seed(int x, int y, int z)
{
    int64_t l = (int64_t)(int32_t)((uint32_t)x * 3129871u) ^ (int64_t)z * 116129781LL ^ (int64_t)y;
    l = (int64_t)((uint64_t)l * (uint64_t)l * 42317861ULL + (uint64_t)l * 11ULL);
    return l >> 16;
}

static float xr_float(Xoroshiro *r) { return (float)(xNextLong(r) >> 40) * 5.9604645E-8f; }

/* ---------- 1. big ore veins ---------- */

/* Noise values are worked out on a grid of 4 x 8 x 4 blocks (the game's
 * "noise cells") and blended in between, like the game does. */
#define VY0 (-64)
#define VLEVELS 16            /* corners at Y -64, -56, ... 56 */
#define VC 5                  /* corners across a chunk: 0, 4, 8, 12, 16 */

static float g_tog[VLEVELS][VC][VC], g_a[VLEVELS][VC][VC], g_b[VLEVELS][VC][VC];

static double cell_lerp(const float c[VLEVELS][VC][VC], int k, int j, int i, double fy, double fz, double fx)
{
    double c00 = c[k][j][i] + fx * (c[k][j][i + 1] - c[k][j][i]);
    double c01 = c[k][j + 1][i] + fx * (c[k][j + 1][i + 1] - c[k][j + 1][i]);
    double c10 = c[k + 1][j][i] + fx * (c[k + 1][j][i + 1] - c[k + 1][j][i]);
    double c11 = c[k + 1][j + 1][i] + fx * (c[k + 1][j + 1][i + 1] - c[k + 1][j + 1][i]);
    double c0 = c00 + fz * (c01 - c00), c1 = c10 + fz * (c11 - c10);
    return c0 + fy * (c1 - c0);
}

/* Big vein ore blocks in chunk (cx, cz) of one kind (iron or copper).
 * Writes x, y, z, src, 1 per block. Returns how many were found (it keeps
 * counting past max). */
static int vein_chunk(int kind, int cx, int cz, int *out, int max)
{
    int x0 = cx * 16, z0 = cz * 16;
    int ylo = kind == ORE_COPPER ? 0 : -60, yhi = kind == ORE_COPPER ? 50 : -8;
    int k0 = (ylo - VY0) / 8, k1 = (yhi - VY0) / 8 + 1;
    float best = 0;
    for (int k = k0; k <= k1; k++)
    {
        int y = VY0 + k * 8;
        int in = y >= -60 && y < 52;
        for (int j = 0; j < VC; j++)
            for (int i = 0; i < VC; i++)
            {
                double v = in ? sampleDoublePerlin(&n_tog, (x0 + i * 4) * 1.5, y * 1.5, (z0 + j * 4) * 1.5) : 0;
                g_tog[k][j][i] = (float)v;
                float s = kind == ORE_COPPER ? (float)v : (float)-v;
                if (s > best) best = s;
            }
    }
    if (best < 0.4f) return 0; /* no block in this chunk can be strong enough */
    for (int k = k0; k <= k1; k++)
    {
        int y = VY0 + k * 8;
        int in = y >= -60 && y < 52;
        for (int j = 0; j < VC; j++)
            for (int i = 0; i < VC; i++)
            {
                g_a[k][j][i] = in ? (float)sampleDoublePerlin(&n_a, (x0 + i * 4) * 4.0, y * 4.0, (z0 + j * 4) * 4.0) : 0;
                g_b[k][j][i] = in ? (float)sampleDoublePerlin(&n_b, (x0 + i * 4) * 4.0, y * 4.0, (z0 + j * 4) * 4.0) : 0;
            }
    }
    int n = 0;
    for (int y = ylo; y <= yhi; y++)
    {
        int k = (y - VY0) >> 3;
        double fy = ((y - VY0) & 7) / 8.0;
        for (int dz = 0; dz < 16; dz++)
            for (int dx = 0; dx < 16; dx++)
            {
                int i = dx >> 2, j = dz >> 2;
                double fx = (dx & 3) / 4.0, fz = (dz & 3) / 4.0;
                double t = cell_lerp(g_tog, k, j, i, fy, fz, fx);
                if ((kind == ORE_COPPER) != (t > 0.0)) continue;
                double e = fabs(t);
                int top = yhi - y, bot = y - ylo;
                int l = top < bot ? top : bot;
                double f = clamped_map(l, 0.0, 20.0, -0.2, 0.0);
                if (e + f < 0.4f) continue;
                int x = x0 + dx, z = z0 + dz;
                Xoroshiro r;
                r.lo = (uint64_t)pos_seed(x, y, z) ^ ore_lo;
                r.hi = ore_hi;
                if (xr_float(&r) > 0.7f) continue;
                double a = fabs(cell_lerp(g_a, k, j, i, fy, fz, fx));
                double b = fabs(cell_lerp(g_b, k, j, i, fy, fz, fx));
                if (-0.08f + (a > b ? a : b) >= 0.0) continue;
                double chance = clamped_map(e, 0.4f, 0.6f, 0.1f, 0.3f);
                if (!((double)xr_float(&r) < chance)) continue;
                if (!(sampleDoublePerlin(&n_gap, x, y, z) > -0.3f)) continue;
                int raw = xr_float(&r) < 0.02f;
                if (n < max)
                {
                    int *o = out + 5 * n;
                    o[0] = x; o[1] = y; o[2] = z; o[3] = raw ? SRC_VEIN_RAW : SRC_VEIN; o[4] = 1;
                }
                n++;
            }
    }
    return n;
}

/* ---------- 2. ore blobs ---------- */

/* The game's world-generation random (a Java-style random drawing its bits
 * from Xoroshiro128++), used to place features. */
typedef struct { Xoroshiro x; } WR;
static int32_t wr_next(WR *r, int bits) { return (int32_t)(uint32_t)(xNextLong(&r->x) >> (64 - bits)); }
static int wr_int(WR *r, int bound)
{
    if ((bound & -bound) == bound) return (int)(((int64_t)bound * wr_next(r, 31)) >> 31);
    int32_t j, k;
    do { j = wr_next(r, 31); k = j % bound; } while ((int32_t)((uint32_t)j - (uint32_t)k + (uint32_t)(bound - 1)) < 0);
    return k;
}
static int64_t wr_long(WR *r)
{
    int64_t hi = wr_next(r, 32), lo = wr_next(r, 32);
    return (int64_t)((uint64_t)hi << 32) + lo;
}
static float wr_float(WR *r) { return (float)wr_next(r, 24) * 5.9604645E-8f; }
static double wr_double(WR *r)
{
    int64_t a = wr_next(r, 26), b = wr_next(r, 27);
    return (double)((a << 27) + b) * (double)1.110223E-16f;
}

static int64_t deco_seed(int x, int z)
{
    WR r;
    xSetSeed(&r.x, o_seed);
    int64_t l = wr_long(&r) | 1, m = wr_long(&r) | 1;
    return (int64_t)((uint64_t)(int64_t)x * (uint64_t)l + (uint64_t)(int64_t)z * (uint64_t)m) ^ (int64_t)o_seed;
}

typedef struct {
    int src, kind, index;   /* index in the UNDERGROUND_ORES list */
    int size;
    int rarity;             /* 0, or "once every N chunks" */
    int count01;            /* count is 0 or 1 (gold_lower) */
    int tri;                /* 1: triangle, 0: uniform */
    int ylo, yhi;
} Blob;

/* The features' places in the list. Every Overworld biome has the same
 * start: 9 rock and dirt features (0-8), then the ores in this order: coal
 * upper 9, coal lower 10, iron upper 11, iron middle 12, iron small 13, gold
 * 14, gold lower 15, redstone 16, redstone lower 17, diamond 18, diamond large
 * 19, diamond buried 20, lapis 21, lapis buried 22, copper large 23 (dripstone
 * caves), copper 24. Since 1.20.2 an extra diamond feature (ore_diamond_medium)
 * sits after ore_diamond and pushes the later ones on by one.
 * Heights: "tri" is the game's trapezoid with no flat top (most common in the
 * middle), otherwise every height is equally likely. */
static int blobs_for(int kind, Blob *b)
{
    int med = o_mc >= MC_1_20;
    int n = 0;
    if (kind == ORE_DIAMOND)
    {
        b[n++] = (Blob){ SRC_DIAMOND, kind, 18, 4, 0, 0, 1, -144, 16 };
        if (med) b[n++] = (Blob){ SRC_DIAMOND_MEDIUM, kind, 19, 8, 0, 0, 0, -64, -4 };
        b[n++] = (Blob){ SRC_DIAMOND_LARGE, kind, med ? 20 : 19, 12, 9, 0, 1, -144, 16 };
        b[n++] = (Blob){ SRC_DIAMOND_BURIED, kind, med ? 21 : 20, 8, 0, 0, 1, -144, 16 };
    }
    else if (kind == ORE_GOLD)
    {
        b[n++] = (Blob){ SRC_GOLD, kind, 14, 9, 0, 0, 1, -64, 32 };
        b[n++] = (Blob){ SRC_GOLD_LOWER, kind, 15, 9, 0, 1, 0, -64, -48 };
    }
    else if (kind == ORE_IRON)
    {
        b[n++] = (Blob){ SRC_IRON_UPPER, kind, 11, 9, 0, 0, 1, 80, 384 };
        b[n++] = (Blob){ SRC_IRON_MIDDLE, kind, 12, 9, 0, 0, 1, -24, 56 };
        b[n++] = (Blob){ SRC_IRON_SMALL, kind, 13, 4, 0, 0, 0, -64, 72 };
    }
    else if (kind == ORE_COPPER)
    {
        b[n++] = (Blob){ SRC_COPPER_LARGE, kind, med ? 24 : 23, 20, 0, 0, 1, -16, 112 };
        b[n++] = (Blob){ SRC_COPPER, kind, med ? 25 : 24, 10, 0, 0, 1, -16, 112 };
    }
    else if (kind == ORE_COAL)
    {
        b[n++] = (Blob){ SRC_COAL_UPPER, kind, 9, 17, 0, 0, 0, 136, 319 };
        b[n++] = (Blob){ SRC_COAL_LOWER, kind, 10, 17, 0, 0, 1, 0, 192 };
    }
    else if (kind == ORE_REDSTONE)
    {
        b[n++] = (Blob){ SRC_REDSTONE, kind, 16, 8, 0, 0, 0, -64, 15 };
        b[n++] = (Blob){ SRC_REDSTONE_LOWER, kind, 17, 8, 0, 0, 1, -96, -32 };
    }
    else if (kind == ORE_LAPIS)
    {
        b[n++] = (Blob){ SRC_LAPIS, kind, med ? 22 : 21, 7, 0, 0, 1, -32, 32 };
        b[n++] = (Blob){ SRC_LAPIS_BURIED, kind, med ? 23 : 22, 7, 0, 0, 0, -64, 64 };
    }
    return n;
}

/* Works out the first blob of feature b in the chunk. Gives back the block
 * nearest the blob's middle and how many blocks the blob can turn to ore. */
static int blob_first(const Blob *b, int64_t deco, int cx, int cz, int *bx, int *by, int *bz, int *count)
{
    WR r;
    xSetSeed(&r.x, (uint64_t)(deco + b->index + 10000 * 6)); /* step 6: underground ores */
    if (b->rarity && !(wr_float(&r) < 1.0f / (float)b->rarity)) return 0;
    if (b->count01 && wr_int(&r, 2) == 0) return 0;
    int x = cx * 16 + wr_int(&r, 16);
    int z = cz * 16 + wr_int(&r, 16);
    int y;
    if (b->tri)
    {
        int k = b->yhi - b->ylo, l = k / 2, m = k - l;
        y = b->ylo + wr_int(&r, m + 1);
        y += wr_int(&r, l + 1);
    }
    else y = b->ylo + wr_int(&r, b->yhi - b->ylo + 1);
    if (y < -66) return 0; /* the whole blob is below the world */
    /* Copper: plain copper blobs don't form in dripstone caves; big ones only do there. */
    if (b->kind == ORE_COPPER)
    {
        int drip = sm_biome3d(x, y, z) == dripstone_caves;
        if ((b->src == SRC_COPPER_LARGE) != drip) return 0;
    }
    /* Above the ground there's nothing to turn into ore. */
    if (y > 0)
    {
        int h = sm_height(x, z);
        if (h != -9999 && y > h - 3) return 0;
    }

    /* The blob's shape (OreFeature). */
    int size = b->size;
    float f = wr_float(&r) * 3.1415927f;
    float g = (float)size / 8.0f;
    int ci = (int)ceil((double)(((float)size / 16.0f * 2.0f + 1.0f) / 2.0f));
    int cg = (int)ceil((double)g);
    double sf = sin((double)f), cf = cos((double)f);
    double xa = x + sf * g, xb = x - sf * g, za = z + cf * g, zb = z - cf * g;
    double ya = y + wr_int(&r, 3) - 2;
    double yb = y + wr_int(&r, 3) - 2;
    int mnx = x - cg - ci, mny = y - 2 - ci, mnz = z - cg - ci;

    double ds[20 * 4];
    for (int q = 0; q < size; q++)
    {
        float t = (float)q / (float)size;
        double v = wr_double(&r) * (double)size / 16.0;
        double w = ((double)(sin_table(3.1415927f * t) + 1.0f) * v + 1.0) / 2.0;
        ds[q * 4 + 0] = xa + t * (xb - xa);
        ds[q * 4 + 1] = ya + t * (yb - ya);
        ds[q * 4 + 2] = za + t * (zb - za);
        ds[q * 4 + 3] = w;
    }
    for (int q = 0; q < size - 1; q++)
    {
        if (ds[q * 4 + 3] <= 0) continue;
        for (int s = q + 1; s < size; s++)
        {
            if (ds[s * 4 + 3] <= 0) continue;
            double dx = ds[q * 4] - ds[s * 4], dy = ds[q * 4 + 1] - ds[s * 4 + 1];
            double dz = ds[q * 4 + 2] - ds[s * 4 + 2], dw = ds[q * 4 + 3] - ds[s * 4 + 3];
            if (!(dw * dw > dx * dx + dy * dy + dz * dz)) continue;
            if (dw > 0) ds[s * 4 + 3] = -1; else ds[q * 4 + 3] = -1;
        }
    }
    /* Count the blocks (each once) and find the one nearest the middle. */
    enum { SPAN = 24 };
    static unsigned char seen[SPAN * SPAN * SPAN];
    memset(seen, 0, sizeof(seen));
    double mx = x, my = (ya + yb) / 2, mz = z;
    double bestd = 1e9;
    int n = 0;
    for (int q = 0; q < size; q++)
    {
        double u = ds[q * 4 + 3];
        if (u < 0) continue;
        double cx0 = ds[q * 4], cy0 = ds[q * 4 + 1], cz0 = ds[q * 4 + 2];
        int ax = (int)floor(cx0 - u), ay = (int)floor(cy0 - u), az = (int)floor(cz0 - u);
        if (ax < mnx) ax = mnx;
        if (ay < mny) ay = mny;
        if (az < mnz) az = mnz;
        int bx1 = (int)floor(cx0 + u), by1 = (int)floor(cy0 + u), bz1 = (int)floor(cz0 + u);
        if (bx1 < ax) bx1 = ax;
        if (by1 < ay) by1 = ay;
        if (bz1 < az) bz1 = az;
        for (int px = ax; px <= bx1; px++)
        {
            double fx = (px + 0.5 - cx0) / u;
            if (fx * fx >= 1) continue;
            for (int py = ay; py <= by1; py++)
            {
                double fy = (py + 0.5 - cy0) / u;
                if (fx * fx + fy * fy >= 1) continue;
                for (int pz = az; pz <= bz1; pz++)
                {
                    double fz = (pz + 0.5 - cz0) / u;
                    if (fx * fx + fy * fy + fz * fz >= 1) continue;
                    if (py < -64 || py >= 320) continue;
                    int ix = px - mnx, iy = py - mny, iz = pz - mnz;
                    if (ix < 0 || iy < 0 || iz < 0 || ix >= SPAN || iy >= SPAN || iz >= SPAN) continue;
                    unsigned char *sb = &seen[(iy * SPAN + iz) * SPAN + ix];
                    if (*sb) continue;
                    *sb = 1;
                    n++;
                    double d = (px + 0.5 - mx) * (px + 0.5 - mx) + (py + 0.5 - my) * (py + 0.5 - my) + (pz + 0.5 - mz) * (pz + 0.5 - mz);
                    if (d < bestd) { bestd = d; *bx = px; *by = py; *bz = pz; }
                }
            }
        }
    }
    *count = n;
    return n > 0;
}

/* Ore spots in chunk (cx, cz): writes x, y, z, src, blocks for each, returns
 * how many (or -1 when this world has no predictions). Iron and copper also
 * list the blocks of any big vein in the chunk. */
EXPORT("sm_ore_chunk")
int sm_ore_chunk(int kind, int cx, int cz, int *out, int max)
{
    if (!o_ok) return -1;
    int n = 0;
    Blob bl[4];
    int nb = blobs_for(kind, bl);
    int64_t deco = deco_seed(cx * 16, cz * 16);
    for (int i = 0; i < nb && n < max; i++)
    {
        int x, y, z, c;
        if (!blob_first(&bl[i], deco, cx, cz, &x, &y, &z, &c)) continue;
        int *o = out + 5 * n++;
        o[0] = x; o[1] = y; o[2] = z; o[3] = bl[i].src; o[4] = c;
    }
    if ((kind == ORE_IRON || kind == ORE_COPPER) && n < max)
    {
        int v = vein_chunk(kind, cx, cz, out + 5 * n, max - n);
        n += v < max - n ? v : max - n;
    }
    return n;
}
