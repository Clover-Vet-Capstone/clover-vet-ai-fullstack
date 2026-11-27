import { layanan } from '../../constants/beranda.js'
import useSlider from '../../hooks/useSlider.js'
import SliderDots from '../SliderDots.jsx'
import { getPosition } from '../../utils/slider.js'

function LayananSection() {
    const { index, goTo, pause, resume, dragging, dragHandlers } = useSlider(layanan.length)

    return (
        <section className="section">
            <div className="container">
                <h2 className="section-title">Layanan Kami</h2>
                <p className="section-subtitle">
                    Dari pemeriksaan rutin hingga tindakan medis khusus, kami siap mendampingi
                    setiap tahap kehidupan hewan Anda.
                </p>

                <div
                    className={`layanan-stage ${dragging ? 'dragging' : ''}`}
                    onMouseEnter={pause}
                    onMouseLeave={resume}
                    {...dragHandlers}
                >
                    {layanan.map((item, i) => (
                        <article
                            key={item.title}
                            className={`layanan-card ${getPosition(i, index, layanan.length)}`}
                            onClick={() => goTo(i)}
                        >
                            <img src={item.image} alt={item.title} />
                            <div className="layanan-body">
                                <h3>{item.title}</h3>
                                <p>{item.description}</p>
                            </div>
                        </article>
                    ))}
                </div>

                <SliderDots total={layanan.length} active={index} onChange={goTo} />
            </div>
        </section>
    )
}

export default LayananSection