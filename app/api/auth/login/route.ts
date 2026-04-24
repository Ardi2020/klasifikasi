import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { LoginSchema } from '@/lib/validation'
import { comparePassword, hashPassword, signToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parse = LoginSchema.safeParse(body)

    if (!parse.success) {
      return NextResponse.json(
        { error: 'Input tidak valid', details: parse.error.flatten() },
        { status: 400 }
      )
    }

    const { email, password } = parse.data

    const user = await prisma.user.findUnique({ where: { email } })

    if (!user) {
      // Return same message to prevent user enumeration
      return NextResponse.json(
        { error: 'Email atau password salah' },
        { status: 401 }
      )
    }

    const valid = await comparePassword(password, user.password)
    if (!valid) {
      return NextResponse.json(
        { error: 'Email atau password salah' },
        { status: 401 }
      )
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    })

    const response = NextResponse.json({
      token,
      user: { id: user.id, email: user.email, role: user.role, name: user.name },
    })

    // Set httpOnly cookie for future browser requests
    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60, // 1 hour
      path: '/',
    })

    return response
  } catch (error) {
    console.error('[POST /api/auth/login]', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
