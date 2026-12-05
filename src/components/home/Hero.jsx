import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import GridBackground from '@/components/ui/GridBackground'
import Spotlight from '@/components/ui/Spotlight'
import Button from '@/components/ui/Button'

const words = ['brand', 'team', 'school', 'business', 'event']
const VIDEO_SRC = '/videos/hero.mp4'

export default function Hero() {
    const [i, setI] = useState(0)
    const [videoOk, setVideoOk] = useState(true)
    const [reduceMotion, setReduceMotion] = useState(false)

    useEffect(() => {
        const t = setInterval(() => setI((n) => (n + 1) % words.length), 2400)
        return () => clearInterval(t)
    }, [])

    useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
        setReduceMotion(mq.matches)
    }, [])

    const showVideo = videoOk && !reduceMotion

    return (
        <GridBackground className="min-h-screen">
            {/* Background video */}
            {showVideo && (
                <>
                    <video
                        className="absolute inset-0 z-0 h-full w-full object-cover"
                        src={VIDEO_SRC}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="auto"
                        onError={() => setVideoOk(false)}
                    />
                    {/* dark overlay for text contrast + fade into the next section */}
                    <div aria-hidden className="absolute inset-0 z-[1] bg-black/60" />
                    <div
                        aria-hidden
                        className="absolute inset-0 z-[1] bg-gradient-to-b from-ink/70 via-transparent to-ink"
                    />
                </>
            )}

            {/* Fallback glow when there is no video */}
            {!showVideo && <Spotlight />}

            <div className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 pt-24 text-center">
                <motion.span
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-8 rounded-full border border-white/15 bg-black/40 px-4 py-1.5 text-xs uppercase tracking-widest text-brand-light backdrop-blur"
                >
                    Print · Brand · Embroider
                </motion.span>

                <motion.h1
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.1 }}
                    className="text-5xl font-bold leading-[1.1] tracking-tight text-white sm:text-7xl"
                >
                    Make your
                    <span className="relative block h-[1.15em] overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.span
                  key={words[i]}
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '-100%', opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeInOut' }}
                  className="absolute inset-x-0 bg-gradient-to-r from-brand-light via-brand to-accent bg-clip-text text-transparent"
              >
                {words[i]}
              </motion.span>
            </AnimatePresence>
          </span>
                    stand out
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.8, delay: 0.4 }}
                    className="mt-8 max-w-2xl text-lg text-white/80 sm:text-xl"
                >
                    Professional printing, embroidery, branded clothing, workwear and promotional products,
                    made in-house and delivered across South Africa.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.6 }}
                    className="mt-10 flex flex-wrap justify-center gap-4"
                >
                    <Button as={Link} to="/shop">Browse catalogue</Button>
                    <Button as={Link} to="/customise" variant="ghost">Customise your product</Button>
                    <Button as={Link} to="/quote" variant="ghost">Request a quote</Button>
                </motion.div>
            </div>
        </GridBackground>
    )
}