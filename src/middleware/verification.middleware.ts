import { Request, Response, NextFunction } from 'express';

// fait avec Mathis thx homie
// readapter pour fit avec les 2 (hotel et quadrivago)
export const isValid = (req: Request, res: Response, next: NextFunction): void => {
  const appId = req.headers['app-id'];
  const clientId = req.headers['client-id'];
  if (!appId || typeof appId !== 'string' || !clientId || typeof clientId !== 'string') {
      res.status(400).json({ error: 'Invalid app Id or client Id' });
      return;
  }
  const isHotel = appId === process.env.Hotel_App_ID && clientId === process.env.Hotel_Client_ID;

  const isQuadrivago = appId === process.env.Quadrivago_App_ID && clientId === process.env.Quadrivago_Client_ID;

  if (!isHotel && !isQuadrivago) {
    res.status(401).json({ error: 'Wrong app Id or client Id' });
    return;
  }
  res.locals.paymentRecipientEmail = isHotel
    ? process.env.Hotel_Email
    : process.env.Quadrivago_Recipient_Email;
  next();
};

