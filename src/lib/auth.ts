import * as jwt from "jsonwebtoken";
import type { Role } from "@/shared/types";

export const AUTH_COOKIE = "auth";

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_EXPIRES = (process.env.JWT_EXPIRES ?? "7d") as jwt.SignOptions["expiresIn"];

if (!JWT_SECRET) {
  throw new Error("Missing JWT_SECRET in env file");
}

export type JwtUserClaims = {
  sub: string; // id korisnika
  email: string;
  role: Role;
};

export function signAuthToken(claims: JwtUserClaims) {
  return jwt.sign(claims, JWT_SECRET, { algorithm: "HS256", expiresIn: JWT_EXPIRES });
}

export function verifyAuthToken(token: string): JwtUserClaims {
  const payload = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload & JwtUserClaims;
  return { sub: payload.sub as string, email: payload.email, role: payload.role };
}

export function cookieOpts() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}
