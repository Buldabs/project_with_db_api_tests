const request = require('supertest');
const app = require('../src/app');
const { sequelize, User, Order, OrderItem, Product, Category } = require('../src/models');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

beforeEach(async () => {
  await sequelize.truncate({ cascade: true });
});

describe('API: Users', () => {
  test('POST /api/users по умолчанию присваивает роль customer', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Иван', email: 'ivan@test.com' });
    
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe('customer');
  });

  test('POST /api/users сохраняет явно заданную роль admin', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Админ', email: 'admin@test.com', role: 'admin' });
    
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('admin');
  });

  test('GET /api/users/:id возвращает пользователя с вложенными заказами и позициями', async () => {
    const user = await User.create({ name: 'Иван', email: 'ivan@test.com' });
    const cat = await Category.create({ name: 'Электроника', slug: 'electronics' });
    const prod = await Product.create({ name: 'Телефон', sku: 'T1', price: 100, stock: 10, categoryId: cat.id });
    const order = await Order.create({ userId: user.id });
    await OrderItem.create({ quantity: 2, unitPrice: 100, orderId: order.id, productId: prod.id });

    const res = await request(app).get(`/api/users/${user.id}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data.orders).toBeDefined();
    expect(res.body.data.orders[0].items.length).toBe(1);
  });

  test('GET /api/users/:id возвращает 404 для несуществующего id', async () => {
    const res = await request(app).get('/api/users/99999');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('DELETE /api/users/:id возвращает 204 и реально удаляет запись', async () => {
    const user = await User.create({ name: 'Иван', email: 'ivan@test.com' });
    
    const res = await request(app).delete(`/api/users/${user.id}`);
    expect(res.status).toBe(204);

    const deletedUser = await User.findByPk(user.id);
    expect(deletedUser).toBeNull();
  });
});