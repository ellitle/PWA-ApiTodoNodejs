import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { eq, inArray, or } from 'drizzle-orm';
import express from 'express';
import request from 'supertest';
import { db } from '../src/db/connection';
import { account, transaction, users } from '../src/db/schema';
import { errorHandler } from '../src/middleware/error.middleware';
import { AccountRepository } from '../src/repositories/account.repository';
import { createAuthRoutes } from '../src/routes/auth.routes';
import { createTransactionRoutes } from '../src/routes/transaction.routes';

const app = express();
app.use(express.json());
app.use('/api/auth', createAuthRoutes());
app.use('/api', createTransactionRoutes());
app.use(errorHandler);

after(() => db.$client.end());

// Premier test fait abandonne 

// describe('POST /api/auth/register', () => {
//   // Teste la création d'un nouvel utilisateur et d'un compte bancaire associé
//   it('retourne 201 et crée un compte bancaire pour le nouvel utilisateur', async (t) => {
//     const response = await request(app)
//       .post('/api/auth/register')
//       .send({ firstName: 'test', lastName: 'test', email: testRegister@testRegister.com, password: 'MotDePasseTest123!' })
//       .expect(201);

//     const user = response.body;
//     assert.ok(user.id);
//     t.after(() => db.transaction(async (tx) => {
//       await tx.delete(account).where(eq(account.userId, user.id));
//       await tx.delete(users).where(eq(users.id, user.id));
//     }));

//     assert.equal(user.email, email);

//     const accounts = await new AccountRepository().findByUserId(user.id);
//     assert.equal(accounts.length, 1);
//     assert.equal(accounts[0].userId, user.id);
//   });
// });

// Test de virement entre deux comptes cree pour les tests
// Assister de l'AI pour la structure du test et la suppression des comptes apres le test
describe('POST /api/transfer', () => {
  it('Faire une virement de 5000$ avec 2 nouveaux comptes de test', async (t) => {
    const senderEmail = 'testVirement1@test.com';
    const receiverEmail = 'testVirement2@test.com';
    const password = 'MotDePasseTest123!';
    let senderUserId: string | undefined;
    let receiverUserId: string | undefined;

    t.after(async () => {
      const userIds = [senderUserId, receiverUserId].filter(
        (id) => id !== undefined,
      );
      if (userIds.length === 0) return;

      await db.transaction(async (tx) => {
        const accountIds = tx
          .select({ id: account.id })
          .from(account)
          .where(inArray(account.userId, userIds));

        await tx.delete(transaction).where(
          or(
            inArray(transaction.senderId, accountIds),
            inArray(transaction.receiverId, accountIds),
          ),
        );
        await tx.delete(account).where(inArray(account.userId, userIds));
        await tx.delete(users).where(inArray(users.id, userIds));
      });
    });

    const sender = await request(app)
      .post('/api/auth/register')
      .send({ firstName: 'Test', lastName: 'Virement1', email: senderEmail, password })
      .expect(201);

    senderUserId = sender.body.id;
    assert.ok(senderUserId);

    const receiver = await request(app)
      .post('/api/auth/register')
      .send({ firstName: 'Test', lastName: 'Virement2', email: receiverEmail, password })
      .expect(201);

    receiverUserId = receiver.body.id;
    assert.ok(receiverUserId);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: senderEmail, password })
      .expect(200);

    const { token } = login.body;
    assert.ok(token);

    await request(app)
      .post('/api/transfer')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: receiverEmail, amount: '5000.00' })
      .expect(201);

    const [receiverAccount] = await db
      .select({ balance: account.balance })
      .from(account)
      .where(eq(account.userId, receiverUserId));

    assert.ok(receiverAccount);
    assert.equal(receiverAccount.balance, '15000.00');
  });
});

// Test de demande de paiement de l'hotel et validation de la creation
describe('POST /api/transactions/payment', () => {
  it('enregistre le paiement hôtel en base', async (t) => {
    const email = 'test@test.com';
    const password = 'Stringstringstring123!';

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password })
      .expect(200);

    assert.ok(login.body.token);

    const response = await request(app)
      .post('/api/transactions/payment')
      .set('App-ID', process.env.Hotel_App_ID!)
      .set('Client-ID', process.env.Hotel_Client_ID!)
      .send({ email, password, amount: '1000.00' })
      .expect(201);

    const { transactionId } = response.body;
    assert.ok(transactionId);

    t.after(async () => {
      await db.delete(transaction).where(eq(transaction.id, transactionId));
    });

    const [payment] = await db
      .select({ id: transaction.id })
      .from(transaction)
      .where(eq(transaction.id, transactionId));

    assert.ok(payment, 'La transaction existe');
  });
});

// Test de demande de paiement de l'hotel avec un App-ID invalide
describe('POST /api/transactions/payment', () => {
  it('retourne un message d’erreur si l’App-ID de l’hôtel est incorrect', async () => {
    const response = await request(app)
      .post('/api/transactions/payment')
      .set('App-ID', `invalid-${randomUUID()}`)
      .set('Client-ID', process.env.Hotel_Client_ID!)
      .send({
        email: 'testPaiement@test.com',
        password: 'MotDePasseTest123!',
        amount: '100.00',
      })
      .expect(401);

    const { error } = response.body;
    assert.ok(
      typeof error === 'string' && error.trim().length > 0,
      "Message de retour de l'API",
    );
  });
});


