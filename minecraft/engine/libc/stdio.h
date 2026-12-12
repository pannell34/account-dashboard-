/* Printing and files do nothing in the browser build. */
#ifndef SM_STDIO_H
#define SM_STDIO_H
#include <stddef.h>
#include <stdarg.h>
typedef struct SM_FILE FILE;
#define stderr ((FILE *)0)
#define stdout ((FILE *)0)
#define EOF (-1)
int printf(const char *fmt, ...);
int fprintf(FILE *f, const char *fmt, ...);
int sprintf(char *s, const char *fmt, ...);
int snprintf(char *s, size_t n, const char *fmt, ...);
int puts(const char *s);
FILE *fopen(const char *path, const char *mode);
int fclose(FILE *f);
size_t fwrite(const void *p, size_t sz, size_t n, FILE *f);
size_t fread(void *p, size_t sz, size_t n, FILE *f);
int fflush(FILE *f);
int fscanf(FILE *f, const char *fmt, ...);
int sscanf(const char *s, const char *fmt, ...);
int fgetc(FILE *f);
int fputc(int c, FILE *f);
int feof(FILE *f);
void rewind(FILE *f);
long ftell(FILE *f);
int fseek(FILE *f, long off, int whence);
#define SEEK_SET 0
#define SEEK_END 2
#endif
