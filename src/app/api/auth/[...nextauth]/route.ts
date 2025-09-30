import NextAuth from 'next-auth';
import { NextRequest } from 'next/server';

// Simple NextAuth configuration for now
const authOptions = {
  providers: [],
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };