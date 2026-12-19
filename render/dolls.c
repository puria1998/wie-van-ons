// Raymarched stage scene: five vinyl dolls, the middle one in a spotlight, the others pointing at him.
// Output: linear-ish HDR tonemapped RGB, binary PPM.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>

typedef struct { float x, y, z; } v3;
static inline v3 V(float x, float y, float z) { v3 r = {x, y, z}; return r; }
static inline v3 add(v3 a, v3 b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline v3 sub(v3 a, v3 b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline v3 mul(v3 a, float s) { return V(a.x * s, a.y * s, a.z * s); }
static inline v3 vmul(v3 a, v3 b) { return V(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(v3 a) { return sqrtf(dot(a, a)); }
static inline v3 nrm(v3 a) { return mul(a, 1.0f / len(a)); }
static inline v3 cross(v3 a, v3 b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline v3 mixv(v3 a, v3 b, float t) { return add(a, mul(sub(b, a), t)); }
static inline float smoothstepf(float a, float b, float x) { float t = clampf((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline float smin(float a, float b, float k) { float h = clampf(0.5f + 0.5f * (b - a) / k, 0, 1); return mixf(b, a, h) - k * h * (1 - h); }

static float sdSphere(v3 p, float r) { return len(p) - r; }
static float sdEllipsoid(v3 p, v3 r) {
  float k0 = len(V(p.x / r.x, p.y / r.y, p.z / r.z));
  float k1 = len(V(p.x / (r.x * r.x), p.y / (r.y * r.y), p.z / (r.z * r.z)));
  return k0 * (k0 - 1.0f) / k1;
}
static float sdCapsule(v3 p, v3 a, v3 b, float r) {
  v3 pa = sub(p, a), ba = sub(b, a);
  float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1);
  return len(sub(pa, mul(ba, h))) - r;
}
static float sdTorusY(v3 p, float R, float r) { float q = sqrtf(p.x * p.x + p.z * p.z) - R; return sqrtf(q * q + p.y * p.y) - r; }

static float srgb2lin(float c) { return powf(c, 2.2f); }
static v3 hex(unsigned h) { return V(srgb2lin(((h >> 16) & 255) / 255.f), srgb2lin(((h >> 8) & 255) / 255.f), srgb2lin((h & 255) / 255.f)); }

/* materials */
enum { M_NONE, M_SKIN, M_WHITE, M_PUPIL, M_HAIR, M_MOUTH, M_FLOOR, M_CURTAIN, M_PODIUM, M_TONGUE, M_BAND };

typedef struct {
  v3 pos; float s, yaw, cy, sy;
  int hair, eyes, nose, mouth, cheeks, side; /* side: which arm points (+1 local +x, -1, 0 none) */
  unsigned color;
  v3 sh, el, wr, fa, fb, sh2, hip; /* arm points in world space */
  v3 bc; float br; /* bounding sphere */
} Doll;

static Doll D[5];
static int ND = 5;
static v3 TARGET;

typedef struct { float d; int m; int who; } Hit;
static inline void un(Hit *h, float d, int m) { if (d < h->d) { h->d = d; h->m = m; } }

/* Head in local head space (radius 1, centre at origin, facing +z). Returns distance and material. */
static void headSDF(const Doll *c, v3 q, Hit *h) {
  float d = sdSphere(q, 1.0f);
  int m = M_SKIN;
  /* nose */
  v3 nr = c->nose == 0 ? V(0.13f, 0.11f, 0.11f) : c->nose == 1 ? V(0.21f, 0.17f, 0.16f) : V(0.34f, 0.27f, 0.25f);
  float dn = sdEllipsoid(sub(q, V(0, -0.14f, 0.97f)), nr);
  d = smin(d, dn, 0.06f);
  /* mouth carve */
  float dm = 1e9f; int mm = M_MOUTH;
  if (c->mouth == 1) { /* open laugh: half ellipsoid below a line */
    v3 mq = sub(q, V(0, -0.42f, 0.93f));
    dm = fmaxf(sdEllipsoid(mq, V(0.36f, 0.25f, 0.22f)), mq.y - 0.02f);
  } else if (c->mouth == 3) { /* O */
    dm = sdEllipsoid(sub(q, V(0, -0.5f, 0.88f)), V(0.13f, 0.17f, 0.2f));
  }
  if (dm < 1e8f) { float carved = fmaxf(d, -dm); if (-dm > d) m = mm; d = carved; }
  h->d = d; h->m = m;
  if (c->mouth == 1) { /* tongue */
    float dt = sdEllipsoid(sub(q, V(0, -0.58f, 0.8f)), V(0.2f, 0.1f, 0.14f));
    un(h, dt, M_TONGUE);
  }
  if (c->mouth == 0) { /* smile: three short dark capsules along an arc, slightly sunk */
    v3 a = V(-0.27f, -0.36f, 0.93f), b = V(-0.12f, -0.47f, 0.95f), cc = V(0.12f, -0.47f, 0.95f), e = V(0.27f, -0.36f, 0.93f);
    float ds = fminf(fminf(sdCapsule(q, a, b, 0.045f), sdCapsule(q, b, cc, 0.045f)), sdCapsule(q, cc, e, 0.045f));
    un(h, ds, M_PUPIL);
  }
  if (c->mouth == 2) un(h, sdCapsule(q, V(-0.16f, -0.45f, 0.94f), V(0.16f, -0.45f, 0.94f), 0.04f), M_PUPIL);
  /* eyes */
  for (int s = -1; s <= 1; s += 2) {
    v3 ec = V(0.34f * s, 0.14f, 0.0f);
    int type = c->eyes;
    if (type == 3) type = s < 0 ? 0 : 4; /* wink: left dot, right closed arc */
    if (type == 0) {
      v3 p0 = V(ec.x, ec.y, 0.95f);
      un(h, sdEllipsoid(sub(q, p0), V(0.12f, 0.15f, 0.08f)), M_PUPIL);
    } else if (type == 1) {
      v3 p0 = V(ec.x, ec.y + 0.03f, 0.84f);
      un(h, sdSphere(sub(q, p0), 0.27f), M_WHITE);
      v3 look = nrm(V(0.25f * s * -0.3f + 0.05f, 0.05f, 1.0f));
      un(h, sdSphere(sub(q, add(p0, mul(look, 0.2f))), 0.12f), M_PUPIL);
    } else if (type == 2) {
      un(h, sdCapsule(q, V(ec.x - 0.14f, ec.y, 0.95f), V(ec.x + 0.14f, ec.y, 0.95f), 0.04f), M_PUPIL);
    } else if (type == 4) {
      v3 a = V(ec.x - 0.15f, ec.y - 0.03f, 0.95f), b = V(ec.x, ec.y + 0.07f, 0.98f), e = V(ec.x + 0.15f, ec.y - 0.03f, 0.95f);
      un(h, fminf(sdCapsule(q, a, b, 0.05f), sdCapsule(q, b, e, 0.05f)), M_PUPIL);
    }
  }
  /* hair */
  if (c->hair == 1) {
    float dh = sdCapsule(q, V(-0.22f, 0.95f, 0.05f), V(-0.12f, 1.22f, 0.12f), 0.08f);
    dh = fminf(dh, sdCapsule(q, V(0.0f, 0.98f, 0.05f), V(0.03f, 1.3f, 0.1f), 0.08f));
    dh = fminf(dh, sdCapsule(q, V(0.2f, 0.95f, 0.05f), V(0.16f, 1.22f, 0.12f), 0.08f));
    un(h, dh, M_HAIR);
  } else if (c->hair == 2) { /* bowl cut */
    float cap = fmaxf(sdSphere(sub(q, V(0, 0.04f, -0.02f)), 1.08f), -(q.y - 0.36f + 0.55f * fmaxf(0.0f, -q.z)));
    float fr = sdEllipsoid(sub(q, V(0, 0.64f, 0.55f)), V(0.95f, 0.32f, 0.5f));
    un(h, smin(cap, fr, 0.08f), M_HAIR);
  } else if (c->hair == 3) {
    un(h, sdSphere(sub(q, V(0, 1.15f, -0.15f)), 0.38f), M_HAIR);
  } else if (c->hair == 4) {
    float dh = sdSphere(sub(q, V(-0.62f, 0.82f, -0.1f)), 0.38f);
    dh = smin(dh, sdSphere(sub(q, V(0, 1.08f, -0.08f)), 0.42f), 0.08f);
    dh = smin(dh, sdSphere(sub(q, V(0.62f, 0.82f, -0.1f)), 0.38f), 0.08f);
    un(h, dh, M_HAIR);
  } else if (c->hair == 5) {
    v3 tq = sub(q, V(0, 0.64f, 0));
    /* tilt the band slightly */
    un(h, sdTorusY(V(tq.x, tq.y + 0.12f * tq.z, tq.z), 0.79f, 0.1f), M_BAND);
  }
}

static void dollSDF(int i, v3 p, Hit *h) {
  const Doll *c = &D[i];
  float bd = len(sub(p, c->bc)) - c->br;
  if (bd > h->d) return; /* cannot beat what we have */
  if (bd > 0.3f) { if (bd < h->d) { h->d = bd; h->m = M_NONE; h->who = i; } return; }
  v3 r = sub(p, c->pos);
  v3 q = V((c->cy * r.x - c->sy * r.z) / c->s, r.y / c->s, (c->sy * r.x + c->cy * r.z) / c->s);
  float body = sdEllipsoid(q, V(1.15f, 2.05f, 0.95f));
  Hit hh; headSDF(c, sub(q, V(0, 3.0f, 0)), &hh);
  float dd; int mat;
  if (hh.m == M_SKIN) { dd = smin(body, hh.d, 0.22f); mat = M_SKIN; }
  else { dd = fminf(body, hh.d); mat = hh.d < body ? hh.m : M_SKIN; }
  dd *= c->s;
  if (c->side) {
    float s = c->s;
    float a1 = sdCapsule(p, c->sh, c->el, 0.17f * s);
    float a2 = sdCapsule(p, c->el, c->wr, 0.15f * s);
    float hd = sdSphere(sub(p, c->wr), 0.2f * s);
    float fg = sdCapsule(p, c->fa, c->fb, 0.07f * s);
    float other = sdCapsule(p, c->sh2, c->hip, 0.17f * s);
    float dw = smin(smin(smin(a1, a2, 0.06f * s), hd, 0.05f * s), fg, 0.04f * s);
    dw = fminf(dw, other);
    if (dw < dd) mat = M_SKIN;
    dd = smin(dd, dw, 0.1f * s);
  }
  if (dd < h->d) { h->d = dd; h->m = mat; h->who = i; }
}

static float curtainZ(float x) { return -3.6f + 0.16f * sinf(x * 3.3f + 0.6f * sinf(x * 1.3f)) + 0.05f * sinf(x * 9.1f); }

static Hit map(v3 p) {
  Hit h = {1e9f, M_NONE, -1};
  /* floor */
  un(&h, p.y, M_FLOOR);
  /* curtain (not exact; scaled) */
  un(&h, (p.z - curtainZ(p.x)) * 0.8f, M_CURTAIN);
  /* podium: rounded cylinder under the middle doll */
  {
    v3 q = sub(p, V(0, 0, -0.6f));
    float rr = sqrtf(q.x * q.x + q.z * q.z);
    float dx = rr - 1.15f, dy = fabsf(q.y - 0.15f) - 0.15f;
    float rd = 0.05f;
    float od = sqrtf(fmaxf(dx + rd, 0) * fmaxf(dx + rd, 0) + fmaxf(dy + rd, 0) * fmaxf(dy + rd, 0)) + fminf(fmaxf(dx + rd, dy + rd), 0) - rd;
    un(&h, od, M_PODIUM);
  }
  for (int i = 0; i < ND; i++) dollSDF(i, p, &h);
  return h;
}

static v3 normalAt(v3 p) {
  const float e = 0.0008f;
  v3 k1 = V(1, -1, -1), k2 = V(-1, -1, 1), k3 = V(-1, 1, -1), k4 = V(1, 1, 1);
  v3 n = add(add(mul(k1, map(add(p, mul(k1, e))).d), mul(k2, map(add(p, mul(k2, e))).d)),
             add(mul(k3, map(add(p, mul(k3, e))).d), mul(k4, map(add(p, mul(k4, e))).d)));
  return nrm(n);
}

static float hash1(float n) { float s = sinf(n) * 43758.5453f; return s - floorf(s); }
static float hash2(float x, float y) { return hash1(x * 127.1f + y * 311.7f); }
static float vnoise(float x, float y) {
  float ix = floorf(x), iy = floorf(y), fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return mixf(mixf(hash2(ix, iy), hash2(ix + 1, iy), fx), mixf(hash2(ix, iy + 1), hash2(ix + 1, iy + 1), fx), fy);
}
static float fbm(float x, float y) { float a = 0.5f, s = 0; for (int i = 0; i < 4; i++) { s += a * vnoise(x, y); x *= 2.03f; y *= 2.01f; a *= 0.5f; } return s; }

static float softShadow(v3 ro, v3 rd, float tmin, float tmax, float k) {
  float res = 1, ph = 1e10f;
  float t = tmin + 0.05f * hash2(ro.x * 917.3f + ro.z * 131.7f, ro.y * 613.1f + ro.z * 297.9f);
  for (int i = 0; i < 200 && t < tmax; i++) {
    float h = map(add(ro, mul(rd, t))).d;
    res = fminf(res, k * h / t);
    (void)ph;
    if (res < 0.002f) return 0;
    t += clampf(h, 0.005f, 0.05f);
  }
  res = clampf(res, 0, 1);
  return res * res * (3 - 2 * res);
}

static float ao(v3 p, v3 n) {
  float occ = 0, sca = 1;
  for (int i = 0; i < 5; i++) {
    float hr = 0.02f + 0.11f * i;
    float d = map(add(p, mul(n, hr))).d;
    occ += (hr - d) * sca; sca *= 0.8f;
  }
  return clampf(1 - 2.2f * occ, 0, 1);
}

/* lights */
static v3 SPOT_P, SPOT_D; static float SPOT_C0, SPOT_C1;
static float spotFactor(v3 p) {
  v3 l = nrm(sub(p, SPOT_P));
  float c = dot(l, SPOT_D);
  return smoothstepf(SPOT_C1, SPOT_C0, c);
}

static v3 shade(v3 ro, v3 rd, float t, Hit h) {
  v3 p = add(ro, mul(rd, t));
  v3 n = normalAt(p);
  v3 v = mul(rd, -1);
  v3 alb; float spec = 0.3f, shin = 60.f, sheen = 0.f, wrap = 0.25f;
  const Doll *c = h.who >= 0 ? &D[h.who] : NULL;
  switch (h.m) {
  case M_SKIN: {
    alb = hex(c->color);
    /* cheeks: pink blush near cheek positions on the head */
    if (c->cheeks) {
      v3 r = sub(p, c->pos);
      v3 q = V((c->cy * r.x - c->sy * r.z) / c->s, r.y / c->s - 3.0f, (c->sy * r.x + c->cy * r.z) / c->s);
      for (int s = -1; s <= 1; s += 2) {
        float dd = len(sub(q, V(0.58f * s, -0.3f, 0.78f)));
        alb = mixv(alb, hex(0xff4d79), 0.45f * (1 - smoothstepf(0.05f, 0.28f, dd)));
      }
    }
    /* subtle painted variation */
    float nz = fbm(p.x * 9 + p.z * 5, p.y * 9);
    alb = mul(alb, 0.97f + 0.05f * nz);
    spec = 0.45f; shin = 70.f; wrap = 0.35f; sheen = 0.15f;
  } break;
  case M_WHITE: alb = V(0.92f, 0.9f, 0.88f); spec = 1.2f; shin = 300.f; break;
  case M_PUPIL: alb = V(0.012f, 0.008f, 0.012f); spec = 1.4f; shin = 350.f; break;
  case M_HAIR: {
    alb = V(0.02f, 0.015f, 0.02f);
    float st = fbm(p.x * 60 + p.y * 5, p.z * 60);
    alb = mul(alb, 0.8f + 0.6f * st);
    spec = 0.35f; shin = 25.f;
  } break;
  case M_BAND: alb = hex(0x1d1020); spec = 0.6f; shin = 80.f; break;
  case M_MOUTH: alb = V(0.09f, 0.01f, 0.02f); spec = 0.2f; shin = 40.f; break;
  case M_TONGUE: alb = hex(0xe8506a); spec = 0.5f; shin = 60.f; break;
  case M_FLOOR: {
    float plank = floorf(p.x / 0.42f);
    float hz = hash1(plank * 13.1f);
    float off = p.z + hz * 3.0f;
    float seam = smoothstepf(0.0f, 0.015f, fabsf(fmodf(p.x + 1000.f, 0.42f) - 0.0f)) * smoothstepf(0.0f, 0.015f, 0.42f - fmodf(p.x + 1000.f, 0.42f));
    float endseam = smoothstepf(0.0f, 0.02f, fabsf(fmodf(off + 1000.f, 2.4f) - 1.2f) - 1.17f < 0 ? 1 : 0);
    float grain = fbm(p.x * 30.f, off * 2.2f);
    v3 w1 = hex(0x6b3a22), w2 = hex(0x8a5230);
    alb = mixv(w1, w2, 0.35f + 0.5f * grain + 0.25f * (hz - 0.5f));
    alb = mul(alb, 0.55f + 0.45f * seam * endseam);
    spec = 0.35f; shin = 50.f;
  } break;
  case M_CURTAIN: {
    float f = 0.75f + 0.25f * sinf(p.x * 3.3f + 0.6f * sinf(p.x * 1.3f) + 1.4f);
    alb = mul(hex(0x5c1338), f);
    spec = 0.05f; shin = 10.f; sheen = 0.6f; wrap = 0.1f;
  } break;
  case M_PODIUM: {
    v3 q = sub(p, V(0, 0, -0.6f));
    float rr = sqrtf(q.x * q.x + q.z * q.z);
    alb = hex(0x2a1631);
    if (q.y > 0.27f && rr < 1.05f) alb = hex(0x3a2045);
    if (rr > 1.0f && q.y > 0.22f) alb = hex(0xc99a3e); /* gold rim */
    spec = 0.6f; shin = 90.f;
    if (rr > 1.0f && q.y > 0.22f) { spec = 1.0f; shin = 120.f; }
  } break;
  default: alb = V(1, 0, 1);
  }

  v3 col = V(0, 0, 0);
  float occ = ao(p, n);
  /* ambient: purple stage bounce + warm floor bounce */
  float sky = 0.5f + 0.5f * n.y;
  v3 amb = add(mul(V(0.06f, 0.035f, 0.09f), sky), mul(V(0.05f, 0.025f, 0.015f), 1 - sky));
  col = add(col, mul(vmul(alb, amb), 1.6f * occ));

  /* spotlight */
  {
    v3 L = sub(SPOT_P, p); float dist = len(L); L = mul(L, 1 / dist);
    float sf = spotFactor(p);
    if (sf > 0.001f) {
      float ndl = clampf((dot(n, L) + wrap) / (1 + wrap), 0, 1);
      float sh = softShadow(add(p, mul(n, 0.03f)), L, 0.05f, dist, 16.f);
      v3 lc = mul(V(1.0f, 0.86f, 0.66f), 2.4f * sf * sh);
      v3 H = nrm(add(L, v));
      float sp = powf(clampf(dot(n, H), 0, 1), shin) * spec * (shin + 8) / 60.f;
      col = add(col, vmul(lc, add(mul(alb, ndl), V(sp, sp, sp))));
    }
  }
  /* soft front key from the audience (warm-pink), with shadows */
  {
    v3 L = nrm(V(-0.45f, 0.55f, 1.0f));
    float ndl = clampf((dot(n, L) + wrap) / (1 + wrap), 0, 1);
    float sh = ndl > 0 ? softShadow(add(p, mul(n, 0.035f)), L, 0.06f, 8.f, 6.f) : 0;
    v3 lc = mul(V(1.0f, 0.72f, 0.75f), 1.25f * sh);
    v3 H = nrm(add(L, v));
    float sp = powf(clampf(dot(n, H), 0, 1), shin) * spec * (shin + 8) / 80.f;
    col = add(col, vmul(lc, add(mul(alb, ndl), V(sp, sp, sp))));
  }
  /* cool fill from the right, no shadow */
  {
    v3 L = nrm(V(0.8f, 0.3f, 0.6f));
    float ndl = clampf((dot(n, L) + wrap) / (1 + wrap), 0, 1);
    col = add(col, vmul(mul(V(0.35f, 0.4f, 0.75f), 0.45f * (0.5f + 0.5f * occ)), mul(alb, ndl)));
  }
  /* magenta rim from behind */
  {
    v3 L = nrm(V(0.1f, 0.45f, -1.0f));
    float rim = powf(1 - clampf(dot(n, v), 0, 1), 3.0f) * clampf(dot(n, L) + 0.4f, 0, 1);
    col = add(col, mul(V(0.9f, 0.35f, 0.8f), rim * 0.55f * occ * (h.m == M_FLOOR || h.m == M_CURTAIN ? 0.15f : 1.0f)));
  }
  /* clear-coat reflection of the stage on glossy surfaces */
  if (h.m != M_CURTAIN && h.m != M_MOUTH) {
    v3 R = sub(rd, mul(n, 2 * dot(rd, n)));
    float fres = 0.04f + 0.96f * powf(1 - clampf(dot(n, v), 0, 1), 5.0f);
    v3 env = R.y > 0 ? mixv(V(0.05f, 0.008f, 0.025f), V(0.02f, 0.01f, 0.03f), clampf(R.y * 1.5f, 0, 1))
                     : V(0.06f, 0.03f, 0.018f);
    v3 toSpot = nrm(sub(SPOT_P, p));
    float sp = powf(clampf(dot(R, toSpot), 0, 1), 900.f) * 30.f;
    env = add(env, mul(V(1.0f, 0.9f, 0.75f), sp));
    float coat = h.m == M_FLOOR ? 0.35f : (h.m == M_WHITE || h.m == M_PUPIL) ? 1.0f : 0.8f;
    col = add(col, mul(env, fres * coat * occ));
  }
  /* fabric sheen / vinyl fresnel */
  if (sheen > 0) {
    float fr = powf(1 - clampf(dot(n, v), 0, 1), 4.0f);
    col = add(col, mul(alb, sheen * fr * 2.0f * occ));
  }
  return col;
}

/* in-scattered light from the spotlight cone along the view ray */
static v3 volume(v3 ro, v3 rd, float tmax, float jitter) {
  const int N = 56;
  float tm = fminf(tmax, 14.f);
  float dt = tm / N, acc = 0;
  for (int i = 0; i < N; i++) {
    float t = (i + jitter) * dt;
    v3 p = add(ro, mul(rd, t));
    float sf = spotFactor(p);
    if (sf <= 0) continue;
    float dist = len(sub(p, SPOT_P));
    float fall = 1.0f / (1.0f + 0.04f * dist * dist);
    float haze = 0.75f + 0.5f * fbm(p.x * 1.7f + p.y * 0.6f, p.y * 1.3f - p.z * 0.8f);
    float floorFade = smoothstepf(0.0f, 0.6f, p.y);
    acc += sf * fall * haze * floorFade * dt;
  }
  return mul(V(1.0f, 0.88f, 0.72f), acc * 0.3f);
}

static void setupDoll(Doll *c, float x, float z, float y0, float s, float yaw, unsigned col, int hair, int eyes, int nose, int mouth, int cheeks, int side) {
  c->pos = V(x, y0, z); c->s = s; c->yaw = yaw; c->cy = cosf(yaw); c->sy = sinf(yaw);
  c->color = col; c->hair = hair; c->eyes = eyes; c->nose = nose; c->mouth = mouth; c->cheeks = cheeks; c->side = side;
  c->bc = add(c->pos, V(0, 1.9f * s, 0)); c->br = 3.4f * s;
  if (side) {
    /* local -> world */
    #define L2W(lx, ly, lz) add(c->pos, mul(V(c->cy * (lx) + c->sy * (lz), (ly), -c->sy * (lx) + c->cy * (lz)), s))
    v3 sh = L2W(0.95f * side, 1.55f, 0.05f);
    v3 aim = fabsf(x) > 2.0f ? add(TARGET, V(0, 2.4f, 0.9f)) : add(TARGET, V(0, 0.9f, 2.2f));
    v3 dir = nrm(sub(aim, sh));
    v3 el = add(sh, mul(nrm(add(dir, V(0, -0.25f, 0.25f))), 1.1f * s));
    v3 d2 = nrm(sub(aim, el));
    v3 wr = add(el, mul(d2, 1.1f * s));
    v3 d3 = nrm(sub(aim, wr));
    c->sh = sh; c->el = el; c->wr = wr;
    c->fa = add(wr, mul(d3, 0.12f * s)); c->fb = add(wr, mul(d3, 0.42f * s));
    c->sh2 = L2W(-0.95f * side, 1.45f, 0.0f); c->hip = L2W(-1.12f * side, 0.55f, 0.2f);
    #undef L2W
  }
}

int main(int argc, char **argv) {
  int W = argc > 1 ? atoi(argv[1]) : 960, H = argc > 2 ? atoi(argv[2]) : 600;
  int SS = argc > 3 ? atoi(argv[3]) : 1;
  const char *out = argc > 4 ? argv[4] : "out.ppm";

  float podium = 0.3f;
  float cs = 0.66f;
  TARGET = V(0, podium + 3.0f * cs, -0.6f);
  setupDoll(&D[0], 0.0f, -0.6f, podium, cs, 0.0f, 0x4dabf7, 1, 1, 2, 3, 1, 0);
  setupDoll(&D[1], -3.45f, 0.4f, 0, 0.52f, 0.62f, 0xff6b6b, 2, 3, 0, 1, 0, 1);
  setupDoll(&D[2], -1.3f, 3.0f, 0, 0.45f, 0.38f, 0x20c997, 4, 0, 1, 0, 1, 1);
  setupDoll(&D[3], 1.3f, 3.0f, 0, 0.45f, -0.38f, 0xf783ac, 3, 2, 0, 1, 1, -1);
  setupDoll(&D[4], 3.45f, 0.4f, 0, 0.52f, -0.62f, 0xffa94d, 5, 1, 1, 0, 0, -1);

  SPOT_P = V(0.0f, 8.5f, 2.6f);
  SPOT_D = nrm(sub(V(0, 1.2f, -0.6f), SPOT_P));
  SPOT_C0 = cosf(9.5f * (float)M_PI / 180.f); SPOT_C1 = cosf(12.5f * (float)M_PI / 180.f);

  v3 ro = V(0.0f, 2.7f, 8.4f), ta = V(0.0f, 1.25f, 0.0f);
  v3 fw = nrm(sub(ta, ro)), rt = nrm(cross(fw, V(0, 1, 0))), up = cross(rt, fw);
  float fl = 1.0f / tanf(28.5f * (float)M_PI / 180.f); /* horizontal half fov 27 deg */

  float *img = malloc(sizeof(float) * 3 * W * H);
  float *dep = malloc(sizeof(float) * W * H);
  #pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < H; y++) {
    for (int x = 0; x < W; x++) {
      v3 acc = V(0, 0, 0); float dsum = 0;
      for (int sy = 0; sy < SS; sy++)
        for (int sx = 0; sx < SS; sx++) {
          float u = ((x + (sx + 0.5f) / SS) / W * 2 - 1);
          float vv = -((y + (sy + 0.5f) / SS) / H * 2 - 1) * H / W;
          v3 rd = nrm(add(add(mul(rt, u), mul(up, vv)), mul(fw, fl)));
          float t = 0.05f; Hit h = {1e9f, 0, -1}; int hit = 0;
          for (int i = 0; i < 220 && t < 40.f; i++) {
            h = map(add(ro, mul(rd, t)));
            if (h.d < 0.0006f * t && h.m != M_NONE) { hit = 1; break; }
            t += h.d * 0.9f;
          }
          v3 col = hit ? shade(ro, rd, t, h) : V(0.01f, 0.005f, 0.015f);
          float jit = hash2(x * 1.3f + sx, y * 1.7f + sy);
          col = add(col, volume(ro, rd, hit ? t : 30.f, jit));
          acc = add(acc, col); dsum += hit ? t * dot(rd, fw) : 40.f;
        }
      acc = mul(acc, 1.0f / (SS * SS));
      dep[y * W + x] = dsum / (SS * SS);
      img[3 * (y * W + x) + 0] = acc.x; img[3 * (y * W + x) + 1] = acc.y; img[3 * (y * W + x) + 2] = acc.z;
    }
  }
  FILE *f = fopen(out, "wb");
  fprintf(f, "PF\n%d %d\n-1.0\n", W, H);
  /* PFM is bottom-to-top */
  for (int y = H - 1; y >= 0; y--) fwrite(img + 3 * y * W, sizeof(float), 3 * W, f);
  fclose(f);
  char dn[512]; snprintf(dn, sizeof dn, "%s.depth", out);
  f = fopen(dn, "wb"); fwrite(dep, sizeof(float), W * H, f); fclose(f);
  return 0;
}
