import { query } from "../config/db.js";

export const UserModel = {
  async create({ fullName, email, passwordHash, role }) {
    const result = await query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES (?, ?, ?, ?)`,
      [fullName, email, passwordHash, role]
    );

    return {
      id: result.insertId,
      full_name: fullName,
      email,
      role
    };
  },

  async findByEmail(email) {
    const rows = await query(
      `SELECT id, full_name, email, password_hash, role, created_at
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const rows = await query(
      `SELECT id, full_name, email, role, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findByRole(role) {
    return query(
      `SELECT id, full_name, email, role
       FROM users
       WHERE role = ?
       ORDER BY full_name ASC`,
      [role]
    );
  }
};
