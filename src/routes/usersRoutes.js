import { Router } from 'express';
import {
  getUsers,
  getUser,
  registerUser,
  editUser,
  removeUser,
  loginUser,
} from '../controllers/usersController.js';

export const usersRouter = Router();


usersRouter.post('/login', loginUser);

usersRouter.get('/',      getUsers);
usersRouter.get('/:id',   getUser);
usersRouter.post('/',     registerUser);
usersRouter.put('/:id',   editUser);
usersRouter.delete('/:id',removeUser);