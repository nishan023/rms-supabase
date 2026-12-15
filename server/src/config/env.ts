import 'dotenv/config';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error('JWT_SECRET is required for staff authentication and seating codes.');

export const config = {
  port: process.env.PORT || 5001,
  jwtSecret,
  databaseUrl: process.env.DATABASE_URL,
};
