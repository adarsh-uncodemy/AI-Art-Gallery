const router = require('express').Router();
const S = require('../validators/schemas');
const { validate, validId } = require('../middleware/validate');
const { requireAuth, optionalAuth, requireRole } = require('../middleware/auth');
const { upload, verifyImage } = require('../middleware/upload');
const L = require('../middleware/rateLimit');
const auth = require('../controllers/authController');
const users = require('../controllers/usersController');
const gens = require('../controllers/generationsController');
const arts = require('../controllers/artworksController');
const social = require('../controllers/socialController');
const admin = require('../controllers/adminController');

// Auth
router.post('/auth/register', L.authLimiter, validate(S.register), auth.register);
router.post('/auth/login', L.authLimiter, validate(S.login), auth.login);
router.post('/auth/logout', requireAuth, auth.logout);
router.get('/auth/me', requireAuth, auth.me);

// Users (fixed paths first, then /:id)
router.patch('/users/me', requireAuth, upload.single('avatar'), verifyImage(false), validate(S.profile), users.updateMe);
router.delete('/users/me', requireAuth, validate(S.deleteAccount), users.deleteMe);
router.get('/users/me/artworks', requireAuth, users.myArtworks);
router.get('/users/me/likes', requireAuth, users.myLikes);
router.get('/users/:id', validId(), optionalAuth, users.publicProfile);

// Generations
router.get('/generations/config', requireAuth, gens.config);
router.post('/generations', requireAuth, L.generationLimiter, validate(S.generation), gens.create);
router.get('/generations', requireAuth, validate(S.listSimple, 'query'), gens.list);
router.get('/generations/:id', validId(), requireAuth, gens.get);

// Artworks
router.get('/artworks', optionalAuth, validate(S.listArtworks, 'query'), arts.list);
router.post('/artworks/upload', requireAuth, upload.single('image'), verifyImage(true), validate(S.artworkUpload), arts.upload);
router.get('/artworks/:id', validId(), optionalAuth, arts.get);
router.post('/artworks/:id/publish', validId(), requireAuth, validate(S.artworkMeta), arts.publish);
router.patch('/artworks/:id', validId(), requireAuth, validate(S.artworkUpdate), arts.update);
router.delete('/artworks/:id', validId(), requireAuth, arts.remove);

// Social
router.post('/artworks/:id/like', validId(), requireAuth, validate(S.like), social.like);
router.get('/artworks/:id/comments', validId(), optionalAuth, social.listComments);
router.post('/artworks/:id/comments', validId(), requireAuth, L.commentLimiter, validate(S.comment), social.createComment);
router.post('/artworks/:id/report', validId(), requireAuth, L.reportLimiter, validate(S.report), social.report);

// Admin
router.use('/admin', requireAuth, requireRole('admin'));
router.get('/admin/overview', admin.overview);
router.get('/admin/reports', validate(S.listSimple, 'query'), admin.listReports);
router.patch('/admin/reports/:id', validId(), validate(S.resolveReport), admin.resolveReport);
router.get('/admin/users', validate(S.listSimple, 'query'), admin.listUsers);
router.patch('/admin/users/:id/status', validId(), validate(S.userStatus), admin.setUserStatus);

module.exports = router;
