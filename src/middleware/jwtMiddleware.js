import 'dotenv/config';
import jwt from 'jsonwebtoken';

const secretKey    = process.env.JWT_SECRET_KEY;
const tokenDuration = process.env.JWT_EXPIRES_IN;
const tokenAlgorithm = process.env.JWT_ALGORITHM;

/** Generates a JWT from res.locals.userId and stores it in res.locals.token */
export const generateToken = (req, res, next) => {
  const payload = {
    userId: res.locals.userId,
    timestamp: new Date(),
  };

  const options = {
    algorithm: tokenAlgorithm,
    expiresIn: tokenDuration,
  };

  const callback = (err, token) => {
    if (err) {
      console.error('Error jwt:', err);
      res.status(500).json(err);
    } else {
      res.locals.token = token;
      next();
    }
  };

  jwt.sign(payload, secretKey, options, callback);
};

/** Sends the token from res.locals.token as JSON */
export const sendToken = (req, res) => {
  res.status(200).json({
    message: res.locals.message,
    token: res.locals.token,
  });
};

/** Verifies the Bearer token from the Authorization header */
export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid token', status: 401 } });
  }

  const token = authHeader.substring(7);

  const callback = (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid or expired token', status: 401 } });
    }
    res.locals.userId = decoded.userId;
    next();
  };

  jwt.verify(token, secretKey, callback);
};
