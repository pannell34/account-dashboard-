/* Seed map engine: the part of the app that runs inside WebAssembly.
 *
 * Java Edition uses cubiomes (MIT, by Cubitect) for biomes and structures.
 * Bedrock Edition shares Java's Overworld biomes since 1.18, but places
 * structures with its own random numbers (a Mersenne Twister); that part is
 * written here from the publicly documented rules (see README in this folder).
 *
 * Every exported function works on the world set up by sm_init().
 */
#include "cubiomes/finders.h"
#include "cubiomes/generator.h"
#include "cubiomes/biomes.h"
#include "cubiomes/util.h"
#include <stdlib.h>
#include <string.h>

#define EXPORT(name) __attribute__((export_name(name)))

static Generator g;
static int g_mc, g_dim, g_bedrock;
static uint64_t g_seed;      // the world seed as typed
static uint64_t g_genseed;   // the seed the biome generator uses
static SurfaceNoise g_sn;    // Overworld height (1.18+) or End terrain
static int g_sn_ready;

// Extra structure kinds that cubiomes doesn't number.
enum { SM_STRONGHOLD = 100, SM_SPAWN = 101 };

/* ---------- setup ---------- */

EXPORT("sm_init")
int sm_init(int mc, uint32_t lo, uint32_t hi, int dim, int bedrock)
{
    g_mc = mc;
    g_dim = dim;
    g_bedrock = bedrock;
    g_seed = ((uint64_t)hi << 32) | lo;
    // Bedrock's Nether and End only use the low 32 bits of the seed.
    g_genseed = (bedrock && dim != DIM_OVERWORLD) ? (uint64_t)(int64_t)(int32_t)lo : g_seed;
    setupGenerator(&g, mc, 0);
    applySeed(&g, dim, g_genseed);
    g_sn_ready = 0;
    return 1;
}

static void need_surface(void)
{
    if (g_sn_ready) return;
    initSurfaceNoise(&g_sn, g_dim, g_genseed);
    g_sn_ready = 1;
}

EXPORT("sm_malloc") void *sm_malloc(int n) { return malloc((size_t)n); }
EXPORT("sm_free") void sm_free(void *p) { free(p); }

/* ---------- biomes ---------- */

// The height surface biomes are read at. cubiomes counts height in blocks at
// scale 1 and in 1:4 units at every other scale. From 1.18 the top of the
// world is used, so caves underneath don't show through.
static int surface_y(int scale)
{
    if (g_dim != DIM_OVERWORLD || g_mc < MC_1_18) return scale == 1 ? 63 : 63 / 4;
    return scale == 1 ? 320 : 320 / 4;
}

// Fills out[w*h] with biome ids of the area (x, z, w, h in units of 'scale':
// 1, 4, 16, 64 or 256 blocks) at height y (blocks at scale 1, else 1:4
// units; the cave biomes of 1.18 and newer are underground). 0 on success.
EXPORT("sm_biomes_y")
int sm_biomes_y(int scale, int x, int z, int w, int h, int y, int *out)
{
    Range r = { scale, x, z, w, h, y, 1 };
    size_t need = getMinCacheSize(&g, scale, w, 1, h);
    int *tmp = out;
    if (need > (size_t)w * h)
    {
        tmp = (int *)malloc(need * sizeof(int));
        if (!tmp) return -1;
    }
    int err = genBiomes(&g, tmp, r);
    if (tmp != out)
    {
        memcpy(out, tmp, (size_t)w * h * sizeof(int));
        free(tmp);
    }
    return err;
}

// The same at the surface.
EXPORT("sm_biomes")
int sm_biomes(int scale, int x, int z, int w, int h, int *out)
{
    return sm_biomes_y(scale, x, z, w, h, surface_y(scale), out);
}

EXPORT("sm_biome_at")
int sm_biome_at(int x, int z)
{
    return getBiomeAt(&g, 4, x >> 2, surface_y(4), z >> 2);
}

/* Biome inside the ground (1.18+ has cave biomes), in blocks. */
EXPORT("sm_biome3d")
int sm_biome3d(int x, int y, int z)
{
    return getBiomeAt(&g, 4, x >> 2, y >> 2, z >> 2);
}

EXPORT("sm_biome_name")
const char *sm_biome_name(int id) { return biome2str(g_mc, id); }

