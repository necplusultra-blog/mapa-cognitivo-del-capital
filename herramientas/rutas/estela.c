// Endereza las rutas por círculos máximos sin tocar tierra, las muestrea y dibuja la estela del tráfico (barcos por km²).
// Entrada: estela.ent (int32 n; por ruta: int32 puntos, clase; float barcos/día; float[3*puntos]) y costa.f32 (km a la costa, 4096×2048, tierra < 0).
// Salida: estela.f32 (4 canales 4096×2048) y rutas.f32 (por ruta: km y M puntos × [x,y,z,fracción]).   gcc -O3 -march=native -ffast-math -o estela estela.c -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define W 4096
#define H 2048
#define M 96
#define RT 6371.f
typedef struct { float x, y, z; } V;
static float *D, *O; static unsigned long long se = 88172645463325252ULL;
static float az(void) { se ^= se << 13; se ^= se >> 7; se ^= se << 17; return (se >> 40) / 16777216.f; }
static float gauss(void) { return sqrtf(-2 * logf(az() + 1e-7f)) * cosf(6.2831853f * az()); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V nor(V a) { float k = 1 / sqrtf(dot(a, a) + 1e-20f); return (V){a.x * k, a.y * k, a.z * k}; }
static inline V mez(V a, V b, float t) { float w = acosf(fmaxf(-1, fminf(1, dot(a, b)))); if (w < 1e-5f) return a; float s = 1 / sinf(w), p = sinf((1 - t) * w) * s, q = sinf(t * w) * s; return (V){a.x * p + b.x * q, a.y * p + b.y * q, a.z * p + b.z * q}; }
static inline void uv(V p, float *u, float *v) { *u = (atan2f(p.y, p.x) / 6.2831853f + .5f) * W; *v = (.5f - asinf(fmaxf(-1, fminf(1, p.z))) / 3.14159265f) * H; }
static inline float costa(V p) { float u, v; uv(p, &u, &v); int i = ((int)u) & (W - 1), j = (int)v; j = j < 0 ? 0 : j >= H ? H - 1 : j; return D[j * W + i]; }
static float ang(V a, V b) { return acosf(fmaxf(-1, fminf(1, dot(a, b)))); }
static int libre(V a, V b) {            // ¿el círculo máximo entre a y b va por agua?
  float w = ang(a, b), km = w * RT; if (w > .75f) return 0; int n = (int)(km / 9) + 1; float da = costa(a), db = costa(b), mn = fminf(22, fmaxf(3, fminf(da, db) * .7f));
  for (int i = 1; i < n; i++) { float s = km * i / n, m = fminf(s, km - s) < 45 ? 1 : mn; if (costa(mez(a, b, (float)i / n)) < m) return 0; } return 1; }
int main(int c, char **v) {
  char f[512]; D = malloc(W * H * 4); O = calloc(W * H * 4, 4); sprintf(f, "%s/costa.f32", v[1]); FILE *h = fopen(f, "rb"); fread(D, 4, W * H, h); fclose(h);
  sprintf(f, "%s/estela.ent", v[1]); h = fopen(f, "rb"); int n; fread(&n, 4, 1, h); sprintf(f, "%s/rutas.f32", v[1]); FILE *g = fopen(f, "wb"); float K = atof(v[2]); long trazos = 0;
  V *p = malloc(sizeof(V) * 4000), *q = malloc(sizeof(V) * 4000), *d = malloc(sizeof(V) * 9000), *e = malloc(sizeof(V) * 9000); float *dc = malloc(4 * 9000), *ds = malloc(4 * 9000);
  for (int r = 0; r < n; r++) {
    int m, cl; float fl; fread(&m, 4, 1, h); fread(&cl, 4, 1, h); fread(&fl, 4, 1, h); fread(p, sizeof(V), m, h);
    int k = 0, i = 0; q[k++] = p[0];                                   // de cada punto se salta al más lejano que se alcanza por agua
    while (i < m - 1) { int j = i + 1, s = 1; while (j + s < m && libre(p[i], p[j + s])) { j += s; s *= 2; } while (s > 0) { if (j + s < m && libre(p[i], p[j + s])) j += s; s /= 2; } i = j; q[k++] = p[i]; }
    int t = 0; for (i = 0; i < k - 1 && t < 8800; i++) { float w = ang(q[i], q[i + 1]); int z = (int)(w * RT / 8) + 1; for (int j = 0; j < z && t < 8800; j++) d[t++] = mez(q[i], q[i + 1], (float)j / z); } d[t++] = q[k - 1];
    for (int a = 0; a < 60; a++) { int paso = a < 20 ? 6 : a < 40 ? 3 : 1; memcpy(e, d, sizeof(V) * t); for (i = paso; i < t - paso; i++) { V b = nor((V){e[i - paso].x + e[i + paso].x + 2 * e[i].x, e[i - paso].y + e[i + paso].y + 2 * e[i].y, e[i - paso].z + e[i + paso].z + 2 * e[i].z}); float x = costa(b), y = costa(e[i]); if (x >= 18 || x >= y - .1f) d[i] = b; } }
    float km = 0; for (i = 0; i < t; i++) { dc[i] = fmaxf(0, costa(d[i])); if (i) km += ang(d[i - 1], d[i]) * RT; }
    float mx = 0; for (i = 0; i < t; i++) { ds[i] = i ? fminf(dc[i], ds[i - 1] + 1.6f) : dc[i]; } for (i = t - 2; i >= 0; i--) ds[i] = fminf(ds[i], ds[i + 1] + 1.6f);
    // muestras: más juntas donde la ruta gira o pasa cerca de la costa
    float ac = 0; float *cu = dc; cu[0] = 0; float total = 0; for (i = 1; i < t; i++) { float gi = i < t - 1 ? ang(nor((V){d[i].x - d[i - 1].x, d[i].y - d[i - 1].y, d[i].z - d[i - 1].z}), nor((V){d[i + 1].x - d[i].x, d[i + 1].y - d[i].y, d[i + 1].z - d[i].z})) : 0; ac += 8 * (1 + 5 * expf(-ds[i] / 45)) + gi * 900; cu[i] = ac; }
    fwrite(&km, 4, 1, g); int j = 0; float rec = 0; for (int s = 0; s < M; s++) { float me = ac * s / (M - 1); while (j < t - 2 && cu[j + 1] < me) j++; float x = (me - cu[j]) / fmaxf(1e-6f, cu[j + 1] - cu[j]); V a = nor(mez(d[j], d[j + 1], fminf(1, fmaxf(0, x)))); float sal[4] = {a.x, a.y, a.z, fminf(1, (j + fminf(1, fmaxf(0, x))) / (t - 1))}; fwrite(sal, 4, 4, g); }
    float ne = fl * K; int nt = (int)ne + (az() < ne - (int)ne);       // un trazo por barco
    for (int a = 0; a < nt; a++) { trazos++; float g1 = gauss() * .62f, f1 = az() * 6.283f, f2 = az() * 6.283f, l1 = 900 + az() * 1400, l2 = 260 + az() * 300;
      for (i = 0; i < t - 1; i++) { float sg = fminf(95, ds[i] * .42f) + 1.2f, s = i * 8.f, of = sg * (g1 + .42f * sinf(s / l1 * 6.283f + f1) + .16f * sinf(s / l2 * 6.283f + f2)) / RT;
        V dir = {d[i + 1].x - d[i].x, d[i + 1].y - d[i].y, d[i + 1].z - d[i].z}, l = nor((V){d[i].y * dir.z - d[i].z * dir.y, d[i].z * dir.x - d[i].x * dir.z, d[i].x * dir.y - d[i].y * dir.x});
        for (int z = 0; z < 2; z++) { V b = {d[i].x + dir.x * z * .5f + l.x * of, d[i].y + dir.y * z * .5f + l.y * of, d[i].z + dir.z * z * .5f + l.z * of}; b = nor(b); float u, w; uv(b, &u, &w); u -= .5f; w -= .5f; int x = (int)floorf(u), y = (int)floorf(w); if (y < 0 || y >= H - 1) continue; float fx = u - x, fy = w - y, pe = .5f / sqrtf(fmaxf(.01f, 1 - b.z * b.z)); x &= W - 1; int x1 = (x + 1) & (W - 1);
          O[(y * W + x) * 4 + cl] += pe * (1 - fx) * (1 - fy); O[(y * W + x1) * 4 + cl] += pe * fx * (1 - fy); O[((y + 1) * W + x) * 4 + cl] += pe * (1 - fx) * fy; O[((y + 1) * W + x1) * 4 + cl] += pe * fx * fy; } } } }
  fclose(g); sprintf(f, "%s/estela.f32", v[1]); h = fopen(f, "wb"); fwrite(O, 4, W * H * 4, h); fclose(h); printf("%d rutas, %ld trazos\n", n, trazos); return 0; }
