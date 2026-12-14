import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import yaml from 'yamljs';
import dotenv from 'dotenv';
import path from 'path';

import cron from 'node-cron';

import { createHealthRoutes } from './routes/health.routes';
import { errorHandler } from './middleware/error.middleware';
import { createAuthRoutes } from './routes/auth.routes';
import { createAccountRoutes } from './routes/account.routes';
import { createTransactionRoutes } from './routes/transaction.routes';
import { createHotelRoutes } from './routes/hotel.routes';
import { TransactionService } from './services/transaction.service';

dotenv.config();

export const app = express();
const port = process.env.PORT || 3001;

app.use(helmet());
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

  
app.use('/api/auth', createAuthRoutes());
app.use('/api', createAccountRoutes());
app.use('/api', createTransactionRoutes());
app.use('/api/hotel', createHotelRoutes());
app.use('/', createHealthRoutes());

// Valider avec l'AI pourquoi j'avais une erreur quand je lancais, change le .join(__dirname, '../swagger.yml') par path.resolve('swagger.yml') et ça a marché
if(process.env.NODE_ENV !== 'production') {
  const swaggerDocument = yaml.load(path.resolve('swagger.yml'));
  app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

app.get('/ping', (req, res) => {
  res.json({ message: 'pong', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

const transactionService = new TransactionService();
// Todo : add cron pour seduler les renvois des transactions vers Mathis avec le transactionId et le status de la transaction. On peut utiliser node-cron pour ça. On peut créer un fichier cron.ts et l'importer ici pour l'exécuter au démarrage du serveur. On peut aussi utiliser un service comme Heroku Scheduler ou AWS Lambda pour exécuter le cron job à intervalle régulier. 
// Merci a Thomas pour la doc et l'aide pour le cron.
const task = cron.schedule('*/1 * * * *', async () => {
  console.log('Récupération des transactions pending...');
  try {
    await transactionService.processPendingTransactions();
  } catch (error) {
    console.error('Erreur dans la tâche de confirmation des transactions', error);
  }
}, { noOverlap: true });

task.start();

app.listen(port, () => {
  console.log(`🚀 Server is running on port ${port}`);
  console.log(`📚 API Documentation available at http://localhost:${port}/swagger`);
  console.log(`❤️  Health check available at http://localhost:${port}/health`);
  console.log(`🏓 Ping endpoint available at http://localhost:${port}/ping`);
});
