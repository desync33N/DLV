
'use server';

import { cookies } from 'next/headers';
import * as jose from 'jose';

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'your-default-super-secret-key-that-is-at-least-32-bytes-long');
const issuer = 'urn:dlv:issuer';
const audience = 'urn:dlv:audience';
const expiresAt = '2h';
const cookieName = 'session';

export type User = {
    _id: string;
    name: string;
    email: string;
    role: 'customer' | 'manager' | 'admin' | 'delivery_staff';
}

export async function createSession(user: User) {
    const token = await new jose.SignJWT({ user })
        .setProtectedHeader({ alg: 'HS256' })
        .setJti(crypto.randomUUID())
        .setIssuedAt()
        .setIssuer(issuer)
        .setAudience(audience)
        .setSubject(user._id)
        .setExpirationTime(expiresAt)
        .sign(secret);
    
    (await cookies()).set(cookieName, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        expires: new Date(Date.now() + 1000 * 60 * 60 * 2), // 2 hours
        path: '/',
    });
}

export async function verifySession(token: string): Promise<User | null> {
    if (!token) return null;
    try {
        const { payload } = await jose.jwtVerify(token, secret, {
            issuer,
            audience,
        });

        if (payload.user && typeof payload.user === 'object') {
            return payload.user as User;
        }
        return null;
    } catch (error) {
        // This is expected if the token is expired or invalid
        // console.error("Session verification failed:", error);
        return null;
    }
}