/* Approximate surface height (Overworld 1.18+ and the End). -9999 when unknown. */
EXPORT("sm_height")
int sm_height(int x, int z)
{
    if (g_dim == DIM_NETHER) return -9999;
    if (g_dim == DIM_OVERWORLD && g_mc < MC_1_18) return -9999;
    need_surface();
    float y = 0;
    int id = 0;
    if (mapApproxHeight(&y, &id, &g, &g_sn, x >> 2, z >> 2, 1, 1)) return -9999;
    return (int)floor(y);
}

/* ---------- Bedrock structure placement ---------- */

/* MT19937, producing only the first n outputs: output i needs only words
 * i, i+1 and i+397 of the initial state, so the full twist is skipped. */
typedef struct { uint32_t s[624]; int i; } MT;

static void mt_seed(MT *m, uint32_t seed, int n)
{
    m->s[0] = seed;
    int last = n + 397;
    if (last > 623) last = 623;
    for (int k = 1; k <= last; k++)
        m->s[k] = 1812433253u * (m->s[k - 1] ^ (m->s[k - 1] >> 30)) + (uint32_t)k;
    m->i = 0;
}

static uint32_t mt_next(MT *m)
{
    int i = m->i++;
    uint32_t y = (m->s[i] & 0x80000000u) | (m->s[i + 1] & 0x7fffffffu);
    y = m->s[i + 397] ^ (y >> 1) ^ ((y & 1u) ? 0x9908b0dfu : 0u);
    y ^= y >> 11;
    y ^= (y << 7) & 0x9d2c5680u;
    y ^= (y << 15) & 0xefc60000u;
    y ^= y >> 18;
    return y;
}

enum { BE_NONE, BE_UNIFORM, BE_TRIANGLE, BE_JAVA, BE_MINESHAFT };

typedef struct { int32_t salt; int spacing, range, spread, dim, min_mc; } BeConf;

// spacing = region size in chunks, range = spacing - separation.
static int be_conf(int type, BeConf *c)
{
    const int old = g_mc <= MC_1_17;
    switch (type)
    {
    case Village:        *c = old ? (BeConf){ 10387312, 27, 17, BE_TRIANGLE, 0, MC_1_14 }
                                  : (BeConf){ 10387312, 34, 26, BE_TRIANGLE, 0, MC_1_14 }; break;
    case Shipwreck:      *c = old ? (BeConf){ 165745295, 10, 5, BE_TRIANGLE, 0, MC_1_14 }
                                  : (BeConf){ 165745295, 24, 20, BE_UNIFORM, 0, MC_1_14 }; break;
    case Ocean_Ruin:     *c = old ? (BeConf){ 14357621, 12, 5, BE_TRIANGLE, 0, MC_1_16 }
                                  : (BeConf){ 14357621, 20, 12, BE_UNIFORM, 0, MC_1_16 }; break;
    case Desert_Pyramid:
    case Jungle_Pyramid:
    case Swamp_Hut:
    case Igloo:          *c = (BeConf){ 14357617, 32, 24, BE_UNIFORM, 0, MC_1_14 }; break;
    case Ruined_Portal:  *c = (BeConf){ 40552231, 40, 25, BE_UNIFORM, 0, MC_1_16 }; break;
    case Outpost:        *c = (BeConf){ 165745296, 80, 56, BE_TRIANGLE, 0, MC_1_14 }; break;
    case Mansion:        *c = (BeConf){ 10387319, 80, 60, BE_TRIANGLE, 0, MC_1_14 }; break;
    case Monument:       *c = (BeConf){ 10387313, 32, 27, BE_TRIANGLE, 0, MC_1_14 }; break;
    case Treasure:       *c = (BeConf){ 16842397, 4, 2, BE_TRIANGLE, 0, MC_1_14 }; break;
    case Ancient_City:   *c = (BeConf){ 20083232, 24, 16, BE_TRIANGLE, 0, MC_1_19_2 }; break;
    // These two are placed exactly like Java (full seed).
    case Trail_Ruins:    *c = (BeConf){ 0, 0, 0, BE_JAVA, 0, MC_1_20 }; break;
    case Trial_Chambers: *c = (BeConf){ 0, 0, 0, BE_JAVA, 0, MC_1_21_1 }; break;
    case Mineshaft:      *c = (BeConf){ 0, 1, 1, BE_MINESHAFT, 0, MC_1_14 }; break;
    case Fortress:
    case Bastion:        *c = (BeConf){ 30084232, 30, 26, BE_UNIFORM, DIM_NETHER, MC_1_16 }; break;
    case Ruined_Portal_N:*c = (BeConf){ 40552231, 25, 15, BE_UNIFORM, DIM_NETHER, MC_1_16 }; break;
    case End_City:       *c = (BeConf){ 10387313, 20, 9, BE_TRIANGLE, DIM_END, MC_1_14 }; break;
    default: return 0;
    }
    return g_mc >= c->min_mc;
}

