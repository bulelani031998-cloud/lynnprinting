import { Link } from 'react-router-dom'
import GridBackground from '@/components/ui/GridBackground'
import Spotlight from '@/components/ui/Spotlight'
import Button from '@/components/ui/Button'

export default function NotFound() {
    return (
        <GridBackground className="min-h-screen">
            <Spotlight />
            <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
                <h1 className="bg-gradient-to-b from-white to-white/40 bg-clip-text text-8xl font-bold text-transparent">
                    404
                </h1>
                <p className="mt-4 text-lg text-muted">This page has come unstitched.</p>
                <Button as={Link} to="/" className="mt-8">
                    Back to home
                </Button>
            </div>
        </GridBackground>
    )
}