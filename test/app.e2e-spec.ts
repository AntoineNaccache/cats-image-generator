// Set env before AppModule is imported so JwtModule picks up the secret
process.env.JWT_SECRET = 'test-secret-e2e';

// Mock jose so the AuthGuard verifies our HS256 test tokens instead of hitting Supabase JWKS
jest.mock('jose', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const jwtLib = require('jsonwebtoken');
  return {
    createRemoteJWKSet: () => 'mock-jwks',
    jwtVerify: async (token: string) => {
      const payload = jwtLib.verify(token, 'test-secret-e2e');
      return { payload };
    },
  };
});

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as jwt from 'jsonwebtoken';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AppModule } from '../src/app.module';
import { SupabaseService } from '../src/supabase/supabase.service';
import { CatsImagesGenerator } from '../src/cats/cats-image-generator.service';

const TEST_JWT_SECRET = 'test-secret-e2e';

// ---------------------------------------------------------------------------
// Supabase mock — chainable query builder that resolves to test data
// ---------------------------------------------------------------------------
function buildQueryBuilder(countOverride = 0) {
  const qb: any = {};
  ['select', 'insert', 'update', 'delete', 'eq', 'is', 'not', 'gte', 'order'].forEach((m) => {
    qb[m] = jest.fn().mockReturnValue(qb);
  });
  qb.single = jest
    .fn()
    .mockResolvedValue({ data: { id: 'cat-uuid-1', name: null, age: 5, breed: 'Persian', image_path: 'http://test.url/renaissance.png', user_id: 'test-id' }, error: null });
  // Makes `await supabase.from(...).select(...)...` resolve (non-.single() chains)
  // count is returned for countTodayByUser(); data is used by findAll() etc.
  qb.then = (resolve: any, reject: any) =>
    Promise.resolve({
      data: [{ id: '1', name: 'Whiskers', age: 3, breed: 'Siamese', image_path: null }],
      error: null,
      count: countOverride,
    }).then(resolve, reject);
  return qb;
}

function buildSupabaseMock(countOverride = 0) {
  return {
    getClient: () => ({
      from: () => buildQueryBuilder(countOverride),
      storage: {
        from: () => ({
          upload: jest.fn().mockResolvedValue({ error: null }),
          getPublicUrl: jest
            .fn()
            .mockReturnValue({ data: { publicUrl: 'http://test.url/img.png' } }),
        }),
      },
    }),
  };
}

const mockSupabaseService = buildSupabaseMock(0);

// ---------------------------------------------------------------------------
// CatsImagesGenerator mock — skip the Mistral API call
// ---------------------------------------------------------------------------
const mockImageGenerator = {
  generate_image: jest.fn().mockResolvedValue({ buffer: Buffer.from('fake-image-data'), publicUrl: 'http://test.url/img.png' }),
  generate_renaissance_portrait: jest.fn().mockResolvedValue({
    buffer: Buffer.from('fake-renaissance-data'),
    publicUrl: 'http://test.url/renaissance.png',
    breed: 'Persian',
    age: 5,
    painting: { title: 'Portrait of a Nobleman', artist: 'Raphael Sanzio', date: '1505', imageUrl: undefined },
  }),
  renaissance_config: { generateAutoName: jest.fn().mockReturnValue('Biscuit de Sanzio') },
  filename: 'http://test.url/img.png',
};

