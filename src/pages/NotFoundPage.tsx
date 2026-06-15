import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

export default function NotFoundPage() {
  const navigate = useNavigate()
  const { isAuthenticated, role } = useAuthStore()

  const handleGoHome = () => {
    if (!isAuthenticated) { navigate('/login'); return }
    if (role === 'MINERALS_COMMISSION') navigate('/officer/applications')
    else if (role === 'EPA_OFFICER') navigate('/epa/compliance')
    else navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-forest-950 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="font-display text-9xl font-bold text-gold-500 mb-4">404</div>
        <h1 className="font-display text-3xl font-semibold text-gold-200 mb-3">Page Not Found</h1>
        <p className="text-earth-400 mb-8 max-w-md">
          The page you're looking for doesn't exist or you don't have permission to access it.
        </p>
        <button onClick={handleGoHome} className="btn-primary px-8 py-3">
          Return to Dashboard
        </button>
      </div>
    </div>
  )
}
