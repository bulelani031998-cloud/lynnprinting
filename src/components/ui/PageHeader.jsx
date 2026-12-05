import GridBackground from './GridBackground'
import Spotlight from './Spotlight'
import SectionHeading from './SectionHeading'

export default function PageHeader({ eyebrow, title, subtitle, children }) {
    return (
        <>
            <GridBackground>
                <Spotlight className="h-[26rem] opacity-70" />
                <div className="px-6 pb-20 pt-40">
                    <SectionHeading eyebrow={eyebrow} title={title} subtitle={subtitle} />
                </div>
            </GridBackground>
            {children}
        </>
    )
}