/* The generation attempt in region (rx, rz), as a block position at the
 * chunk's centre. Returns 0 if the region has none. */
static int be_pos(int type, const BeConf *c, int rx, int rz, Pos *p)
{
    uint64_t mixed = (uint64_t)(int64_t)rx * 341873128712ULL
                   + (uint64_t)(int64_t)rz * 132897987541ULL
                   + g_seed + (uint64_t)(int64_t)c->salt;
    MT m;
    int ox, oz;
    if (c->spread == BE_TRIANGLE)
    {
        mt_seed(&m, (uint32_t)mixed, 4);
        uint32_t r = (uint32_t)c->range;
        int x1 = (int)(mt_next(&m) % r), x2 = (int)(mt_next(&m) % r);
        int z1 = (int)(mt_next(&m) % r), z2 = (int)(mt_next(&m) % r);
        ox = (x1 + x2) / 2;
        oz = (z1 + z2) / 2;
    }
    else
    {
        int nether = (type == Fortress || type == Bastion);
        mt_seed(&m, (uint32_t)mixed, nether ? 3 : 2);
        uint32_t r = (uint32_t)c->range;
        ox = (int)(mt_next(&m) % r);
        oz = (int)(mt_next(&m) % r);
        if (nether)
        {   // the same regions hold both: 2 in 6 are fortresses, 4 in 6 bastions
            int bastion = (mt_next(&m) % 6) >= 2;
            if (bastion != (type == Bastion)) return 0;
        }
    }
    p->x = (int)(((int64_t)rx * c->spacing + ox) * 16 + 8);
    p->z = (int)(((int64_t)rz * c->spacing + oz) * 16 + 8);
    if (type == End_City)
        return (int64_t)p->x * p->x + (int64_t)p->z * p->z >= (int64_t)1008 * 1008;
    return 1;
}

static int be_mineshaft(int cx, int cz)
{
    MT m;
    uint32_t s = (uint32_t)g_seed;
    mt_seed(&m, s, 2);
    uint32_t a = mt_next(&m) >> 1, b = mt_next(&m) >> 1;
    mt_seed(&m, (a * (uint32_t)cx) ^ (b * (uint32_t)cz) ^ s, 3);
    mt_next(&m);
    double f = mt_next(&m) * (1.0 / 4294967296.0);
    if (f >= 0.004) return 0;
    int ax = cx < 0 ? -cx : cx, az = cz < 0 ? -cz : cz;
    return (int)(mt_next(&m) % 80) < (ax > az ? ax : az);
}

// Biome in the structure's own 4x4 cell at the chunk centre (what Bedrock checks).
static int own_cell_biome(int x, int z)
{
    return getBiomeAt(&g, 4, (x >> 4) * 4 + 2, surface_y(4), (z >> 4) * 4 + 2);
}

static int be_viable(int type, int x, int z, int *biome)
{
    // Ancient cities sit deep underground, so the surface-biome check below
    // doesn't apply; Java's deep dark check does.
    if (type == Trail_Ruins || type == Trial_Chambers || type == Ancient_City)
        return isViableStructurePos(type, &g, x, z, 0) != 0;
    if (g_dim == DIM_NETHER)
    {
        if (type == Bastion) return isViableStructurePos(type, &g, x, z, 0) != 0;
        return 1;
    }
    if (g_dim == DIM_END)
    {
        if (!isViableStructurePos(type, &g, x, z, 0)) return 0;
        need_surface();
        return isViableEndCityTerrain(&g, &g_sn, x, z);
    }
    if (type == Mineshaft || type == Ruined_Portal) return 1;
    // Bedrock needs both Java's area check and the biome of its own cell.
    if (!isViableStructurePos(type, &g, x, z, 0)) return 0;
    int id = own_cell_biome(x, z);
    if (biome) *biome = id;
    switch (type)
    {
    case Village:
        return id == plains || id == sunflower_plains || id == meadow || id == desert ||
               id == savanna || id == snowy_plains || id == taiga || id == snowy_taiga;
    case Shipwreck:  return id == beach || id == snowy_beach || isOceanic(id);
    case Ocean_Ruin: return isOceanic(id);
    case Monument:   return isDeepOcean(id);
    default:         return isViableFeatureBiome(g_mc, type, id);
    }
}

