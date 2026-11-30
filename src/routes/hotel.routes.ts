import { Router } from 'express';
import { isValid } from '../middleware/verification.middleware';

export const createHotelRoutes = (): Router => {
  const router = Router();

  router.post('/verify', isValid, (req, res) => {
    res.json({ verified: true });
  });

  return router;
};
