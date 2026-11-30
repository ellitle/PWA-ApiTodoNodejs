import { Request, Response, NextFunction } from 'express';

// fait avec Mathis thx homie
export const isHotel = (req: Request, res: Response, next: NextFunction): void => {
  const appId = req.headers['app-id'];
  const clientId = req.headers['client-id'];
  if (!appId || typeof appId !== 'string' || !clientId || typeof clientId !== 'string') {
      res.status(400).json({ error: 'Invalid app Id or client Id' });
      return;
  }
  if (appId != process.env.Hotel_App_ID || clientId != process.env.Hotel_Client_ID)
  {
      res.status(401).json({ error: 'Wrong app Id or client Id' });
      return;
  }
  next();
};
