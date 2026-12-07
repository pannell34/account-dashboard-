/* A tiny C library, just enough for cubiomes to run in the browser.
 *
 * Memory: blocks are rounded up to a power of two and kept on a free list
 * per size, so memory that cubiomes frees is reused. Nothing is handed back
 * to the browser, which is fine for a map app.
 * Math: sin, cos, exp, ... come from JavaScript's Math (see engine.js).
 * Printing and files do nothing.
 */
#include <stddef.h>
#include <stdint.h>
#include <stdarg.h>
#include "stdlib.h"
#include "string.h"
#include "stdio.h"
#include "math.h"

extern unsigned char __heap_base;

#define NCLASS 40
#define HDR 16 /* keeps every block 16-byte aligned */

static uintptr_t heap_top;
static void *free_list[NCLASS];

static int size_class(size_t n)
{
    int c = 4; /* 16 bytes minimum */
    while (((size_t)1 << c) < n + HDR) c++;
    return c;
}

static void *grab(size_t bytes)
{
    if (!heap_top) heap_top = ((uintptr_t)&__heap_base + 15) & ~(uintptr_t)15;
    uintptr_t start = heap_top, end = start + bytes;
    uintptr_t have = __builtin_wasm_memory_size(0) * 65536u;
    if (end > have)
    {
        uintptr_t pages = (end - have + 65535u) / 65536u;
        if (__builtin_wasm_memory_grow(0, pages) == (size_t)-1) return 0;
    }
    heap_top = end;
    return (void *)start;
}

void *malloc(size_t n)
{
    int c = size_class(n);
    if (c >= NCLASS) return 0;
    unsigned char *b = free_list[c];
    if (b) free_list[c] = *(void **)(b + HDR);
    else if (!(b = grab((size_t)1 << c))) return 0;
    *(int *)b = c;
    return b + HDR;
}

void free(void *p)
{
    if (!p) return;
    unsigned char *b = (unsigned char *)p - HDR;
    int c = *(int *)b;
    *(void **)p = free_list[c];
    free_list[c] = b;
}

void *calloc(size_t n, size_t m)
{
    size_t t = n * m;
    void *p = malloc(t);
    if (p) memset(p, 0, t);
    return p;
}

void *realloc(void *p, size_t n)
{
    if (!p) return malloc(n);
    unsigned char *b = (unsigned char *)p - HDR;
    size_t cap = ((size_t)1 << *(int *)b) - HDR;
    if (n <= cap) return p;
    void *q = malloc(n);
    if (q) { memcpy(q, p, cap); free(p); }
    return q;
}

/* With bulk memory these become single WebAssembly instructions. */
void *memset(void *d, int c, size_t n) { __builtin_memset(d, c, n); return d; }
void *memcpy(void *d, const void *s, size_t n) { __builtin_memcpy(d, s, n); return d; }
void *memmove(void *d, const void *s, size_t n) { __builtin_memmove(d, s, n); return d; }

int memcmp(const void *a, const void *b, size_t n)
{
    const unsigned char *x = a, *y = b;
    for (size_t i = 0; i < n; i++)
        if (x[i] != y[i]) return x[i] < y[i] ? -1 : 1;
    return 0;
}

size_t strlen(const char *s) { size_t n = 0; while (s[n]) n++; return n; }

int strcmp(const char *a, const char *b)
{
    while (*a && *a == *b) { a++; b++; }
    return (unsigned char)*a - (unsigned char)*b;
}

_Noreturn void exit(int code) { (void)code; __builtin_trap(); }
_Noreturn void abort(void) { __builtin_trap(); }

int printf(const char *f, ...) { (void)f; return 0; }
int fprintf(FILE *s, const char *f, ...) { (void)s; (void)f; return 0; }
int sprintf(char *s, const char *f, ...) { (void)f; if (s) *s = 0; return 0; }
int snprintf(char *s, size_t n, const char *f, ...) { (void)f; if (s && n) *s = 0; return 0; }
int puts(const char *s) { (void)s; return 0; }
FILE *fopen(const char *p, const char *m) { (void)p; (void)m; return 0; }
int fclose(FILE *f) { (void)f; return 0; }
size_t fwrite(const void *p, size_t a, size_t b, FILE *f) { (void)p; (void)a; (void)f; return b; }
size_t fread(void *p, size_t a, size_t b, FILE *f) { (void)p; (void)a; (void)b; (void)f; return 0; }
int fflush(FILE *f) { (void)f; return 0; }
int fscanf(FILE *f, const char *fmt, ...) { (void)f; (void)fmt; return EOF; }
int sscanf(const char *s, const char *fmt, ...) { (void)s; (void)fmt; return EOF; }
int fgetc(FILE *f) { (void)f; return EOF; }
int fputc(int c, FILE *f) { (void)f; return c; }
int feof(FILE *f) { (void)f; return 1; }

void rewind(FILE *f) { (void)f; }
long ftell(FILE *f) { (void)f; return 0; }
int fseek(FILE *f, long o, int w) { (void)f; (void)o; (void)w; return -1; }

char *strstr(const char *h, const char *n)
{
    if (!*n) return (char *)h;
    for (; *h; h++)
    {
        const char *a = h, *b = n;
        while (*a && *b && *a == *b) { a++; b++; }
        if (!*b) return (char *)h;
    }
    return 0;
}

long strtol(const char *s, char **end, int base)
{
    long v = 0; int neg = 0;
    while (*s == ' ' || *s == '\t') s++;
    if (*s == '-' || *s == '+') neg = *s++ == '-';
    if ((base == 0 || base == 16) && s[0] == '0' && (s[1] == 'x' || s[1] == 'X')) { s += 2; base = 16; }
    if (base == 0) base = 10;
    for (;; s++)
    {
        int d;
        if (*s >= '0' && *s <= '9') d = *s - '0';
        else if (*s >= 'a' && *s <= 'z') d = *s - 'a' + 10;
        else if (*s >= 'A' && *s <= 'Z') d = *s - 'A' + 10;
        else break;
        if (d >= base) break;
        v = v * base + d;
    }
    if (end) *end = (char *)s;
    return neg ? -v : v;
}

static unsigned rand_state = 1;
void srand(unsigned s) { rand_state = s; }
int rand(void) { rand_state = rand_state * 1103515245u + 12345u; return (int)((rand_state >> 16) & 0x7fff); }

/* Error function (Abramowitz & Stegun 7.1.26); cubiomes only uses it in
 * statistics helpers this app doesn't call. */
double erf(double x)
{
    double s = x < 0 ? -1 : 1, a = x < 0 ? -x : x;
    double t = 1.0 / (1.0 + 0.3275911 * a);
    double y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
    return s * y;
}

/* From JavaScript (engine.js passes Math's functions in). */
#define JS(name) __attribute__((import_module("env"), import_name(name)))
JS("sin")   double js_sin(double);
JS("cos")   double js_cos(double);
JS("tan")   double js_tan(double);
JS("atan")  double js_atan(double);
JS("atan2") double js_atan2(double, double);
JS("exp")   double js_exp(double);
JS("log")   double js_log(double);
JS("pow")   double js_pow(double, double);
double sin(double x) { return js_sin(x); }
double cos(double x) { return js_cos(x); }
double tan(double x) { return js_tan(x); }
double atan(double x) { return js_atan(x); }
double atan2(double y, double x) { return js_atan2(y, x); }
double exp(double x) { return js_exp(x); }
double log(double x) { return js_log(x); }
double pow(double x, double y) { return js_pow(x, y); }
