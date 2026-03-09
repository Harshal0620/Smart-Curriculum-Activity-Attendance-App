import bcrypt from "bcrypt";
import { UserModel } from "../models/UserModel.js";
import { ok, fail } from "../utils/apiResponse.js";
import { requireFields, isEmail, isStrongPassword } from "../utils/validate.js";
import { signToken } from "../utils/jwt.js";

export const register = async (req, res, next) => {
  try {
    const { fullName, email, password, role } = req.body;

    const required = requireFields(req.body, ["fullName", "email", "password", "role"]);
    if (!required.valid) {
      return fail(res, {
        status: 422,
        message: "Missing required fields",
        errors: required.missing
      });
    }

    if (!isEmail(email)) {
      return fail(res, { status: 422, message: "Invalid email address" });
    }

    if (!isStrongPassword(password)) {
      return fail(res, {
        status: 422,
        message: "Password must be at least 8 chars with uppercase, lowercase, and number"
      });
    }

    if (!["teacher", "student"].includes(role)) {
      return fail(res, { status: 422, message: "Role must be either teacher or student" });
    }

    const existing = await UserModel.findByEmail(email.toLowerCase());
    if (existing) {
      return fail(res, { status: 409, message: "Email already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdUser = await UserModel.create({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role
    });

    const token = signToken(createdUser);

    return ok(res, {
      status: 201,
      message: "User registered successfully",
      data: {
        token,
        user: {
          id: createdUser.id,
          fullName: createdUser.full_name,
          email: createdUser.email,
          role: createdUser.role
        }
      }
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const required = requireFields(req.body, ["email", "password"]);
    if (!required.valid) {
      return fail(res, {
        status: 422,
        message: "Missing required fields",
        errors: required.missing
      });
    }

    const user = await UserModel.findByEmail(email.toLowerCase().trim());
    if (!user) {
      return fail(res, { status: 401, message: "Invalid email or password" });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return fail(res, { status: 401, message: "Invalid email or password" });
    }

    const token = signToken(user);

    return ok(res, {
      message: "Login successful",
      data: {
        token,
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    return next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return fail(res, { status: 404, message: "User not found" });
    }

    return ok(res, {
      data: {
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
          createdAt: user.created_at
        }
      }
    });
  } catch (error) {
    return next(error);
  }
};
