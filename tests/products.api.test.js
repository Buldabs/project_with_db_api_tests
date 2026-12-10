const request = require('supertest');
const app = require('../src/app');
const { sequelize, Category, Product } = require('../src/models');

beforeAll(async () => { await sequelize.sync({ force: true }); });
afterAll(async () => { await sequelize.close(); });
beforeEach(async () => { await sequelize.truncate({ cascade: true }); });

describe('API: Categories', () => {
  test('POST /api/categories создаёт категорию и возвращает 201 с data', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Книги', slug: 'books' });
    
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.slug).toBe('books');
    expect(res.body.data.id).toBeDefined();
  });

  test('POST /api/categories возвращает 409 при дубликате slug', async () => {
    await Category.create({ name: 'Книги', slug: 'books' });
    
    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Новые книги', slug: 'books' });
    
    expect(res.status).toBe(409);
  });

  test('DELETE /api/categories/:id возвращает 404 для несуществующего id', async () => {
    const res = await request(app).delete('/api/categories/99999');
    expect(res.status).toBe(404);
  });

  test('DELETE /api/categories/:id возвращает 409, если в категории есть товары (RESTRICT)', async () => {
    const cat = await Category.create({ name: 'Электроника', slug: 'electronics' });
    await Product.create({ name: 'Телефон', sku: 'T1', price: 100, stock: 10, categoryId: cat.id });

    const res = await request(app).delete(`/api/categories/${cat.id}`);
    
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(await Category.count()).toBe(1); // Категория осталась
  });
});