/* ---------- finding structures ---------- */

/* Each result is 4 ints: x, z, biome (or -1), flags.
 * flags: 1 = abandoned (zombie) village, 2 = End city with a ship,
 *        4 = giant ruined portal. */
static int put(int *out, int n, int max, int x, int z, int biome, int flags)
{
    if (n >= max) return n;
    out[4 * n] = x; out[4 * n + 1] = z; out[4 * n + 2] = biome; out[4 * n + 3] = flags;
    return n + 1;
}

static int java_viable(int type, int x, int z, int *biome)
{
    int v = isViableStructurePos(type, &g, x, z, 0);
    if (!v) return 0;
    if (type == Village && biome) *biome = v;
    if (g_mc >= MC_1_18 && g_dim == DIM_OVERWORLD &&
        (type == Desert_Pyramid || type == Jungle_Pyramid || type == Mansion) &&
        !isViableStructureTerrain(type, &g, x, z))
        return 0;
    if (type == End_City)
    {
        need_surface();
        if (!isViableEndCityTerrain(&g, &g_sn, x, z)) return 0;
    }
    return 1;
}

static int mineshafts(int x0, int z0, int x1, int z1, int *out, int max)
{
    int cx0 = x0 >> 4, cz0 = z0 >> 4, cx1 = x1 >> 4, cz1 = z1 >> 4, n = 0;
    if (g_bedrock)
    {
        for (int cz = cz0; cz <= cz1; cz++)
            for (int cx = cx0; cx <= cx1; cx++)
                if (be_mineshaft(cx, cz)) n = put(out, n, max, cx * 16 + 8, cz * 16 + 8, -1, 0);
        return n;
    }
    int w = cx1 - cx0 + 1, h = cz1 - cz0 + 1;
    Pos *buf = (Pos *)malloc(sizeof(Pos) * (size_t)(max > 0 ? max : 1));
    if (!buf) return 0;
    int k = getMineshafts(g_mc, g_seed, cx0, cz0, w, h, buf, max);
    if (k > max) k = max;
    for (int i = 0; i < k; i++) n = put(out, n, max, buf[i].x * 16 + 8, buf[i].z * 16 + 8, -1, 0);
    free(buf);
    return n;
}

/* Structures of one type in the block area [x0,x1] x [z0,z1].
 * Returns how many were written to out (4 ints each), or -1 if this type
 * doesn't exist for this edition, version and dimension. */
