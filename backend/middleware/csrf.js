import session from 'express-session';
import csurf from 'csrf';
import  logger  from '../config/logger.js';

const csrfProtection = new csurf();
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const setupSessionAndCsrf = (app) => {
  app.use(
    session({
      secret: process.env.JWT_SECRET || 'your-secret-key',
      resave: false,
      saveUninitialized: false,
      cookie: { secure: process.env.NODE_ENV === 'production' },
    })
  );

  app.use((req, res, next) => {
    if (!req.session.csrfSecret) {
      req.session.csrfSecret = csrfProtection.secretSync();
    }

    const csrfToken = csrfProtection.create(req.session.csrfSecret);
    res.locals.csrfToken = csrfToken;
    res.set('X-CSRF-Token', csrfToken);

    if (!SAFE_METHODS.has(req.method)) {
      const submittedToken = req.get('X-CSRF-Token') || req.body?._csrf;
      if (!submittedToken || !csrfProtection.verify(req.session.csrfSecret, submittedToken)) {
        logger.error('CSRF Error: Invalid CSRF token');
        return res.status(403).json({ error: 'Invalid CSRF token' });
      }
    }

    next();
  });
};
