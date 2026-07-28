import bcrypt from 'bcrypt';

const saltRounds = 10;

/** Hashes req.body.password and stores result in res.locals.hash */
export const hashPassword = (req, res, next) => {
  const callback = (err, hash) => {
    if (err) {
      console.error('Error bcrypt:', err);
      res.status(500).json(err);
    } else {
      res.locals.hash = hash;
      next();
    }
  };
  bcrypt.hash(req.body.password, saltRounds, callback);
};

/** Compares req.body.password against res.locals.hash */
export const comparePassword = (req, res, next) => {
  const storedPassword = res.locals.hash || '';
  const looksHashed = storedPassword.startsWith('$2a$')
    || storedPassword.startsWith('$2b$')
    || storedPassword.startsWith('$2y$');

  if (!looksHashed) {
    if (req.body.password === storedPassword) return next();
    return res.status(401).json({ error: { code: 'VALIDATION_ERROR', message: 'Incorrect password', status: 401 } });
  }

  const callback = (err, isMatch) => {
    if (err) {
      console.error('Error bcrypt:', err);
      res.status(500).json(err);
    } else {
      if (isMatch) {
        next();
      } else {
        res.status(401).json({ error: { code: 'VALIDATION_ERROR', message: 'Incorrect password', status: 401 } });
      }
    }
  };
  bcrypt.compare(req.body.password, storedPassword, callback);
};