EXPORT("sm_structures")
int sm_structures(int type, int x0, int z0, int x1, int z1, int *out, int max)
{
    if (type == Mineshaft)
    {
        if (g_dim != DIM_OVERWORLD) return -1;
        return mineshafts(x0, z0, x1, z1, out, max);
    }

    int region, n = 0;
    BeConf bc;
    StructureConfig sc;
    int bedrock_rules = 0;
    if (g_bedrock)
    {
        if (!be_conf(type, &bc) || bc.dim != g_dim) return -1;
        if (bc.spread != BE_JAVA)
        {
            bedrock_rules = 1;
            region = bc.spacing * 16;
        }
    }
    if (!bedrock_rules)
    {
        if (!getStructureConfig(type, g_mc, &sc) || sc.dim != g_dim) return -1;
        region = sc.regionSize * 16;
    }

    int rx0 = floordiv(x0, region), rx1 = floordiv(x1, region);
    int rz0 = floordiv(z0, region), rz1 = floordiv(z1, region);
    for (int rz = rz0; rz <= rz1 && n < max; rz++)
    {
        for (int rx = rx0; rx <= rx1 && n < max; rx++)
        {
            Pos p;
            int ok = bedrock_rules ? be_pos(type, &bc, rx, rz, &p)
                                   : getStructurePos(type, g_mc, g_seed, rx, rz, &p);
            if (!ok) continue;
            if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue;
            int biome = -1, flags = 0;
            if (bedrock_rules ? !be_viable(type, p.x, p.z, &biome)
                              : (g_bedrock ? !be_viable(type, p.x, p.z, &biome)
                                           : !java_viable(type, p.x, p.z, &biome)))
                continue;
            if (!g_bedrock)
            {
                StructureVariant sv;
                if (type == Village && biome >= 0 && g_mc >= MC_1_10 &&
                    getVariant(&sv, Village, g_mc, g_seed, p.x, p.z, biome) && sv.abandoned)
                    flags |= 1;
                if (type == Ruined_Portal || type == Ruined_Portal_N)
                {
                    int b = getBiomeAt(&g, 4, p.x >> 2, surface_y(4), p.z >> 2);
                    if (getVariant(&sv, type, g_mc, g_seed, p.x, p.z, b) && sv.giant) flags |= 4;
                }
                if (type == End_City && g_mc >= MC_1_9)
                {
                    Piece pieces[END_CITY_PIECES_MAX];
                    int np = getEndCityPieces(pieces, g_seed, p.x >> 4, p.z >> 4);
                    for (int i = 0; i < np; i++)
                        if (pieces[i].type == END_SHIP) { flags |= 2; break; }
                }
            }
            n = put(out, n, max, p.x, p.z, biome, flags);
        }
    }
    return n;
}

/* Region size in blocks for a type (0 if it doesn't exist here).
 * The app uses it to grow its search area sensibly. */
EXPORT("sm_region_size")
int sm_region_size(int type)
{
    if (type == Mineshaft) return g_dim == DIM_OVERWORLD ? 16 : 0;
    if (g_bedrock)
    {
        BeConf bc;
        if (!be_conf(type, &bc) || bc.dim != g_dim) return 0;
        if (bc.spread != BE_JAVA) return bc.spacing * 16;
    }
    StructureConfig sc;
    if (!getStructureConfig(type, g_mc, &sc) || sc.dim != g_dim) return 0;
    return sc.regionSize * 16;
}

/* All strongholds (Java only): x, z pairs. Returns the count. */
EXPORT("sm_strongholds")
int sm_strongholds(int *out, int max)
{
    if (g_bedrock || g_dim != DIM_OVERWORLD) return -1;
    StrongholdIter sh;
    initFirstStronghold(&sh, g_mc, g_seed);
    int n = 0;
    while (n < max)
    {
        int more = nextStronghold(&sh, &g);
        out[2 * n] = sh.pos.x;
        out[2 * n + 1] = sh.pos.z;
        n++;
        if (more <= 0) break;
    }
    return n;
}

/* World spawn (Java only). */
EXPORT("sm_spawn")
int sm_spawn(int *out)
{
    if (g_bedrock || g_dim != DIM_OVERWORLD) return 0;
    Pos p = getSpawn(&g);
    out[0] = p.x;
    out[1] = p.z;
    return 1;
}

/* Slime chunks: out[w*h] gets 1 for each slime chunk in the chunk area. */
EXPORT("sm_slime")
int sm_slime(int cx0, int cz0, int w, int h, unsigned char *out)
{
    if (g_dim != DIM_OVERWORLD) return -1;
    for (int j = 0; j < h; j++)
    {
        for (int i = 0; i < w; i++)
        {
            int cx = cx0 + i, cz = cz0 + j, s;
            if (g_bedrock)
            {
                MT m;
                mt_seed(&m, (uint32_t)cx * 0x1f1f1f1fu ^ (uint32_t)cz, 1);
                s = mt_next(&m) % 10 == 0;
            }
            else
            {
                s = isSlimeChunk(g_seed, cx, cz);
            }
            out[j * w + i] = (unsigned char)s;
        }
    }
    return 0;
}

/* End terrain: out[w*h] gets the surface height (0 = void) at the given
 * scale (1, 2, 4 or 8 blocks per cell); x, z are in cells of that scale. */
EXPORT("sm_end_heights")
int sm_end_heights(int scale, int x, int z, int w, int h, float *out)
{
    if (g_dim != DIM_END) return -1;
    need_surface();
    return mapEndSurfaceHeight(out, &g.en, &g_sn, x, z, w, h, scale, 0);
}
