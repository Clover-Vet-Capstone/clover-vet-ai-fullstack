import { useRef, useEffect } from 'react'
import { fasilitas } from '../../constants/beranda.js'
import useSlider from '../../hooks/useSlider.js'
import SliderDots from '../SliderDots.jsx'
import { getSlot } from '../../utils/slider.js'

function FasilitasSection() {
    const { index, goTo, pause, resume, dragging, dragOffset, dragHandlers } =
        useSlider(fasilitas.length)

    const prevIndex = useRef(index)
    useEffect(() => {
        prevIndex.current = index
    }, [index])

    return (
        <section className="section">
            <div className="container">
                <h2 className="section-title">Fasilitas Kami</h2>
                <p className="section-subtitle">
                    Dari ruang tunggu yang menenangkan hingga ruang operasi yang steril,
                    fasilitas kami dirancang untuk kenyamanan dan keamanan anabul Anda.
                </p>

                <div
                    className={`fasilitas-slider ${dragging ? 'dragging' : ''}`}
                    onMouseEnter={pause}
                    onMouseLeave={resume}
                    {...dragHandlers}
                >
                    <div className="fasilitas-track">
                        {fasilitas.map((item, i) => {
                            const slot = getSlot(i, index, fasilitas.length)
                            const prevSlot = getSlot(i, prevIndex.current, fasilitas.length)

                            const jump = Math.abs(slot - prevSlot) > 1

                            return (
                                <div
                                    key={item.title}
                                    className={`fasilitas-card ${jump ? 'no-anim' : ''}`}
                                    style={{
                                        transform: `translateX(calc(${slot} * (100% + 24px) + ${dragOffset}px))`,
                                    }}
                                >
                                    <img src={item.image} alt={item.title} />
                                    <div className="fasilitas-body">
                                        <h3>{item.title}</h3>
                                        <p>{item.description}</p>
                                        <SliderDots total={fasilitas.length} active={index} onChange={goTo} />
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        </section>
    )
}

export default FasilitasSection