// ---------------------------------------------------------------------------
// JWT helpers
// ---------------------------------------------------------------------------
function makeToken(role: 'user' | 'admin') {
  return jwt.sign(
    { sub: 'test-id', email: `test-${role}@example.com`, app_metadata: { role } },
    TEST_JWT_SECRET,
    { expiresIn: '1h' },
  );
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('Access Control (e2e)', () => {
  let app: INestApplication;
  const userToken = makeToken('user');
  const adminToken = makeToken('admin');

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(SupabaseService)
      .useValue(mockSupabaseService)
      .overrideProvider(CatsImagesGenerator)
      .useValue(mockImageGenerator)
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    app.useLogger(false);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // -------------------------------------------------------------------------
  describe('Public routes', () => {
    it('GET / → 200', () => {
      return request(app.getHttpServer()).get('/').expect(200);
    });

    it('GET /cats → 200 without a token', () => {
      return request(app.getHttpServer()).get('/cats').expect(200);
    });
  });

  // -------------------------------------------------------------------------
  describe('Protected routes — no token', () => {
    it('GET /cats/processed → 401', () => {
      return request(app.getHttpServer()).get('/cats/processed').expect(401);
    });

    it('POST /cats → 401', () => {
      return request(app.getHttpServer()).post('/cats').expect(401);
    });

    it('POST /cats/generate/renaissance → 401', () => {
      return request(app.getHttpServer()).post('/cats/generate/renaissance').expect(401);
    });

    it('POST /cats/generate/fruit → 401', () => {
      return request(app.getHttpServer()).post('/cats/generate/fruit').expect(401);
    });

    it('PATCH /cats/:id → 401', () => {
      return request(app.getHttpServer()).patch('/cats/cat-uuid-1').send({ name: 'Whiskers' }).expect(401);
    });

    it('GET /auth/profile → 401', () => {
      return request(app.getHttpServer()).get('/auth/profile').expect(401);
    });
  });

  // -------------------------------------------------------------------------
  describe('Protected routes — regular user token', () => {
    it('GET /cats/processed → 200', () => {
      return request(app.getHttpServer())
        .get('/cats/processed')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });

    it('POST /cats → 201 with valid body', () => {
      return request(app.getHttpServer())
        .post('/cats')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Mittens', age: 2, breed: 'Tabby' })
        .expect(201);
    });

    it('POST /cats/generate/renaissance → 201 and returns catId + imageUrl', () => {
      return request(app.getHttpServer())
        .post('/cats/generate/renaissance')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(201)
        .expect((res) => {
          expect(res.body.catId).toBeDefined();
          expect(res.body.imageUrl).toBeDefined();
          expect(res.body.breed).toBeDefined();
          expect(res.body.age).toBeDefined();
        });
    });

    it('POST /cats/generate/fruit → 403 for regular user', () => {
      return request(app.getHttpServer())
        .post('/cats/generate/fruit')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Mittens', age: 2, breed: 'Tabby' })
        .expect(403);
    });

    it('PATCH /cats/:id → 200 names the cat (owner)', () => {
      return request(app.getHttpServer())
        .patch('/cats/cat-uuid-1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Whiskers' })
        .expect(200);
    });

    it('PATCH /cats/:id with empty name → 200 (server auto-names the cat)', () => {
      return request(app.getHttpServer())
        .patch('/cats/cat-uuid-1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: '' })
        .expect(200);
    });

    it('GET /auth/profile → 200 and returns user payload', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.role).toBe('user');
          expect(res.body.sub).toBe('test-id');
        });
    });
  });

  // -------------------------------------------------------------------------
  describe('Admin routes — admin token', () => {
    it('POST /cats/generate/renaissance → 201', () => {
      return request(app.getHttpServer())
        .post('/cats/generate/renaissance')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(201);
    });

    it('POST /cats/generate/fruit → 201 with name/age/breed body', () => {
      return request(app.getHttpServer())
        .post('/cats/generate/fruit')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Mittens', age: 2, breed: 'Tabby' })
        .expect(201);
    });
  });

  // -------------------------------------------------------------------------
  describe('Daily limit — regular user', () => {
    let limitApp: INestApplication;

    beforeAll(async () => {
      // Supabase mock that reports the user already generated one image today
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(SupabaseService)
        .useValue(buildSupabaseMock(1))
        .overrideProvider(CatsImagesGenerator)
        .useValue(mockImageGenerator)
        .overrideGuard(ThrottlerGuard)
        .useValue({ canActivate: () => true })
        .compile();

      limitApp = moduleFixture.createNestApplication();
      limitApp.useGlobalPipes(new ValidationPipe());
      limitApp.useLogger(false);
      await limitApp.init();
    });

    afterAll(async () => {
      await limitApp.close();
    });

    it('POST /cats/generate/renaissance → 429 when user already generated today', () => {
      return request(limitApp.getHttpServer())
        .post('/cats/generate/renaissance')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(429);
    });

    it('POST /cats/generate/renaissance → 201 for admin even when daily count ≥ 1', () => {
      return request(limitApp.getHttpServer())
        .post('/cats/generate/renaissance')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(201);
    });
  });

  // -------------------------------------------------------------------------
  describe('Invalid tokens', () => {
    it('malformed token → 401', () => {
      return request(app.getHttpServer())
        .get('/cats/processed')
        .set('Authorization', 'Bearer not-a-valid-jwt')
        .expect(401);
    });

    it('token signed with wrong secret → 401', () => {
      const badToken = jwt.sign({ sub: 'id', role: 'admin' }, 'wrong-secret');
      return request(app.getHttpServer())
        .get('/cats/processed')
        .set('Authorization', `Bearer ${badToken}`)
        .expect(401);
    });

    it('expired token → 401', () => {
      const expiredToken = jwt.sign(
        { sub: 'id', role: 'user' },
        TEST_JWT_SECRET,
        { expiresIn: '-1s' },
      );
      return request(app.getHttpServer())
        .get('/cats/processed')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);
    });
  });
});
