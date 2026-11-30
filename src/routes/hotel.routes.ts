import { Router } from 'express';
import { isHotel } from '../middleware/verification.middleware';

export const createHotelRoutes = (): Router => {
  const router = Router();

  router.post('/verify', isHotel, (req, res) => {
    res.json({ verified: true });
  });

  return router;
};
