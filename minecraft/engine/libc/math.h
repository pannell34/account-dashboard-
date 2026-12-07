/* Math for the browser build: the basics are WebAssembly instructions,
 * the rest come from JavaScript's Math object (imported in libc.c). */
#ifndef SM_MATH_H
#define SM_MATH_H
#define M_PI 3.14159265358979323846
#define INFINITY (__builtin_inf())
#define NAN (__builtin_nan(""))
#define HUGE_VAL (__builtin_huge_val())
static inline double floor(double x) { return __builtin_floor(x); }
static inline double ceil(double x) { return __builtin_ceil(x); }
static inline double sqrt(double x) { return __builtin_sqrt(x); }
static inline double fabs(double x) { return __builtin_fabs(x); }
static inline double trunc(double x) { return __builtin_trunc(x); }
static inline float floorf(float x) { return __builtin_floorf(x); }
static inline float ceilf(float x) { return __builtin_ceilf(x); }
static inline float sqrtf(float x) { return __builtin_sqrtf(x); }
static inline float fabsf(float x) { return __builtin_fabsf(x); }
static inline double fmin(double a, double b) { return __builtin_fmin(a, b); }
static inline double fmax(double a, double b) { return __builtin_fmax(a, b); }
static inline double copysign(double a, double b) { return __builtin_copysign(a, b); }
/* C round(): halves go away from zero. x - trunc(x) is exact. */
static inline double round(double x)
{
    double t = __builtin_trunc(x);
    if (__builtin_fabs(x - t) >= 0.5) t += __builtin_copysign(1.0, x);
    return t;
}
static inline float roundf(float x) { return (float) round(x); }
static inline long lround(double x) { return (long) round(x); }
static inline long long llround(double x) { return (long long) round(x); }
static inline double fmod(double a, double b) { return a - b * __builtin_trunc(a / b); }
double sin(double x);
double cos(double x);
double tan(double x);
double atan(double x);
double atan2(double y, double x);
double exp(double x);
double log(double x);
double pow(double x, double y);
static inline float sinf(float x) { return (float) sin(x); }
static inline float cosf(float x) { return (float) cos(x); }
static inline float expf(float x) { return (float) exp(x); }
static inline float logf(float x) { return (float) log(x); }
static inline float powf(float x, float y) { return (float) pow(x, y); }
static inline double nan(const char *s) { (void)s; return __builtin_nan(""); }
double erf(double x);
#define isnan(x) __builtin_isnan(x)
#define isinf(x) __builtin_isinf(x)
#endif
