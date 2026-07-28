import { Router } from 'express';
import {
  getUsers,
  getUser,
  registerUser,
  finaliseRegister,
  loginUser,
  sendLoginResponse,
  editUser,
  removeUser,
} from '../controllers/usersController.js';
import { hashPassword, comparePassword } from '../middleware/bcryptMiddleware.js';
import { generateToken, verifyToken } from '../middleware/jwtMiddleware.js';

export const usersRouter = Router();


usersRouter.post('/login',    loginUser, comparePassword, generateToken, sendLoginResponse);

usersRouter.get('/',          getUsers);
usersRouter.get('/:id',       getUser);
usersRouter.post('/',         registerUser, hashPassword, finaliseRegister);
usersRouter.put('/:id',       verifyToken, editUser);
usersRouter.delete('/:id',    verifyToken, removeUser);
