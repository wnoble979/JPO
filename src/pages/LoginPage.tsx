import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { Eye, EyeOff, ShieldCheck, Loader2 } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { loginApi, verifyTotpApi } from '@/api/auth'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

const totpSchema = z.object({
  code: z.string().length(6, 'Enter the 6-digit code'),
})

type LoginForm = z.infer<typeof loginSchema>
type TotpForm = z.infer<typeof totpSchema>

function GhanaCoatOfArms() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="30" fill="#14532D" stroke="#F59E0B" strokeWidth="2"/>
      <polygon points="32,10 38,26 55,26 41,36 46,52 32,42 18,52 23,36 9,26 26,26" fill="#F59E0B" opacity="0.9"/>
      <circle cx="32" cy="32" r="8" fill="#14532D" stroke="#F59E0B" strokeWidth="1.5"/>
      <text x="32" y="36" textAnchor="middle" fill="#F59E0B" fontSize="8" fontWeight="bold">GH</text>
    </svg>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, setPendingTwoFa, pendingTwoFa } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [pendingUser, setPendingUser] = useState<{ user: import('@/types').AuthUser; token: string } | null>(null)

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const totpForm = useForm<TotpForm>({
    resolver: zodResolver(totpSchema),
    defaultValues: { code: '' },
  })

  const onLoginSubmit = async (data: LoginForm) => {
    setIsLoading(true)
    try {
      const result = await loginApi(data.email, data.password)
      if (result.user.role === 'MINERIGHT_ADMIN') {
        setPendingUser(result)
        setPendingTwoFa(true)
      } else {
        login(result.user, result.token)
        toast.success(`Welcome, ${result.user.name}!`)
        if (result.user.role === 'MINERALS_COMMISSION') navigate('/officer/applications')
        else if (result.user.role === 'EPA_OFFICER') navigate('/epa/compliance')
        else navigate('/dashboard')
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setIsLoading(false)
    }
  }

  const onTotpSubmit = async (data: TotpForm) => {
    setIsLoading(true)
    try {
      const valid = await verifyTotpApi(data.code)
      if (!valid) {
        toast.error('Invalid verification code. Try 123456 for demo.')
        return
      }
      if (pendingUser) {
        login(pendingUser.user, pendingUser.token)
        setPendingTwoFa(false)
        toast.success(`Welcome, ${pendingUser.user.name}!`)
        navigate('/dashboard')
      }
    } catch {
      toast.error('Verification failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-forest-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <GhanaCoatOfArms />
          </div>
          <h1 className="font-display text-3xl font-bold text-gold-400 mb-1">MineRight GH</h1>
          <p className="text-earth-300 text-sm">Administrative Operations Dashboard</p>
          <p className="text-earth-500 text-xs mt-1">Ghana Minerals Commission · EPA · Licensed Operators</p>
        </div>

        {/* Card */}
        <div className="bg-forest-900 border border-forest-700 rounded-2xl p-8 shadow-2xl">
          {pendingTwoFa ? (
            /* 2FA Screen */
            <form onSubmit={totpForm.handleSubmit(onTotpSubmit)} className="space-y-6">
              <div className="text-center">
                <div className="flex justify-center mb-3">
                  <div className="bg-gold-500/10 rounded-full p-3">
                    <ShieldCheck className="w-8 h-8 text-gold-400" />
                  </div>
                </div>
                <h2 className="font-display text-xl font-semibold text-gold-300 mb-1">Two-Factor Verification</h2>
                <p className="text-earth-400 text-sm">Enter the 6-digit code from your authenticator app</p>
                <p className="text-earth-500 text-xs mt-1">Demo code: 123456</p>
              </div>

              <div>
                <input
                  {...totpForm.register('code')}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  className="w-full bg-forest-800 border border-forest-600 text-gold-100 placeholder-earth-500 rounded-lg px-4 py-3 text-center text-2xl font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent"
                />
                {totpForm.formState.errors.code && (
                  <p className="text-red-400 text-sm mt-1">{totpForm.formState.errors.code.message}</p>
                )}
              </div>

              <button type="submit" disabled={isLoading} className="w-full btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Verify & Sign In
              </button>

              <button type="button" onClick={() => { setPendingTwoFa(false); setPendingUser(null) }} className="w-full text-earth-400 text-sm hover:text-gold-300 transition-colors">
                ← Back to login
              </button>
            </form>
          ) : (
            /* Login Form */
            <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-gold-300 mb-1">Sign In</h2>
                <p className="text-earth-400 text-sm">Access the MineRight GH admin portal</p>
              </div>

              {/* Demo credentials hint */}
              <div className="bg-forest-800/50 border border-forest-700 rounded-lg p-3 text-xs text-earth-400 space-y-1">
                <p className="font-semibold text-earth-300 mb-1">Demo credentials:</p>
                <p>Admin: admin@mineright.gh / admin123</p>
                <p>Commission: officer@minerals.gov.gh / officer123</p>
                <p>EPA: epa@epa.gov.gh / epa123</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-earth-300 mb-1.5">Email Address</label>
                <input
                  {...loginForm.register('email')}
                  type="email"
                  placeholder="you@example.com"
                  className="w-full bg-forest-800 border border-forest-600 text-gold-100 placeholder-earth-500 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent"
                />
                {loginForm.formState.errors.email && (
                  <p className="text-red-400 text-xs mt-1">{loginForm.formState.errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-earth-300 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    {...loginForm.register('password')}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className="w-full bg-forest-800 border border-forest-600 text-gold-100 placeholder-earth-500 rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-earth-400 hover:text-gold-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {loginForm.formState.errors.password && (
                  <p className="text-red-400 text-xs mt-1">{loginForm.formState.errors.password.message}</p>
                )}
              </div>

              <button type="submit" disabled={isLoading} className="w-full btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Sign In
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-earth-600 text-xs mt-6">
          © 2024 MineRight GH · Republic of Ghana · All rights reserved
        </p>
      </div>
    </div>
  )
}
