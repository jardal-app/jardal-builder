import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  authRequired, badRequest, durationToMilliseconds, getAll, getDocument, makeHeaven, mapper
} from '../../../utils/index.js';
import { config } from '../../../config.js';
import User from '../infraestructure/UserRepository.js';
import UserDomain from '../domain/User.js';
import { searchUser } from '../domain/UserService.js';

const PROFILE_FIELDS = [
  'name', 'email', 'phone', 'address', 'photo_url', 'birth_date', 'gender', 'marital_status',
  'nationality', 'document_number', 'document_type'
];
const MANAGED_FIELDS = [...PROFILE_FIELDS, 'username', 'password'];
const ADMIN_FIELDS = ['groups', 'permissions', 'is_admin', 'is_active'];

// Only listed fields are writable, and only administrators can grant access.
async function userData(input = {}, allowed) {
  const data = Object.fromEntries(Object.entries(input).filter(([key]) => allowed.includes(key)));
  if (data.password && String(data.password).length < 8) {
    throw Object.assign(new Error('Password too short'), { errors: { password: { message: '__T_passwordTooShort__' } } });
  }
  if (data.password) data.password = await bcrypt.hash(data.password, 10);
  else delete data.password;
  return data;
}

const allowedFor = currentUser => (currentUser.is_admin ? [...MANAGED_FIELDS, ...ADMIN_FIELDS] : MANAGED_FIELDS);

function cookieOptions() {
  const sameSite = process.env.COOKIE_SAMESITE || (config.production ? 'None' : 'Lax');
  const secure = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : config.production;
  return { httpOnly: true, sameSite, secure };
}

function startSession(res, payload) {
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_TIME });
  const cookie = makeHeaven(7) + token + makeHeaven(7);
  res.cookie('heaven', cookie, { ...cookieOptions(), maxAge: durationToMilliseconds(process.env.JWT_TIME) });
  return makeHeaven(cookie.length);
}

// Administrators manage everyone; other users cannot modify an administrator.
async function canModify(req, res, id) {
  if (req.currentUser.is_admin) return true;
  const target = await User.findById(id).select('is_admin');
  if (!target?.is_admin) return true;
  res.status(403).json({ message: '__T_forbidden__' });
  return false;
}

export default class UserController {
  async list(req, res) {
    if (!authRequired(req, res, ['read_user'])) return;
    if (req.body.query.search) {
      req.body.query.find = { ...req.body.query.find, ...await searchUser(req.body.query.search) };
    }
    const result = await getAll(User, req, res);
    if (result) res.json({ list: result.list.map(d => mapper(d, UserDomain)), count: result.count });
  }

  async read(req, res) {
    if (!authRequired(req, res, ['read_user'])) return;
    const user = await getDocument(User, req, res);
    if (user) res.json(mapper(user, UserDomain));
  }

  async create(req, res) {
    if (!authRequired(req, res, ['create_user'])) return;
    try {
      const data = await userData(req.body.data, allowedFor(req.currentUser));
      const user = await new User({ ...data, last_user: req.currentUser.id }).save();
      res.json(mapper(user, UserDomain));
    } catch (error) {
      badRequest(res, error);
    }
  }

  async update(req, res) {
    if (!authRequired(req, res, ['update_user'])) return;
    try {
      if (!await canModify(req, res, req.params.id)) return;
      const data = await userData(req.body.data, allowedFor(req.currentUser));
      const user = await User.findByIdAndUpdate(
        req.params.id,
        { $set: { ...data, last_user: req.currentUser.id } },
        { returnDocument: 'after', runValidators: true }
      );
      if (!user) return res.status(404).json({ message: '__T_notFound__' });
      res.json(mapper(user, UserDomain));
    } catch (error) {
      badRequest(res, error);
    }
  }

  async updateProfile(req, res) {
    if (!authRequired(req, res)) return;
    try {
      const data = await userData(req.body.data, [...PROFILE_FIELDS, 'password']);
      const user = await User.findByIdAndUpdate(
        req.currentUser.id,
        { $set: { ...data, last_user: req.currentUser.id } },
        { returnDocument: 'after', runValidators: true }
      );
      if (!user) return res.status(404).json({ message: '__T_notFound__' });
      res.json(mapper(user, UserDomain));
    } catch (error) {
      badRequest(res, error);
    }
  }

  async delete(req, res) {
    if (!authRequired(req, res, ['delete_user'])) return;
    try {
      if (!await canModify(req, res, req.params.id)) return;
      if (req.params.id === req.currentUser.id) return res.status(400).json({ message: '__T_cannotDeleteSelf__' });
      await User.deleteOne({ _id: req.params.id });
      res.json({ message: 'OK' });
    } catch (error) {
      badRequest(res, error);
    }
  }

  async getProfile(req, res) {
    if (!authRequired(req, res)) return;
    try {
      const user = await User.findById(req.currentUser.id);
      if (!user) return res.status(404).json({ message: '__T_notFound__' });
      res.json(mapper(user, UserDomain));
    } catch (error) {
      badRequest(res, error);
    }
  }

  async getAllPermissions(req, res) {
    if (!authRequired(req, res, ['read_user'])) return;
    try {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ message: '__T_notFound__' });
      const all_permissions = await user.get_all_permissions();
      res.json({ ...mapper(user, UserDomain), all_permissions });
    } catch (error) {
      badRequest(res, error);
    }
  }

  async login(req, res) {
    try {
      const { username, password } = req.body;
      if (typeof username !== 'string' || typeof password !== 'string') {
        return res.status(401).json({ message: '__T_badCredentials__' });
      }
      const user = await User.findOne({ username: username.toLowerCase() }).select('+password');
      if (!user || !await bcrypt.compare(password, user.password)) {
        return res.status(401).json({ message: '__T_badCredentials__' });
      }
      if (!user.is_active) return res.status(401).json({ message: '__T_userDisabled__' });

      await User.updateOne({ _id: user._id }, { last_login: new Date() });
      const permissions = await user.get_all_permissions();
      const token = startSession(res, { id: user.id, permissions, is_admin: user.is_admin });
      res.json({ user: { ...mapper(user, UserDomain), all_permissions: permissions }, token });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: '__T_authError__' });
    }
  }

  async refreshToken(req, res) {
    if (!authRequired(req, res)) return;
    try {
      // Re-read the account so disabled users and revoked permissions take effect.
      const user = await User.findById(req.currentUser.id);
      if (!user?.is_active) return res.status(401).json({ message: '__T_userDisabled__' });
      const permissions = await user.get_all_permissions();
      res.json({ token: startSession(res, { id: user.id, permissions, is_admin: user.is_admin }) });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: '__T_authError__' });
    }
  }

  async logout(req, res) {
    res.cookie('heaven', '', { ...cookieOptions(), expires: new Date(0) });
    res.json({ message: 'OK' });
  }
}
